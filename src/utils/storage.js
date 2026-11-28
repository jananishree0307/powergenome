/**
 * Safe localStorage persistence for PowerGenome.
 * Never preloads fake or invented household history.
 */

const KEYS = {
  HOUSEHOLD_INPUT: 'powergenome_household_input_v1',
  LATEST_PREDICTION: 'powergenome_latest_prediction_v1',
  HISTORY: 'powergenome_history_v1',
  COMPLETED_RECS: 'powergenome_completed_recs_v1',
  DISMISSED_ALERTS: 'powergenome_dismissed_alerts_v1',
  SIMULATOR_SCENARIOS: 'powergenome_simulator_scenarios_v1',
  USAGE_RECORDS: 'powergenome_usage_records_v1',
};

export function loadHouseholdInput() {
  try {
    const raw = localStorage.getItem(KEYS.HOUSEHOLD_INPUT);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveHouseholdInput(data) {
  try {
    localStorage.setItem(KEYS.HOUSEHOLD_INPUT, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadLatestPrediction() {
  try {
    const raw = localStorage.getItem(KEYS.LATEST_PREDICTION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLatestPrediction(prediction) {
  try {
    localStorage.setItem(KEYS.LATEST_PREDICTION, JSON.stringify(prediction));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendHistoryEntry(entry) {
  try {
    const existing = loadHistory();
    const filtered = existing.filter((item) => item.month !== entry.month);
    const updated = [...filtered, entry].slice(-12);
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function loadCompletedRecommendations() {
  try {
    const raw = localStorage.getItem(KEYS.COMPLETED_RECS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCompletedRecommendations(ids) {
  try {
    localStorage.setItem(KEYS.COMPLETED_RECS, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDismissedAlerts() {
  try {
    const raw = localStorage.getItem(KEYS.DISMISSED_ALERTS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDismissedAlerts(ids) {
  try {
    localStorage.setItem(KEYS.DISMISSED_ALERTS, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedScenarios() {
  try {
    const raw = localStorage.getItem(KEYS.SIMULATOR_SCENARIOS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSavedScenarios(scenarios) {
  try {
    localStorage.setItem(KEYS.SIMULATOR_SCENARIOS, JSON.stringify(scenarios));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadUsageRecords() {
  try {
    const raw = localStorage.getItem(KEYS.USAGE_RECORDS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUsageRecords(records) {
  try {
    localStorage.setItem(KEYS.USAGE_RECORDS, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAllPowerGenomeData() {
  try {
    Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage errors cleanly
  }
}
