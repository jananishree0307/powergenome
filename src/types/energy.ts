export type RouteId =
  | 'dashboard'
  | 'household'
  | 'prediction'
  | 'appliances'
  | 'recommendations'
  | 'alerts'
  | 'simulator'
  | 'history'
  | 'efficiency';

export type DataTagKind = 'Actual' | 'Estimated' | 'Simulated' | 'Predicted';

export type SeverityLevel = 'High' | 'Medium' | 'Low';

export interface ApplianceInputItem {
  count: string | number;
  hoursPerDay: string | number;
  watts: string | number;
}

export interface HouseholdInput {
  month: string;
  familySize: string | number;
  houseArea: string | number;
  temperature: string | number;
  hasSolarPanel: boolean;
  unitsConsumed: string | number;
  previousBill: string | number;
  appliances: Record<string, ApplianceInputItem>;
}

export interface SlabBreakdownItem {
  id: string;
  label: string;
  unitsInSlab: number;
  ratePerKwh: number;
  amount: number;
}

export interface BillDetails {
  unitsKwh: number;
  energyCharge: number;
  fixedCharge: number;
  dutyCharge: number;
  totalBill: number;
  effectiveRatePerKwh: number;
  slabBreakdown: SlabBreakdownItem[];
}

export interface AppliancePrediction {
  key: string;
  name: string;
  count: number;
  hoursPerDay: number;
  wattsUsed: number;
  isDefaultWatts: boolean;
  defaultWatts: number;
  estimatedMonthlyKwh: number;
  estimatedMonthlyCost: number;
  isUnusualHours: boolean;
  unusualHoursThreshold: number;
  suggestedReductionHours: number;
  potentialSavingsKwh: number;
  potentialSavingsInr: number;
  consumptionType: 'Estimated';
  sharePercent: number;
  isHighConsumption: boolean;
  reductionOpportunity: string | null;
}

export interface HouseholdAlert {
  id: string;
  type:
    | 'Bill Spike'
    | 'Excessive AC Usage'
    | 'Energy Wastage'
    | 'Seasonal Alert'
    | 'Savings Opportunity';
  severity: SeverityLevel;
  title: string;
  reason: string;
  description: string;
}

export interface SmartRecommendation {
  id: string;
  title: string;
  reason: string;
  suggestedAction: string;
  estimatedSavingsInr: number;
  estimatedSavingsKwh: number;
  priority: SeverityLevel;
}

export interface EfficiencyFactor {
  id: string;
  label: string;
  metric: string;
  delta: number;
  status: 'positive' | 'neutral' | 'negative';
  tip: string;
}

export interface EfficiencyImprovementTip {
  id: string;
  label: string;
  tip: string;
  status: 'positive' | 'neutral' | 'negative';
}

export interface EfficiencyIndicator {
  score: number;
  baseScore: number;
  band: string;
  disclaimer: string;
  factors: EfficiencyFactor[];
  improvementTips: EfficiencyImprovementTip[];
}

export interface PredictionResult {
  isBaselineDemo: boolean;
  modelBadge: string;
  modelType: string;
  uncertaintyRange: [number, number] | null;
  month: string;
  predictedBill: number;
  expectedKwh: number;
  grossExpectedKwh: number;
  solarOffsetKwh: number;
  temperatureAdjustmentKwh: number;
  previousBill: number;
  actualUnitsConsumed: number;
  differenceAmount: number;
  differencePercent: number;
  totalEstimatedApplianceKwh: number;
  estimatedMonthlySavings: number;
  billDetails: BillDetails;
  appliances: AppliancePrediction[];
  efficiency: EfficiencyIndicator;
  alerts: HouseholdAlert[];
  tariffNote: string;
  generatedAt: string;
}

export interface TopApplianceSummary {
  name: string;
  count: number;
  hoursPerDay: number;
  wattsUsed: number;
  estimatedMonthlyKwh: number;
  estimatedMonthlyCost: number;
  sharePercent: number;
}

export type HistorySource = 'Predicted (baseline)' | 'Actual (user-entered)';

export interface HistoryRecord {
  id: string;
  timestamp: string;
  source: HistorySource;
  month: string;
  year: number;
  unitsKwh: number;
  // Present on Actual (user-entered)
  billInr?: number;
  // Present on Predicted (baseline)
  familySize?: number;
  houseArea?: number;
  temperature?: number;
  hasSolarPanel?: boolean;
  previousBill?: number;
  predictedBill?: number;
  expectedConsumptionKwh?: number;
  applianceInputs?: Record<string, ApplianceInputItem>;
  appliancesSummary?: AppliancePrediction[];
  top3Appliances?: TopApplianceSummary[];
  efficiencyScore?: number | null;
  efficiencyBand?: string | null;
  tariffNote?: string;
}

export interface SimulatorScenario {
  id: string;
  name: string;
  createdAt: string;
  simulatedExpectedKwh: number;
  simulatedBill: number;
  kwhReduction: number;
  monthlySavingsInr: number;
  hoursByAppliance: Record<string, number>;
}

export interface FeatureImportanceItem {
  feature: string;
  label: string;
  importance: number;
  direction: 'increases' | 'decreases';
}

export interface FeatureImportanceState {
  loaded: boolean;
  connected: boolean;
  modelName?: string;
  generatedAt?: string | null;
  features: FeatureImportanceItem[];
}
