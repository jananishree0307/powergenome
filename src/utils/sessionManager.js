/**
 * PowerGenome Session & History Manager
 * -------------------------------------
 * Separates two distinct storage buckets in localStorage:
 *   1. `powergenome_current`: Active session only (household form, appliances,
 *      latest prediction, recommendations progress, simulator scenarios, dismissed alerts).
 *      Cleared on every app load/refresh and on Reset.
 *   2. `powergenome_history`: Permanent array of archived records. Never cleared automatically.
 */

import { MONTHS_LIST } from './applianceDefaults.js';

export const STORAGE_KEYS = {
  CURRENT: 'powergenome_current',
  HISTORY: 'powergenome_history',
};

// Legacy Phase 1/2 keys to clean up on startup so old sessions never leak back into form/dashboard
const LEGACY_CURRENT_KEYS = [
  'powergenome_household_input_v1',
  'powergenome_latest_prediction_v1',
  'powergenome_history_v1',
  'powergenome_completed_recs_v1',
  'powergenome_dismissed_alerts_v1',
  'powergenome_simulator_scenarios_v1',
  'powergenome_usage_records_v1',
];

let hasInitialized = false;
let initResultCache = {
  archived: false,
  archivedRecord: null,
  history: [],
};

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

/**
 * Reads permanent history array from `powergenome_history` (newest first).
 */
