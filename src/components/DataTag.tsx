import type { DataTagKind } from '../types/energy';

const TAG_STYLES: Record<DataTagKind, string> = {
  Actual:
    'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80',
  Estimated:
    'bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/80',
  Simulated:
    'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80',
  Predicted:
    'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/80',
};

interface DataTagProps {
  kind: DataTagKind;
  label?: string;
}

export function DataTag({ kind, label }: DataTagProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap shrink-0 ${TAG_STYLES[kind]}`}
    >
      {label || kind}
    </span>
  );
}
