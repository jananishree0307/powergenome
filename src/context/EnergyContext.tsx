import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import type {
  FeatureImportanceState,
  HistoryRecord,
  HouseholdAlert,
  HouseholdInput,
  PredictionResult,
  RouteId,
  SimulatorScenario,
} from '../types/energy';
import {
  fetchFeatureImportance,
  predictElectricityBill,
} from '../services/predictionService.js';
import {
  addManualHistoryRecord,
  clearPermanentHistory,
  deleteHistoryRecordById,
  loadPermanentHistory,
  resetCurrentSession,
  saveCurrentSession,
  updateManualHistoryRecord,
} from '../utils/sessionManager.js';

export type ThemeMode = 'dark' | 'light';

interface EnergyContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  activeRoute: RouteId;
  navigate: (route: RouteId) => void;

  // Active session state (blank on every app open)
  sessionVersion: number;
  calculationNonce: number;
  householdInput: HouseholdInput | null;
  prediction: PredictionResult | null;
  featureImportance: FeatureImportanceState;
  isCalculating: boolean;
  calculateAndSave: (input: HouseholdInput) => Promise<PredictionResult>;
  resetSession: () => { archived: boolean };

  // Session-archived toast
  showArchivedToast: boolean;
  dismissArchivedToast: () => void;

  // Recommendations (active session)
  completedRecIds: string[];
  toggleRecCompleted: (id: string) => void;

  // Alerts (active session)
  activeAlerts: HouseholdAlert[];
  dismissedAlertIds: string[];
  dismissAlert: (id: string) => void;
  restoreAllAlerts: () => void;

  // Savings Simulator (active session)
  savedScenarios: SimulatorScenario[];
  saveSimulatorScenario: (scenario: SimulatorScenario) => void;
  deleteSimulatorScenario: (id: string) => void;

  // Permanent History (`powergenome_history`)
  history: HistoryRecord[];
  addManualRecord: (record: {
    month: string;
    year: number;
    unitsKwh: number;
    billInr: number;
  }) => void;
  updateManualRecord: (record: HistoryRecord) => void;
  deleteHistoryRecord: (id: string) => void;
  clearAllHistory: () => void;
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

