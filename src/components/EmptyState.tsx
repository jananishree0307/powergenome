import { Zap, ArrowRight } from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';

interface EmptyStateProps {
  title: string;
  description: string;
  ctaLabel?: string;
}

export function EmptyState({
  title,
  description,
  ctaLabel = 'Enter Household Information',
}: EmptyStateProps) {
  const { navigate } = useEnergy();

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-8 sm:p-12 text-center shadow-xs">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-900/10 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-400">
        <Zap className="h-6 w-6" />
      </div>
      <h2 className="mt-5 text-xl font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {description}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate('household')}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-900 dark:bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 dark:hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
        Your entries stay on your device in browser storage — no account or login required.
      </p>
    </div>
  );
}
