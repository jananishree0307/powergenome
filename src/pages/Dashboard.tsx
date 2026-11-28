import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle2,
  Info,
  ArrowRight,
  Sun,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { useEnergy } from '../context/EnergyContext';
import { DataTag } from '../components/DataTag';
import { EmptyState } from '../components/EmptyState';
import { formatINR, formatKwh, formatSignedPercent } from '../utils/formatters.js';
import { getChartTheme } from '../utils/chartTheme.js';

export function Dashboard() {
  const { prediction, householdInput, history, activeAlerts, navigate, theme } = useEnergy();
  const chartTheme = getChartTheme(theme === 'dark');

  if (!prediction || !householdInput) {
    return (
      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-6 sm:p-8 shadow-xs">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-emerald-900 dark:text-emerald-400">
              PowerGenome · Residential Energy Intelligence
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Understand Your Energy. Predict Your Bills. Save Smarter.
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
              Enter your latest electricity bill details and everyday household appliances to get a
              transparent next-month bill estimate, see where electricity goes, and spot simple
              ways to reduce monthly costs.
            </p>
          </div>
        </section>

        <EmptyState
          title="No household energy data yet"
          description="Your dashboard stays empty until you enter your own electricity units, bill amount, and appliances. We never show invented history or fabricated predictions."
          ctaLabel="Enter Household Information"
        />
      </div>
    );
  }

  const isIncrease = prediction.differenceAmount > 0;
  const isDecrease = prediction.differenceAmount < 0;

  const actualHistoryPoints = history
    .filter((entry) => entry.source === 'Actual (user-entered)')
    .slice(0, 6)
    .reverse()
    .map((entry) => ({
      name: `${entry.month.slice(0, 3)} ${String(entry.year).slice(-2)}`,
      fullLabel: `${entry.month} ${entry.year} (Actual)`,
      kwh: entry.unitsKwh,
      kind: 'Actual',
    }));

  const consumptionChartData = [
    ...actualHistoryPoints,
    {
      name: householdInput.month.slice(0, 3),
      fullLabel: `${householdInput.month} (Current Actual)`,
      kwh: prediction.actualUnitsConsumed,
      kind: 'Actual',
    },
    {
      name: 'Next Mo.',
      fullLabel: 'Next Month (Predicted baseline)',
      kwh: prediction.expectedKwh,
      kind: 'Predicted',
    },
  ];

  const billComparisonData = [
    {
      name: 'Previous Bill',
      amount: prediction.previousBill,
      kind: 'Actual',
    },
    {
      name: 'Predicted Bill',
      amount: prediction.predictedBill,
      kind: 'Predicted',
    },
  ];

  const activeAppliances = prediction.appliances
    .filter((a) => a.estimatedMonthlyKwh > 0)
    .sort((a, b) => b.estimatedMonthlyKwh - a.estimatedMonthlyKwh);

  return (
    <div className="space-y-6">
      {/* Welcome & Household Context Header */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Billing Month: {householdInput.month}</span>
            <span aria-hidden="true">·</span>
            <span>{householdInput.familySize} family members</span>
            <span aria-hidden="true">·</span>
            <span>{householdInput.houseArea} sq. ft.</span>
            {householdInput.hasSolarPanel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-400 font-medium">
                  <Sun className="h-3.5 w-3.5" /> Solar available
                </span>
              </>
            )}
          </div>
          <h2 className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 text-balance">
            Welcome to PowerGenome
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Understand Your Energy. Predict Your Bills. Save Smarter.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('prediction')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Full Prediction</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Predicted Next Month Bill
            </span>
            <DataTag kind="Predicted" />
          </div>
          <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {formatINR(prediction.predictedBill)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {prediction.modelBadge} · Expected {formatKwh(prediction.expectedKwh)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Previous Month Bill
            </span>
            <DataTag kind="Actual" />
          </div>
          <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {formatINR(prediction.previousBill)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            User-entered bill for {householdInput.month}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Current Consumption
            </span>
            <DataTag kind="Actual" />
          </div>
          <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {formatKwh(prediction.actualUnitsConsumed)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Appliance sum: {formatKwh(prediction.totalEstimatedApplianceKwh)} (Estimated)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Bill Change vs Previous
            </span>
            <DataTag kind="Predicted" />
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span
              className={`inline-flex items-center gap-1 text-3xl font-bold tracking-tight tabular-nums ${
                isIncrease
                  ? 'text-amber-700 dark:text-amber-400'
                  : isDecrease
                    ? 'text-emerald-800 dark:text-emerald-400'
                    : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {isIncrease ? (
                <TrendingUp className="h-6 w-6 shrink-0" />
              ) : isDecrease ? (
                <TrendingDown className="h-6 w-6 shrink-0" />
              ) : (
                <Minus className="h-6 w-6 shrink-0" />
              )}
              {formatSignedPercent(prediction.differencePercent)}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {isIncrease
              ? `${formatINR(prediction.differenceAmount)} higher than last month`
              : isDecrease
                ? `${formatINR(Math.abs(prediction.differenceAmount))} lower than last month`
                : 'Same as previous month'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Estimated Monthly Savings
            </span>
            <DataTag kind="Estimated" />
          </div>
          <div className="mt-3 text-3xl font-bold tracking-tight text-emerald-900 dark:text-emerald-400 tabular-nums">
            {formatINR(prediction.estimatedMonthlySavings)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            By trimming high-consumption or long-hour appliance use
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Energy Efficiency Score
            </span>
            <DataTag kind="Estimated" />
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
                {prediction.efficiency.score}
              </span>
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                / 100 · {prediction.efficiency.band}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('efficiency')}
              className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 whitespace-nowrap cursor-pointer"
            >
              Breakdown →
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {prediction.efficiency.disclaimer}
          </p>
        </div>
      </section>

      {/* Charts Row 1 */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Monthly Consumption (kWh)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Your recorded months (Actual) alongside next month&apos;s baseline expectation (Predicted)
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <DataTag kind="Actual" />
              <DataTag kind="Predicted" />
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={consumptionChartData} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: chartTheme.axisText }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: chartTheme.axisText }} axisLine={false} tickLine={false} unit=" kWh" width={68} />
                <Tooltip
                  formatter={(value: unknown) => [`${value} kWh`, 'Consumption']}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ''}
                  contentStyle={chartTheme.tooltipStyle}
                  itemStyle={chartTheme.tooltipItemStyle}
                  labelStyle={chartTheme.tooltipLabelStyle}
                />
                <Bar dataKey="kwh" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {consumptionChartData.map((entry, idx) => (
                    <Cell
                      key={`cell-${idx}`}
                      fill={entry.kind === 'Predicted' ? chartTheme.predictedBlue : chartTheme.actualGreen}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Previous vs Predicted Bill (₹)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {prediction.modelBadge} · {prediction.tariffNote}
              </p>
            </div>
            <DataTag kind="Predicted" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={billComparisonData} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: chartTheme.axisText }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: chartTheme.axisText }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}`}
                  width={68}
                />
                <Tooltip
                  formatter={(value: unknown) => [formatINR(Number(value)), 'Bill Amount']}
                  contentStyle={chartTheme.tooltipStyle}
                  itemStyle={chartTheme.tooltipItemStyle}
                  labelStyle={chartTheme.tooltipLabelStyle}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={72}>
                  {billComparisonData.map((entry, idx) => (
                    <Cell
                      key={`bill-${idx}`}
                      fill={entry.kind === 'Predicted' ? chartTheme.predictedBlue : chartTheme.actualGreen}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Bottom Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Appliance-Wise Consumption (kWh / month)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Estimated using watts × daily hours × 30 days ÷ 1,000
              </p>
            </div>
            <div className="flex items-center gap-2">
              <DataTag kind="Estimated" />
              <button
                type="button"
                onClick={() => navigate('appliances')}
                className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 whitespace-nowrap cursor-pointer"
              >
                View details →
              </button>
            </div>
          </div>

          {activeAppliances.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-[#0D1512] p-6 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No active appliances entered
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add appliance counts and daily usage hours in Household Info to see your breakdown.
              </p>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activeAppliances}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: chartTheme.axisText }} unit=" kWh" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    tick={{ fontSize: 12, fill: chartTheme.yAxisText }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [`${value} kWh/mo (Estimated)`, 'Consumption']}
                    contentStyle={chartTheme.tooltipStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    labelStyle={chartTheme.tooltipLabelStyle}
                  />
                  <Bar dataKey="estimatedMonthlyKwh" fill={chartTheme.actualGreen} radius={[0, 6, 6, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Top Alerts Card */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Top Alerts
            </h3>
            <button
              type="button"
              onClick={() => navigate('alerts')}
              className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 whitespace-nowrap cursor-pointer"
            >
              View all ({activeAlerts.length}) →
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {activeAlerts.length === 0 ? (
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 p-4 text-xs text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>No active alerts right now.</span>
              </div>
            ) : (
              activeAlerts.slice(0, 4).map((alert) => {
                const Icon =
                  alert.severity === 'High' || alert.severity === 'Medium'
                    ? AlertTriangle
                    : Info;
                const iconClass =
                  alert.severity === 'High'
                    ? 'text-red-600 dark:text-red-400'
                    : alert.severity === 'Medium'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-sky-600 dark:text-sky-400';
                const bgClass =
                  alert.severity === 'High'
                    ? 'bg-red-50/60 border-red-200 dark:bg-red-950/35 dark:border-red-900/60'
                    : alert.severity === 'Medium'
                      ? 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/35 dark:border-amber-900/60'
                      : 'bg-sky-50/70 border-sky-200 dark:bg-sky-950/35 dark:border-sky-900/60';

                return (
                  <div key={alert.id} className={`rounded-lg border p-3.5 ${bgClass}`}>
                    <div className="flex items-start gap-2.5">
                      <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${iconClass}`} />
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {alert.type} · {alert.severity}
                        </span>
                        <p className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                          {alert.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {alert.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
