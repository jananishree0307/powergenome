import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import type {
  FeatureImportanceState,
  HistoryEntry,
  HouseholdAlert,
  HouseholdInput,
  PredictionResult,
  RouteId,
  SimulatorScenario,
  UsageRecord,
} from '../types/energy';
import {
  fetchFeatureImportance,
  predictElectricityBill,
} from '../services/predictionService.js';
import {
  appendHistoryEntry,
  clearAllPowerGenomeData,
  loadCompletedRecommendations,
  loadDismissedAlerts,
  loadHistory,
  loadHouseholdInput,
  loadLatestPrediction,
  loadSavedScenarios,
  loadUsageRecords,
  saveCompletedRecommendations,
  saveDismissedAlerts,
  saveHouseholdInput,
  saveLatestPrediction,
  saveSavedScenarios,
  saveUsageRecords,
} from '../utils/storage.js';

export type ThemeMode = 'dark' | 'light';

interface EnergyContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  activeRoute: RouteId;
  navigate: (route: RouteId) => void;
  householdInput: HouseholdInput | null;
  prediction: PredictionResult | null;
  history: HistoryEntry[];
  featureImportance: FeatureImportanceState;
  isCalculating: boolean;
  calculateAndSave: (input: HouseholdInput) => Promise<PredictionResult>;
  clearSavedData: () => void;

  // Phase 2: Recommendations
  completedRecIds: string[];
  toggleRecCompleted: (id: string) => void;

  // Phase 2: Alerts
  activeAlerts: HouseholdAlert[];
  dismissedAlertIds: string[];
  dismissAlert: (id: string) => void;
  restoreAllAlerts: () => void;

  // Phase 2: Savings Simulator
  savedScenarios: SimulatorScenario[];
  saveSimulatorScenario: (scenario: SimulatorScenario) => void;
  deleteSimulatorScenario: (id: string) => void;

  // Phase 2: Usage History
  usageRecords: UsageRecord[];
  addUsageRecord: (record: Omit<UsageRecord, 'id' | 'updatedAt'>) => void;
  updateUsageRecord: (record: UsageRecord) => void;
  deleteUsageRecord: (id: string) => void;
}

const VALID_ROUTES: RouteId[] = [
  'dashboard',
  'household',
  'prediction',
  'appliances',
  'recommendations',
  'alerts',
  'simulator',
  'history',
  'efficiency',
];

