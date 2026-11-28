import { useMemo } from 'react';
import { CheckCircle2, Circle, Sparkles, ArrowRight } from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';
import { generateRecommendations } from '../services/predictionService.js';
import type { SeverityLevel, SmartRecommendation } from '../types/energy';
import { DataTag } from '../components/DataTag';
import { EmptyState } from '../components/EmptyState';
import { formatINR } from '../utils/formatters.js';

const PRIORITY_STYLES: Record<SeverityLevel, string> = {
  High: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-900/70',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/70',
  Low: 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
};

export function SmartRecommendations() {
  const {
    householdInput,
    prediction,
    completedRecIds,
    toggleRecCompleted,
    navigate,
  } = useEnergy();

  const recommendations = useMemo<SmartRecommendation[]>(() => {
    if (!householdInput || !prediction) return [];
    return generateRecommendations(householdInput, prediction) as SmartRecommendation[];
  }, [householdInput, prediction]);

  if (!householdInput || !prediction) {
    return (
      <EmptyState
        title="No household data for recommendations yet"
        description="Enter your household appliances and daily usage hours first. Recommendations are generated strictly from the appliances and conditions you enter."
      />
    );
  }

  if (recommendations.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-8 sm:p-10 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-900/10 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-400">
          <Sparkles className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
          No active appliance data found
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
          Add at least one appliance with quantity and daily usage hours in Household Info to
          generate personalized recommendations.
        </p>
        <button
          type="button"
          onClick={() => navigate('household')}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-900 dark:bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 cursor-pointer"
        >
          <span>Update Appliances</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const completedCount = recommendations.filter((r) => completedRecIds.includes(r.id)).length;
  const totalCount = recommendations.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const totalSavingsAchieved = recommendations
    .filter((r) => completedRecIds.includes(r.id))
    .reduce((sum, r) => sum + r.estimatedSavingsInr, 0);

  const totalPotentialSavings = recommendations.reduce(
    (sum, r) => sum + r.estimatedSavingsInr,
    0
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DataTag kind="Estimated" label="Estimated Savings" />
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Generated strictly from your entered appliances for {householdInput.month}
              </span>
            </div>
            <h2 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              Smart Energy Recommendations
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Mark actions you adopt to track your estimated monthly bill savings.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 shrink-0">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] px-4 py-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">Savings Achieved</div>
              <div className="mt-1 text-2xl font-bold text-emerald-900 dark:text-emerald-400 tabular-nums">
                {formatINR(totalSavingsAchieved)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                of {formatINR(totalPotentialSavings)} est./mo
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] px-4 py-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">Actions Completed</div>
              <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {completedCount} / {totalCount}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {progressPercent}% complete
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            <span>Adoption Progress</span>
            <span className="tabular-nums">
              {completedCount} of {totalCount} completed
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-800 dark:bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map((rec) => {
          const isCompleted = completedRecIds.includes(rec.id);

          return (
            <article
              key={rec.id}
              className={`rounded-xl border p-5 shadow-xs flex flex-col justify-between transition-colors ${
                isCompleted
                  ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/30'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18]'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${PRIORITY_STYLES[rec.priority]}`}
                  >
                    Priority: {rec.priority}
                  </span>
                  <DataTag kind="Estimated" label={`Est. ${formatINR(rec.estimatedSavingsInr)}/mo`} />
                </div>

                <h3
                  className={`mt-3 text-base font-semibold ${
                    isCompleted
                      ? 'text-emerald-950 dark:text-emerald-300 line-through decoration-emerald-700/50 dark:decoration-emerald-400/50'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {rec.title}
                </h3>

                <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  <p>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Why this matters:{' '}
                    </span>
                    {rec.reason}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Suggested action:{' '}
                    </span>
                    {rec.suggestedAction}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  Estimated savings:{' '}
                  <span className="font-semibold text-emerald-900 dark:text-emerald-400">
                    {formatINR(rec.estimatedSavingsInr)}/mo
                  </span>{' '}
                  ({rec.estimatedSavingsKwh} kWh)
                </div>

                <button
                  type="button"
                  onClick={() => toggleRecCompleted(rec.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCompleted
                      ? 'bg-emerald-900 dark:bg-emerald-600 text-white hover:bg-emerald-800 dark:hover:bg-emerald-500'
                      : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {isCompleted ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Completed</span>
                    </>
                  ) : (
                    <>
                      <Circle className="h-4 w-4 text-slate-400" />
                      <span>Mark as completed</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