export function loadPermanentHistory() {
  const parsed = safeReadJson(STORAGE_KEYS.HISTORY, []);
  if (!Array.isArray(parsed)) return [];
  return [...parsed].sort(
    (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
  );
}

/**
 * Reads active session from `powergenome_current`.
 */
export function loadCurrentSession() {
  return safeReadJson(STORAGE_KEYS.CURRENT, null);
}

/**
 * Saves active session to `powergenome_current`.
 * Only called after a completed calculation or when updating active session progress
 * (recommendations, simulator scenarios, dismissed alerts) during a calculation session.
 */
export function saveCurrentSession(sessionData) {
  if (!sessionData || !sessionData.prediction) return null;
  const payload = {
    sessionId:
      sessionData.sessionId ||
      `pg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: sessionData.timestamp || new Date().toISOString(),
    householdInput: sessionData.householdInput,
    prediction: sessionData.prediction,
    completedRecIds: Array.isArray(sessionData.completedRecIds)
      ? sessionData.completedRecIds
      : [],
    savedScenarios: Array.isArray(sessionData.savedScenarios)
      ? sessionData.savedScenarios
      : [],
    dismissedAlertIds: Array.isArray(sessionData.dismissedAlertIds)
      ? sessionData.dismissedAlertIds
      : [],
  };
  safeWriteJson(STORAGE_KEYS.CURRENT, payload);
  return payload;
}

/**
 * Builds a complete, self-contained archive record from an active session containing a prediction.
 */
function buildHistoryRecordFromSession(session) {
  const { householdInput, prediction } = session;
  const timestamp = session.timestamp || prediction.generatedAt || new Date().toISOString();
  const parsedDate = new Date(timestamp);
  const year = Number.isNaN(parsedDate.getTime())
    ? new Date().getFullYear()
    : parsedDate.getFullYear();

  const top3Appliances = (prediction.appliances || [])
    .filter((a) => a.count > 0 && a.estimatedMonthlyKwh > 0)
    .sort((a, b) => b.estimatedMonthlyKwh - a.estimatedMonthlyKwh)
    .slice(0, 3)
    .map((a) => ({
      name: a.name,
      count: a.count,
      hoursPerDay: a.hoursPerDay,
      wattsUsed: a.wattsUsed,
      estimatedMonthlyKwh: a.estimatedMonthlyKwh,
      estimatedMonthlyCost: a.estimatedMonthlyCost,
      sharePercent: a.sharePercent,
    }));

  return {
    id: session.sessionId || `pred-${timestamp}`,
    timestamp,
    source: 'Predicted (baseline)',
    month: householdInput.month || MONTHS_LIST[new Date().getMonth()],
    year,
    familySize: Number(householdInput.familySize) || 1,
    houseArea: Number(householdInput.houseArea) || 0,
    temperature: Number(householdInput.temperature) || 0,
    hasSolarPanel: Boolean(householdInput.hasSolarPanel),
    unitsKwh: Number(householdInput.unitsConsumed) || 0,
    previousBill: Math.round(Number(householdInput.previousBill) || 0),
    predictedBill: Math.round(Number(prediction.predictedBill) || 0),
    expectedConsumptionKwh: Number(prediction.expectedKwh) || 0,
    applianceInputs: JSON.parse(JSON.stringify(householdInput.appliances || {})),
    appliancesSummary: (prediction.appliances || []).filter((a) => a.count > 0),
    top3Appliances,
    efficiencyScore: prediction.efficiency?.score ?? null,
    efficiencyBand: prediction.efficiency?.band ?? null,
    tariffNote: prediction.tariffNote || 'Sample rates, verify before real use',
  };
}

/**
 * Idempotent archive function.
 * Archives `sessionOverride` (or `powergenome_current` from localStorage) into `powergenome_history`
 * ONLY if a completed prediction exists and no duplicate record (same id or timestamp) exists.
 * @param {any} [sessionOverride]
 */
export function archiveCurrentToHistory(sessionOverride = null) {
  const session = sessionOverride || loadCurrentSession();
  const currentHistory = loadPermanentHistory();

  if (!session || !session.prediction || !session.householdInput) {
    return { archived: false, record: null, history: currentHistory };
  }

  const candidate = buildHistoryRecordFromSession(session);
  const alreadyExists = currentHistory.some(
    (item) => item.id === candidate.id || item.timestamp === candidate.timestamp
  );

  if (alreadyExists) {
    return { archived: false, record: null, history: currentHistory };
  }

  const updatedHistory = [candidate, ...currentHistory];
  safeWriteJson(STORAGE_KEYS.HISTORY, updatedHistory);
  return { archived: true, record: candidate, history: updatedHistory };
}

/**
 * Called ONCE at app startup before the first render.
 * 1. Checks `powergenome_current`.
 * 2. Archives completed calculation once (duplicate-safe) if a prediction exists.
 * 3. Discards partial data without archiving.
 * 4. Deletes `powergenome_current` so the app always starts fresh.
 * Idempotent across React StrictMode double-invocations.
 */
export function initSession() {
  if (hasInitialized) {
    return initResultCache;
  }

  hasInitialized = true;

  // Remove any legacy keys from earlier versions so stale state never leaks
  try {
    LEGACY_CURRENT_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore
  }

  const current = loadCurrentSession();
  let archived = false;
  let archivedRecord = null;

  if (current && current.prediction && current.householdInput) {
    const result = archiveCurrentToHistory(current);
    archived = result.archived;
    archivedRecord = result.record;
  }

  // Always delete active session on app load so every open/refresh starts blank
  try {
    localStorage.removeItem(STORAGE_KEYS.CURRENT);
  } catch {
    // Ignore
  }

  initResultCache = {
    archived,
    archivedRecord,
    history: loadPermanentHistory(),
  };

  return initResultCache;
}

/**
 * Resets the current active session:
 * - If a prediction exists, archives it to `powergenome_history` first (duplicate-safe).
 * - Removes `powergenome_current` from localStorage.
 * - Returns updated permanent history.
 * @param {any} [sessionOverride]
 */
export function resetCurrentSession(sessionOverride = null) {
  const current = sessionOverride || loadCurrentSession();
  let archived = false;

  if (current && current.prediction && current.householdInput) {
    const res = archiveCurrentToHistory(current);
    archived = res.archived;
  }

  try {
    localStorage.removeItem(STORAGE_KEYS.CURRENT);
  } catch {
    // Ignore
  }

  return {
    archived,
    history: loadPermanentHistory(),
  };
}

/**
 * Manual history CRUD helpers for Usage History ("Actual (user-entered)" records).
 */
export function addManualHistoryRecord({ month, year, unitsKwh, billInr }) {
  const history = loadPermanentHistory();
  const timestamp = new Date().toISOString();
  const record = {
    id: `actual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp,
    source: 'Actual (user-entered)',
    month,
    year: Number(year),
    unitsKwh: Number(Number(unitsKwh).toFixed(1)),
    billInr: Math.round(Number(billInr)),
  };
  const updated = [record, ...history];
  safeWriteJson(STORAGE_KEYS.HISTORY, updated);
  return loadPermanentHistory();
}

export function updateManualHistoryRecord(updatedRecord) {
  const history = loadPermanentHistory();
  const next = history.map((item) =>
    item.id === updatedRecord.id
      ? {
          ...item,
          month: updatedRecord.month,
          year: Number(updatedRecord.year),
          unitsKwh: Number(Number(updatedRecord.unitsKwh).toFixed(1)),
          billInr: Math.round(Number(updatedRecord.billInr)),
        }
      : item
  );
  safeWriteJson(STORAGE_KEYS.HISTORY, next);
  return loadPermanentHistory();
}

export function deleteHistoryRecordById(id) {
  const history = loadPermanentHistory();
  const next = history.filter((item) => item.id !== id);
  safeWriteJson(STORAGE_KEYS.HISTORY, next);
  return loadPermanentHistory();
}

export function clearPermanentHistory() {
  try {
    localStorage.removeItem(STORAGE_KEYS.HISTORY);
  } catch {
    // Ignore
  }
  return [];
}