function getInitialRoute(): RouteId {
  if (typeof window === 'undefined') return 'dashboard';
  const hash = window.location.hash.replace(/^#\/?/, '') as RouteId;
  return VALID_ROUTES.includes(hash) ? hash : 'dashboard';
}

const THEME_KEY = 'powergenome_theme_v1';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

const EnergyContext = createContext<EnergyContextValue | undefined>(undefined);

export function EnergyProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [activeRoute, setActiveRoute] = useState<RouteId>(getInitialRoute);
  const [householdInput, setHouseholdInput] = useState<HouseholdInput | null>(() =>
    loadHouseholdInput()
  );
  const [prediction, setPrediction] = useState<PredictionResult | null>(() =>
    loadLatestPrediction()
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [completedRecIds, setCompletedRecIds] = useState<string[]>(() =>
    loadCompletedRecommendations()
  );
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>(() =>
    loadDismissedAlerts()
  );
  const [savedScenarios, setSavedScenarios] = useState<SimulatorScenario[]>(() =>
    loadSavedScenarios()
  );
  const [usageRecords, setUsageRecords] = useState<UsageRecord[]>(() =>
    loadUsageRecords()
  );

  const [isCalculating, setIsCalculating] = useState(false);
  const [featureImportance, setFeatureImportance] = useState<FeatureImportanceState>({
    loaded: false,
    connected: false,
    features: [],
  });

  useEffect(() => {
    let active = true;
    fetchFeatureImportance().then((result) => {
      if (!active) return;
      setFeatureImportance({
        loaded: true,
        connected: result.connected,
        modelName: result.modelName,
        generatedAt: result.generatedAt,
        features: result.features || [],
      });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors cleanly
    }
  }, [theme]);

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    setThemeState(nextTheme);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActiveRoute(getInitialRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((route: RouteId) => {
    setActiveRoute(route);
    window.location.hash = `#/${route}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const calculateAndSave = useCallback(async (input: HouseholdInput) => {
    setIsCalculating(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 420));
      const result = (await predictElectricityBill(input)) as PredictionResult;

      setHouseholdInput(input);
      setPrediction(result);
      saveHouseholdInput(input);
      saveLatestPrediction(result);

      // Reset dismissed alerts when new household inputs are calculated
      setDismissedAlertIds([]);
      saveDismissedAlerts([]);

      const entry: HistoryEntry = {
        month: input.month,
        actualUnitsKwh: Number(input.unitsConsumed) || 0,
        expectedNextUnitsKwh: result.expectedKwh,
        previousBill: Number(input.previousBill) || 0,
        predictedBill: result.predictedBill,
        efficiencyScore: result.efficiency?.score,
        savedAt: result.generatedAt,
      };
      const updatedHistory = appendHistoryEntry(entry) as HistoryEntry[];
      setHistory(updatedHistory);

      // Sync real user-entered billing month into Usage History records cleanly
      const currentYear = new Date().getFullYear();
      setUsageRecords((prev) => {
        const existingIdx = prev.findIndex(
          (r) => r.month === input.month && r.year === currentYear
        );
        const recordPayload: UsageRecord = {
          id: existingIdx >= 0 ? prev[existingIdx].id : `${input.month}-${currentYear}`,
          month: input.month,
          year: currentYear,
          unitsKwh: Number(input.unitsConsumed) || 0,
          billInr: Number(input.previousBill) || 0,
          efficiencyScore: result.efficiency?.score,
          updatedAt: result.generatedAt,
        };
        const next =
          existingIdx >= 0
            ? prev.map((item, idx) => (idx === existingIdx ? recordPayload : item))
            : [...prev, recordPayload];
        saveUsageRecords(next);
        return next;
      });

      return result;
    } finally {
      setIsCalculating(false);
    }
  }, []);

  const toggleRecCompleted = useCallback((id: string) => {
    setCompletedRecIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveCompletedRecommendations(next);
      return next;
    });
  }, []);

  const dismissAlert = useCallback((id: string) => {
    setDismissedAlertIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      saveDismissedAlerts(next);
      return next;
    });
  }, []);

  const restoreAllAlerts = useCallback(() => {
    setDismissedAlertIds([]);
    saveDismissedAlerts([]);
  }, []);

  const activeAlerts = useMemo(() => {
    if (!prediction?.alerts) return [];
    return prediction.alerts.filter((a) => !dismissedAlertIds.includes(a.id));
  }, [prediction, dismissedAlertIds]);

  const saveSimulatorScenario = useCallback((scenario: SimulatorScenario) => {
    setSavedScenarios((prev) => {
      const next = [...prev.slice(-2), scenario]; // Max 3 saved scenarios
      saveSavedScenarios(next);
      return next;
    });
  }, []);

  const deleteSimulatorScenario = useCallback((id: string) => {
    setSavedScenarios((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveSavedScenarios(next);
      return next;
    });
  }, []);

  const addUsageRecord = useCallback((record: Omit<UsageRecord, 'id' | 'updatedAt'>) => {
    const newRecord: UsageRecord = {
      ...record,
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: new Date().toISOString(),
    };
    setUsageRecords((prev) => {
      const next = [...prev, newRecord];
      saveUsageRecords(next);
      return next;
    });
  }, []);

  const updateUsageRecord = useCallback((record: UsageRecord) => {
    setUsageRecords((prev) => {
      const next = prev.map((item) =>
        item.id === record.id ? { ...record, updatedAt: new Date().toISOString() } : item
      );
      saveUsageRecords(next);
      return next;
    });
  }, []);

  const deleteUsageRecord = useCallback((id: string) => {
    setUsageRecords((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveUsageRecords(next);
      return next;
    });
  }, []);

  const clearSavedData = useCallback(() => {
    clearAllPowerGenomeData();
    setHouseholdInput(null);
    setPrediction(null);
    setHistory([]);
    setCompletedRecIds([]);
    setDismissedAlertIds([]);
    setSavedScenarios([]);
    setUsageRecords([]);
  }, []);

  return (
    <EnergyContext.Provider
      value={{
        theme,
        setTheme,
        activeRoute,
        navigate,
        householdInput,
        prediction,
        history,
        featureImportance,
        isCalculating,
        calculateAndSave,
        clearSavedData,
        completedRecIds,
        toggleRecCompleted,
        activeAlerts,
        dismissedAlertIds,
        dismissAlert,
        restoreAllAlerts,
        savedScenarios,
        saveSimulatorScenario,
        deleteSimulatorScenario,
        usageRecords,
        addUsageRecord,
        updateUsageRecord,
        deleteUsageRecord,
      }}
    >
      {children}
    </EnergyContext.Provider>
  );
}

export function useEnergy() {
  const context = useContext(EnergyContext);
  if (!context) {
    throw new Error('useEnergy must be used within an EnergyProvider');
  }
  return context;
}
