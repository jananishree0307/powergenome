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

function PageRouter() {
  const { activeRoute } = useEnergy();

  switch (activeRoute) {
    case 'dashboard':
      return <Dashboard />;
    case 'household':
      return <HouseholdForm />;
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

export default function App() {
  return (
    <EnergyProvider>
      <AppLayout>
        <PageRouter />
      </AppLayout>
    </EnergyProvider>
  );
}
