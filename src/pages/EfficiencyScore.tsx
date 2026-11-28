import {
  TrendingUp,
  TrendingDown,
  Minus,
  Lightbulb,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useEnergy } from '../context/EnergyContext';
import { DataTag } from '../components/DataTag';
import { EmptyState } from '../components/EmptyState';
import { getChartTheme } from '../utils/chartTheme.js';

function CircularGauge({
  score,
  band,
  isDark,
}: {
  score: number;
  band: string;
  isDark: boolean;
}) {
  const radius = 74;
  const stroke = 12;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset =
    circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  const strokeColor =
    score >= 80
      ? isDark
        ? '#10b981'
        : '#065f46'
      : score >= 55
        ? isDark
          ? '#38bdf8'
          : '#0284c7'
        : isDark
          ? '#fbbf24'
          : '#d97706';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg height={radius * 2} width={radius * 2} className="-rotate-90">
        <circle
          stroke={isDark ? '#1e293b' : '#e2e8f0'}
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        <circle
          stroke={strokeColor}
          fill="transparent"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          style={{ strokeDashoffset, transition: 'stroke-dashoffset 0.5s ease' }}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
          {score}
        </span>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          out of 100
        </span>
        <span className="mt-1 text-xs font-semibold" style={{ color: strokeColor }}>
          {band}
        </span>
      </div>
    </div>
  );
}

export function EfficiencyScore() {
  const { prediction, history, theme } = useEnergy();
  const isDark = theme === 'dark';
  const chartTheme = getChartTheme(isDark);

  if (!prediction) {
    return (
      <EmptyState
        title="No efficiency score calculated yet"
        description="Submit your Household Information first to see how units per person, house area, thermal appliances, and solar availability shape your score."
      />
    );
  }

  const { efficiency } = prediction;
  const archivedScores = history
    .filter((h) => typeof h.efficiencyScore === 'number')
    .slice(0, 11)
    .reverse()
    .map((h) => ({
      month: `${h.month.slice(0, 3)} ${String(h.year).slice(-2)}`,
      fullMonth: `${h.month} ${h.year} (Archived)`,
      score: h.efficiencyScore as number,
    }));

  const scoreHistoryData = [
    ...archivedScores,
    {
      month: 'Current',
      fullMonth: `${prediction.month} (Current Session)`,
      score: efficiency.score,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center gap-8">
          <div className="flex justify-center md:justify-start shrink-0">
            <CircularGauge score={efficiency.score} band={efficiency.band} isDark={isDark} />
          </div>

          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <DataTag kind="Estimated" label="Project-Defined Indicator" />
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Base score: {efficiency.baseScore} / 100
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              Household Energy Efficiency Score
            </h2>

            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              Calculated transparently from your units per person, units per sq. ft., AC and water
              heater daily hours, number of high-load appliances, and solar availability.
            </p>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] px-4 py-2.5 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
              <Info className="h-4 w-4 text-sky-700 dark:text-sky-400 shrink-0 mt-0.5" />
              <span>
                <strong>Notice:</strong> {efficiency.disclaimer}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Factor-by-Factor Score Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              See how each household parameter adds or deducts points from the {efficiency.baseScore}-point baseline
            </p>
          </div>
          <DataTag kind="Estimated" />
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {efficiency.factors.map((factor) => {
            const Icon =
              factor.delta > 0 ? TrendingUp : factor.delta < 0 ? TrendingDown : Minus;
            const deltaColor =
              factor.delta > 0
                ? 'text-emerald-800 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-800/70'
                : factor.delta < 0
                  ? 'text-red-800 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950/60 dark:border-red-900/70'
                  : 'text-slate-700 bg-slate-50 border-slate-200 dark:text-slate-300 dark:bg-slate-800/60 dark:border-slate-700';

            return (
              <div
                key={factor.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {factor.label}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      ({factor.metric})
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {factor.tip}
                  </p>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold tabular-nums self-start sm:self-center shrink-0 ${deltaColor}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>
                    {factor.delta > 0 ? `+${factor.delta}` : factor.delta} pts
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb className="h-4 w-4 text-emerald-800 dark:text-emerald-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Ways to Improve Your Score
            </h3>
          </div>

          <ul className="space-y-3">
            {efficiency.improvementTips.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-3.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
              >
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {item.label}:{' '}
                </span>
                {item.tip}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Efficiency Progress Over Time
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Shown once 2 or more monthly assessments are logged
              </p>
            </div>
            <DataTag kind="Estimated" />
          </div>

          {scoreHistoryData.length < 2 ? (
            <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-slate-700 bg-[#F6FAF8] dark:bg-[#0D1512] p-6 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Not enough history for a trend yet
              </p>
              <p className="mt-1.5 max-w-xs text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Currently {scoreHistoryData.length} month recorded. Calculate another month in
                Household Info to see your score progression chart.
              </p>
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreHistoryData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: chartTheme.axisText }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: chartTheme.axisText }} width={40} />
                  <Tooltip
                    formatter={(val: unknown) => [`${val} / 100`, 'Efficiency Score']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullMonth || ''}
                    contentStyle={chartTheme.tooltipStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    labelStyle={chartTheme.tooltipLabelStyle}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke={chartTheme.actualGreen}
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: chartTheme.actualGreen }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
