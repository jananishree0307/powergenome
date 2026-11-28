import { CheckCircle2, X } from 'lucide-react';
import { EnergyProvider, useEnergy } from './context/EnergyContext';
import { AppLayout } from './components/AppLayout';
import { Dashboard } from './pages/Dashboard';
import { HouseholdForm } from './pages/HouseholdForm';
import { BillPrediction } from './pages/BillPrediction';
import { ApplianceIntelligence } from './pages/ApplianceIntelligence';
import { SmartRecommendations } from './pages/SmartRecommendations';
import { SmartAlerts } from './pages/SmartAlerts';
import { SavingsSimulator } from './pages/SavingsSimulator';
import { UsageHistory } from './pages/UsageHistory';
import { EfficiencyScore } from './pages/EfficiencyScore';

function ArchivedSessionToast() {
  const { showArchivedToast, dismissArchivedToast, navigate } = useEnergy();

  if (!showArchivedToast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 right-4 lg:bottom-6 lg:right-6 z-50 max-w-sm rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-[#111B18] p-4 shadow-lg no-print"
    >
      <div className="flex items-start gap-3">
        <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Your previous session was saved to Usage History.
          </p>
          <button
            type="button"
            onClick={() => {
              dismissArchivedToast();
              navigate('history');
            }}
            className="mt-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
          >
            View Usage History →
          </button>
        </div>
        <button
          type="button"
          onClick={dismissArchivedToast}
          aria-label="Close notification"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function PageRouter() {
  const { activeRoute, sessionVersion } = useEnergy();

  switch (activeRoute) {
    case 'dashboard':
      return <Dashboard />;
    case 'household':
      return <HouseholdForm key={`household-${sessionVersion}`} />;
    case 'prediction':
      return <BillPrediction />;
    case 'appliances':
      return <ApplianceIntelligence />;
    case 'recommendations':
      return <SmartRecommendations />;
    case 'alerts':
      return <SmartAlerts />;
    case 'simulator':
      return <SavingsSimulator />;
    case 'history':
      return <UsageHistory />;
    case 'efficiency':
      return <EfficiencyScore />;
    default:
      return <Dashboard />;
  }
}

export default function App({
  initialArchivedToast = false,
}: {
  initialArchivedToast?: boolean;
}) {
  return (
    <EnergyProvider initialArchivedToast={initialArchivedToast}>
      <AppLayout>
        <PageRouter />
      </AppLayout>
      <ArchivedSessionToast />
    </EnergyProvider>
  );
}
