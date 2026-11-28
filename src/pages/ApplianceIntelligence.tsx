import { useState } from 'react';
import {
  Flame,
  Clock,
  Sparkles,
  BrainCircuit,
  ArrowDownRight,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useEnergy } from '../context/EnergyContext';
import { DataTag } from '../components/DataTag';
import { EmptyState } from '../components/EmptyState';
import { formatINR, formatKwh } from '../utils/formatters.js';
import { getChartTheme } from '../utils/chartTheme.js';

const CHART_COLORS = [
  '#10b981',
  '#38bdf8',
  '#059669',
  '#3b82f6',
  '#14b8a6',
  '#0284c7',
  '#22c55e',
  '#64748b',
  '#94a3b8',
];

export function ApplianceIntelligence() {
  const { prediction, featureImportance, navigate, theme } = useEnergy();
  const [chartMode, setChartMode] = useState<'bar' | 'pie'>('bar');
  const chartTheme = getChartTheme(theme === 'dark');

  if (!prediction) {
    return (
      <EmptyState
        title="No appliance data to analyze yet"
        description="Enter your household appliances and daily usage hours to discover your highest consuming devices, unusual daily runtimes, and reduction opportunities."
      />
    );
  }

  const activeAppliances = prediction.appliances
    .filter((a) => a.count > 0 && a.estimatedMonthlyKwh > 0)
    .sort((a, b) => b.estimatedMonthlyKwh - a.estimatedMonthlyKwh);

  const highestConsumers = activeAppliances.filter((a) => a.isHighConsumption);
  const topConsumer = activeAppliances[0] || null;
  const unusualHoursList = activeAppliances.filter((a) => a.isUnusualHours);
  const reductionOpportunities = activeAppliances.filter((a) => Boolean(a.reductionOpportunity));

  return (
    <div className="space-y-8">
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DataTag kind="Estimated" label="Estimated Appliance Usage" />
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Formula: Watts × Daily Hours × 30 days ÷ 1,000 (Never measured)
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-slate-100">
              Appliance-Wise Consumption Intelligence
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Total estimated appliance load:{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatKwh(prediction.totalEstimatedApplianceKwh)}/month
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('household')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Edit Appliances
          </button>
        </div>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Highest Consuming</span>
              </div>
              <DataTag kind="Estimated" />
            </div>

            {activeAppliances.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                No active appliances entered yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {(highestConsumers.length > 0 ? highestConsumers : [topConsumer])
                  .filter(Boolean)
                  .slice(0, 3)
                  .map((item) => (
                    <div
                      key={item!.key}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {item!.name}
                      </span>
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {item!.estimatedMonthlyKwh} kWh ({item!.sharePercent}%)
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Clock className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>Long Daily Hours</span>
              </div>
              <DataTag kind="Actual" label="User Hours" />
            </div>

            {unusualHoursList.length === 0 ? (
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                No appliances flagged for unusually long daily usage based on your entries.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {unusualHoursList.map((item) => (
                  <li key={item.key} className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {item.name}
                    </span>
                    <span className="text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
                      {item.hoursPerDay} hrs/day (typical ≤ {item.unusualHoursThreshold}h)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Sparkles className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>Reduction Opportunities</span>
              </div>
              <DataTag kind="Estimated" />
            </div>

            {reductionOpportunities.length === 0 ? (
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Add active high-draw appliances (like AC or Water Heater) to surface targeted
                reduction tips.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {reductionOpportunities.slice(0, 2).map((item) => (
                  <li key={item.key}>{item.reductionOpportunity}</li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Appliance Breakdown — Estimated contribution
                </h3>
                <DataTag kind="Estimated" />
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Estimated contribution per appliance category (watts × hours × 30 / 1,000)
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0B1210] p-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setChartMode('bar')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  chartMode === 'bar'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Bar Chart (kWh)
              </button>
              <button
                type="button"
                onClick={() => setChartMode('pie')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  chartMode === 'pie'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Share Chart (%)
              </button>
            </div>
          </div>

          {activeAppliances.length === 0 ? (
            <div className="flex h-60 items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1512] text-sm text-slate-500 dark:text-slate-400">
              No active appliances with usage hours greater than zero.
            </div>
          ) : chartMode === 'bar' ? (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeAppliances} margin={{ top: 10, right: 20, left: 0, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: chartTheme.axisText }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    height={55}
                  />
                  <YAxis tick={{ fontSize: 12, fill: chartTheme.axisText }} unit=" kWh" width={70} />
                  <Tooltip
                    formatter={(value: unknown) => [`${value} kWh/mo (Estimated)`, 'Estimated Usage']}
                    contentStyle={chartTheme.tooltipStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    labelStyle={chartTheme.tooltipLabelStyle}
                  />
                  <Bar dataKey="estimatedMonthlyKwh" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {activeAppliances.map((entry, idx) => (
                      <Cell key={entry.key} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activeAppliances}
                    dataKey="estimatedMonthlyKwh"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={110}
                    paddingAngle={2}
                  >
                    {activeAppliances.map((entry, idx) => (
                      <Cell key={entry.key} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown, _name: unknown, props: { payload?: { sharePercent?: number } }) => [
                      `${value} kWh/mo (${props?.payload?.sharePercent ?? 0}% Estimated)`,
                      'Estimated Contribution',
                    ]}
                    contentStyle={chartTheme.tooltipStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    labelStyle={chartTheme.tooltipLabelStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', color: chartTheme.axisText }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Complete Appliance Estimate Table
            </h3>
            <DataTag kind="Estimated" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Appliance</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Hrs / Day</th>
                  <th className="py-2.5 px-3 text-right">Rating (W)</th>
                  <th className="py-2.5 px-3 text-right">Est. kWh / Mo</th>
                  <th className="py-2.5 px-3 text-right">Est. Share</th>
                  <th className="py-2.5 pl-3 text-right">Est. Cost (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {prediction.appliances.map((app) => (
                  <tr
                    key={app.key}
                    className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                      app.count === 0
                        ? 'text-slate-400 dark:text-slate-600'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <td className="py-2.5 pr-4 font-medium">
                      <span>{app.name}</span>
                      {app.isUnusualHours && (
                        <span className="ml-2 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                          (Long hours)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{app.count}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{app.hoursPerDay}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {app.wattsUsed} W
                      <span className="ml-1 text-[11px] text-slate-400 dark:text-slate-500">
                        {app.isDefaultWatts ? '(def)' : ''}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-medium">
                      {app.estimatedMonthlyKwh.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{app.sharePercent}%</td>
                    <td className="py-2.5 pl-3 text-right tabular-nums font-medium">
                      {formatINR(app.estimatedMonthlyCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Model Feature Importance */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-sky-700 dark:text-sky-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Model Feature Importance — What Influences Your Bill
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Separate from estimated appliance wattage above. Loaded strictly from precomputed model
              explanations (<code className="font-mono">public/model/feature_importance.json</code>).
            </p>
          </div>
          <DataTag kind="Predicted" label="Precomputed ML Explanations" />
        </div>

        {!featureImportance.loaded ? (
          <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Checking for precomputed model explanations...
          </div>
        ) : !featureImportance.connected ? (
          <div className="mt-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-6 text-center">
            <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              ML model not connected yet
            </h4>
            <p className="mx-auto mt-2 max-w-xl text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              SHAP feature-importance charts are hidden because{' '}
              <code className="font-mono text-slate-800 dark:text-slate-200">
                public/model/feature_importance.json
              </code>{' '}
              is not present. Once your trained ML model exports precomputed SHAP values into that
              file, the &quot;What influences your bill&quot; chart will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>Model: {featureImportance.modelName}</span>
              {featureImportance.generatedAt && (
                <span>Precomputed: {featureImportance.generatedAt}</span>
              )}
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={featureImportance.features}
                  layout="vertical"
                  margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: chartTheme.axisText }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={190}
                    tick={{ fontSize: 12, fill: chartTheme.yAxisText }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [Number(value).toFixed(3), 'SHAP Importance']}
                    contentStyle={chartTheme.tooltipStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    labelStyle={chartTheme.tooltipLabelStyle}
                  />
                  <Bar dataKey="importance" radius={[0, 6, 6, 0]} maxBarSize={24}>
                    {featureImportance.features.map((item) => (
                      <Cell
                        key={item.feature}
                        fill={
                          item.direction === 'decreases'
                            ? chartTheme.actualGreen
                            : chartTheme.predictedBlue
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400 pt-2">
              <span className="inline-flex items-center gap-1">
                <ArrowUpRight className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                Blue bars push predicted bill higher
              </span>
              <span className="inline-flex items-center gap-1">
                <ArrowDownRight className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                Green bars help lower predicted bill
              </span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