export function EnergyProvider({
  children,
  initialArchivedToast = false,
}: {
  children: React.ReactNode;
  initialArchivedToast?: boolean;
}) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [activeRoute, setActiveRoute] = useState<RouteId>(getInitialRoute);

  // Active session ALWAYS starts fresh/empty on page load
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionTimestamp, setSessionTimestamp] = useState<string | null>(null);
  const [sessionVersion, setSessionVersion] = useState(0);
  const [calculationNonce, setCalculationNonce] = useState(0);

  const [householdInput, setHouseholdInput] = useState<HouseholdInput | null>(null);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [completedRecIds, setCompletedRecIds] = useState<string[]>([]);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const [savedScenarios, setSavedScenarios] = useState<SimulatorScenario[]>([]);

  // Permanent history loaded from `powergenome_history`
  const [history, setHistory] = useState<HistoryRecord[]>(() => loadPermanentHistory());

  const [showArchivedToast, setShowArchivedToast] = useState<boolean>(initialArchivedToast);
  const [isCalculating, setIsCalculating] = useState(false);
  const [featureImportance, setFeatureImportance] = useState<FeatureImportanceState>({
    loaded: false,
    connected: false,
    features: [],
  });

  useEffect(() => {
    if (!showArchivedToast) return;
    const timer = window.setTimeout(() => {
      setShowArchivedToast(false);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [showArchivedToast]);

  const dismissArchivedToast = useCallback(() => {
    setShowArchivedToast(false);
  }, []);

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

  const calculateAndSave = useCallback(
    async (rawInput: HouseholdInput) => {
      setIsCalculating(true);
      try {
        await new Promise((resolve) => setTimeout(resolve, 350));

        // Deep clone inputs so no reference mutation or cached value leaks
        const freshInput: HouseholdInput = JSON.parse(JSON.stringify(rawInput));
        const freshPrediction = (await predictElectricityBill(freshInput)) as PredictionResult;

        // Reuse sessionId within the same active session so re-calculating replaces current prediction
        // without creating extra history records until next app open or Reset
        const activeSessionId =
          sessionId || `pg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const activeTimestamp = new Date().toISOString();

        setSessionId(activeSessionId);
        setSessionTimestamp(activeTimestamp);
        setHouseholdInput(freshInput);
        setPrediction(freshPrediction);
        setDismissedAlertIds([]);
        setCompletedRecIds([]);
        setCalculationNonce((n) => n + 1);

        saveCurrentSession({
          sessionId: activeSessionId,
          timestamp: activeTimestamp,
          householdInput: freshInput,
          prediction: freshPrediction,
          completedRecIds: [],
          savedScenarios,
          dismissedAlertIds: [],
        });

        return freshPrediction;
      } finally {
        setIsCalculating(false);
      }
    },
    [sessionId, savedScenarios]
  );

  const resetSession = useCallback(() => {
    const currentSnapshot =
      prediction && householdInput
        ? {
            sessionId,
            timestamp: sessionTimestamp || prediction.generatedAt,
            householdInput,
            prediction,
            completedRecIds,
            savedScenarios,
            dismissedAlertIds,
          }
        : null;

    const result = resetCurrentSession(currentSnapshot);

    setHistory(result.history as HistoryRecord[]);
    setSessionId(null);
    setSessionTimestamp(null);
    setHouseholdInput(null);
    setPrediction(null);
    setCompletedRecIds([]);
    setDismissedAlertIds([]);
    setSavedScenarios([]);
    setSessionVersion((v) => v + 1);
    setCalculationNonce((n) => n + 1);
    navigate('household');

    return { archived: Boolean(result.archived) };
  }, [
    sessionId,
    sessionTimestamp,
    householdInput,
    prediction,
    completedRecIds,
    savedScenarios,
    dismissedAlertIds,
    navigate,
  ]);

  const toggleRecCompleted = useCallback(
    (id: string) => {
      setCompletedRecIds((prev) => {
        const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
        if (prediction && householdInput) {
          saveCurrentSession({
            sessionId,
            timestamp: sessionTimestamp,
            householdInput,
            prediction,
            completedRecIds: next,
            savedScenarios,
            dismissedAlertIds,
          });
        }
        return next;
      });
    },
    [prediction, householdInput, sessionId, sessionTimestamp, savedScenarios, dismissedAlertIds]
  );

  const dismissAlert = useCallback(
    (id: string) => {
      setDismissedAlertIds((prev) => {
        if (prev.includes(id)) return prev;
        const next = [...prev, id];
        if (prediction && householdInput) {
          saveCurrentSession({
            sessionId,
            timestamp: sessionTimestamp,
            householdInput,
            prediction,
            completedRecIds,
            savedScenarios,
            dismissedAlertIds: next,
          });
        }
        return next;
      });
    },
    [prediction, householdInput, sessionId, sessionTimestamp, completedRecIds, savedScenarios]
  );

  const restoreAllAlerts = useCallback(() => {
    setDismissedAlertIds([]);
    if (prediction && householdInput) {
      saveCurrentSession({
        sessionId,
        timestamp: sessionTimestamp,
        householdInput,
        prediction,
        completedRecIds,
        savedScenarios,
        dismissedAlertIds: [],
      });
    }
  }, [prediction, householdInput, sessionId, sessionTimestamp, completedRecIds, savedScenarios]);

  const activeAlerts = useMemo(() => {
    if (!prediction?.alerts) return [];
    return prediction.alerts.filter((a) => !dismissedAlertIds.includes(a.id));
  }, [prediction, dismissedAlertIds]);

  const saveSimulatorScenario = useCallback(
    (scenario: SimulatorScenario) => {
      setSavedScenarios((prev) => {
        const next = [...prev.slice(-2), scenario];
        if (prediction && householdInput) {
          saveCurrentSession({
            sessionId,
            timestamp: sessionTimestamp,
            householdInput,
            prediction,
            completedRecIds,
            savedScenarios: next,
            dismissedAlertIds,
          });
        }
        return next;
      });
    },
    [prediction, householdInput, sessionId, sessionTimestamp, completedRecIds, dismissedAlertIds]
  );

  const deleteSimulatorScenario = useCallback(
    (id: string) => {
      setSavedScenarios((prev) => {
        const next = prev.filter((s) => s.id !== id);
        if (prediction && householdInput) {
          saveCurrentSession({
            sessionId,
            timestamp: sessionTimestamp,
            householdInput,
            prediction,
            completedRecIds,
            savedScenarios: next,
            dismissedAlertIds,
          });
        }
        return next;
      });
    },
    [prediction, householdInput, sessionId, sessionTimestamp, completedRecIds, dismissedAlertIds]
  );

  const addManualRecord = useCallback(
    (record: { month: string; year: number; unitsKwh: number; billInr: number }) => {
      const updated = addManualHistoryRecord(record) as HistoryRecord[];
      setHistory(updated);
    },
    []
  );

  const updateManualRecord = useCallback((record: HistoryRecord) => {
    const updated = updateManualHistoryRecord(record) as HistoryRecord[];
    setHistory(updated);
  }, []);

  const deleteHistoryRecord = useCallback((id: string) => {
    const updated = deleteHistoryRecordById(id) as HistoryRecord[];
    setHistory(updated);
  }, []);

  const clearAllHistory = useCallback(() => {
    const updated = clearPermanentHistory() as HistoryRecord[];
    setHistory(updated);
  }, []);

  return (
    <EnergyContext.Provider
      value={{
        theme,
        setTheme,
        activeRoute,
        navigate,
        sessionVersion,
        calculationNonce,
        householdInput,
        prediction,
        featureImportance,
        isCalculating,
        calculateAndSave,
        resetSession,
        showArchivedToast,
        dismissArchivedToast,
        completedRecIds,
        toggleRecCompleted,
        activeAlerts,
        dismissedAlertIds,
        dismissAlert,
        restoreAllAlerts,
        savedScenarios,
        saveSimulatorScenario,
        deleteSimulatorScenario,
        history,
        addManualRecord,
        updateManualRecord,
        deleteHistoryRecord,
        clearAllHistory,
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
