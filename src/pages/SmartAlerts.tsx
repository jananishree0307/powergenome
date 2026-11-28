import { useState } from 'react';
import {
  AlertTriangle,
  Info,
  BellOff,
  RotateCcw,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';
import type { SeverityLevel } from '../types/energy';
import { EmptyState } from '../components/EmptyState';
import { DataTag } from '../components/DataTag';

const SEVERITY_BADGE: Record<SeverityLevel, string> = {
  High: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-900/70',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/70',
  Low: 'bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900/70',
};

const SEVERITY_CARD: Record<SeverityLevel, string> = {
  High: 'border-red-200/80 dark:border-red-900/60 bg-white dark:bg-[#111B18]',
  Medium: 'border-amber-200/80 dark:border-amber-900/60 bg-white dark:bg-[#111B18]',
  Low: 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18]',
};

export function SmartAlerts() {
  const {
    prediction,
    activeAlerts,
    dismissedAlertIds,
    dismissAlert,
    restoreAllAlerts,
  } = useEnergy();

  const [severityFilter, setSeverityFilter] = useState<'All' | SeverityLevel>('All');

  if (!prediction) {
    return (
      <EmptyState
        title="No active household alerts yet"
        description="Submit your Household Information to evaluate bill spikes, excessive AC runtime, seasonal conditions, and potential wastage alerts."
      />
    );
  }

  const filteredAlerts =
    severityFilter === 'All'
      ? activeAlerts
      : activeAlerts.filter((a) => a.severity === severityFilter);

  const highCount = activeAlerts.filter((a) => a.severity === 'High').length;
  const mediumCount = activeAlerts.filter((a) => a.severity === 'Medium').length;
  const lowCount = activeAlerts.filter((a) => a.severity === 'Low').length;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DataTag kind="Estimated" label="In-App Alert Monitor" />
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {activeAlerts.length} active alert{activeAlerts.length === 1 ? '' : 's'}
                {dismissedAlertIds.length > 0 && ` · ${dismissedAlertIds.length} dismissed`}
              </span>
            </div>
            <h2 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
              Smart Energy Alerts
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Clear explanations of why each alert triggered based on your entered usage and baseline estimate.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0B1210] p-1">
              {(['All', 'High', 'Medium', 'Low'] as const).map((level) => {
                const count =
                  level === 'All'
                    ? activeAlerts.length
                    : level === 'High'
                      ? highCount
                      : level === 'Medium'
                        ? mediumCount
                        : lowCount;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSeverityFilter(level)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      severityFilter === level
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {level} ({count})
                  </button>
                );
              })}
            </div>

            {dismissedAlertIds.length > 0 && (
              <button
                type="button"
                onClick={restoreAllAlerts}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Dismissed</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {filteredAlerts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-10 text-center shadow-xs">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-900/10 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-400">
            {activeAlerts.length === 0 ? (
              <CheckCircle2 className="h-6 w-6" />
            ) : (
              <BellOff className="h-5 w-5" />
            )}
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
            {activeAlerts.length === 0
              ? 'All alerts cleared or none triggered'
              : `No ${severityFilter} severity alerts`}
          </h3>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {dismissedAlertIds.length > 0
              ? 'You can restore dismissed alerts anytime using the button above.'
              : 'Switch severity filter or update your household data to re-evaluate.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredAlerts.map((alert) => {
            const Icon =
              alert.severity === 'High' || alert.severity === 'Medium'
                ? AlertTriangle
                : Info;

            const iconColor =
              alert.severity === 'High'
                ? 'text-red-600 dark:text-red-400'
                : alert.severity === 'Medium'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-sky-600 dark:text-sky-400';

            return (
              <article
                key={alert.id}
                className={`rounded-xl border p-5 shadow-xs ${SEVERITY_CARD[alert.severity]}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className={`h-5 w-5 mt-0.5 shrink-0 ${iconColor}`} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${SEVERITY_BADGE[alert.severity]}`}
                        >
                          {alert.severity} Severity
                        </span>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {alert.type}
                        </span>
                      </div>

                      <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                        {alert.title}
                      </h3>

                      <p className="mt-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {alert.description}
                      </p>

                      <div className="mt-3 rounded-lg bg-[#F6FAF8] dark:bg-[#0D1512] border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          Why this triggered:{' '}
                        </span>
                        {alert.reason}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => dismissAlert(alert.id)}
                    aria-label={`Dismiss ${alert.title}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Dismiss</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
