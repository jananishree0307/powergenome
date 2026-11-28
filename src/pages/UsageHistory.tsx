import React, { useMemo, useState } from 'react';
import {
  Plus,
  Download,
  Pencil,
  Trash2,
  Calendar,
  Check,
  X,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useEnergy } from '../context/EnergyContext';
import { APPLIANCE_DEFINITIONS, MONTHS_LIST } from '../utils/applianceDefaults.js';
import type { HistoryRecord } from '../types/energy';
import { DataTag } from '../components/DataTag';
import { formatINR, formatKwh } from '../utils/formatters.js';
import { getChartTheme } from '../utils/chartTheme.js';

function getSeasonLabel(month: string): 'Summer (Mar–Jun)' | 'Monsoon (Jul–Oct)' | 'Winter (Nov–Feb)' {
  if (['March', 'April', 'May', 'June'].includes(month)) return 'Summer (Mar–Jun)';
  if (['July', 'August', 'September', 'October'].includes(month)) return 'Monsoon (Jul–Oct)';
  return 'Winter (Nov–Feb)';
}

export function UsageHistory() {
  const {
    history,
    addManualRecord,
    updateManualRecord,
    deleteHistoryRecord,
    clearAllHistory,
    theme,
  } = useEnergy();
  const chartTheme = getChartTheme(theme === 'dark');

  const currentYear = new Date().getFullYear();
  const [month, setMonth] = useState(MONTHS_LIST[new Date().getMonth()] || 'January');
  const [year, setYear] = useState(String(currentYear));
  const [unitsKwh, setUnitsKwh] = useState('');
  const [billInr, setBillInr] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    month: string;
    year: string;
    unitsKwh: string;
    billInr: string;
  } | null>(null);

  const [selectedRecord, setSelectedRecord] = useState<HistoryRecord | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // History is stored newest first; keep explicit sort newest-first by timestamp
  const newestFirstRecords = useMemo(() => {
    return [...history].sort(
      (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
    );
  }, [history]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const yr = Number(year);
    const units = Number(unitsKwh);
    const bill = Number(billInr);

    if (!month || Number.isNaN(yr) || yr < 2000 || yr > 2100) {
      setFormError('Enter a valid month and year (2000–2100).');
      return;
    }
    if (unitsKwh === '' || Number.isNaN(units) || units < 0 || units > 50000) {
      setFormError('Enter electricity units consumed (0 or more kWh).');
      return;
    }
    if (billInr === '' || Number.isNaN(bill) || bill < 0 || bill > 500000) {
      setFormError('Enter a valid bill amount in ₹.');
      return;
    }

    addManualRecord({
      month,
      year: yr,
      unitsKwh: Number(units.toFixed(1)),
      billInr: Math.round(bill),
    });

    setUnitsKwh('');
    setBillInr('');
    setFormError(null);
  };

  const startEdit = (record: HistoryRecord) => {
    setEditingId(record.id);
    setEditDraft({
      month: record.month,
      year: String(record.year),
      unitsKwh: String(record.unitsKwh),
      billInr: String(record.billInr ?? 0),
    });
  };

  const saveEdit = (original: HistoryRecord) => {
    if (!editDraft) return;
    const yr = Number(editDraft.year);
    const units = Number(editDraft.unitsKwh);
    const bill = Number(editDraft.billInr);
    if (Number.isNaN(yr) || Number.isNaN(units) || Number.isNaN(bill) || units < 0 || bill < 0) {
      return;
    }
    updateManualRecord({
      ...original,
      month: editDraft.month,
      year: yr,
      unitsKwh: Number(units.toFixed(1)),
      billInr: Math.round(bill),
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const handleExportCsv = () => {
    if (newestFirstRecords.length === 0) return;
    const header =
      'Timestamp,Source,Month,Year,Actual Units (kWh),Actual/Previous Bill (INR),Expected Consumption (kWh),Predicted Bill (INR),Efficiency Score';
    const rows = newestFirstRecords.map((r) => {
      const actualBill =
        r.source === 'Actual (user-entered)' ? r.billInr ?? '' : r.previousBill ?? '';
      const expectedKwh =
        r.source === 'Predicted (baseline)' ? r.expectedConsumptionKwh ?? '' : '';
      const predBill = r.source === 'Predicted (baseline)' ? r.predictedBill ?? '' : '';
      const eff = r.efficiencyScore ?? '';
      return [
        r.timestamp,
        `"${r.source}"`,
        r.month,
        r.year,
        r.unitsKwh,
        actualBill,
        expectedKwh,
        predBill,
        eff,
      ].join(',');
    });
    const csvContent = [header, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'powergenome_usage_history.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Charts show newest first and strictly separate Predicted (baseline) from Actual (user-entered)
  const chartData = newestFirstRecords.map((r, idx) => {
    const isPredicted = r.source === 'Predicted (baseline)';
    return {
      label: `${r.month.slice(0, 3)} ${String(r.year).slice(-2)} #${newestFirstRecords.length - idx}`,
      fullLabel: `${r.month} ${r.year} · ${r.source}`,
      actualUnitsKwh: isPredicted ? null : r.unitsKwh,
      predictedExpectedKwh: isPredicted ? r.expectedConsumptionKwh ?? r.unitsKwh : null,
      actualBillInr: isPredicted ? null : r.billInr ?? 0,
      predictedBillInr: isPredicted ? r.predictedBill ?? 0 : null,
    };
  });

  // Seasonal pattern ONLY when 6+ records exist
  const seasonalSummary = useMemo(() => {
    if (newestFirstRecords.length < 6) return null;
    const buckets: Record<string, { count: number; totalUnits: number; totalBill: number }> = {
      'Summer (Mar–Jun)': { count: 0, totalUnits: 0, totalBill: 0 },
      'Monsoon (Jul–Oct)': { count: 0, totalUnits: 0, totalBill: 0 },
      'Winter (Nov–Feb)': { count: 0, totalUnits: 0, totalBill: 0 },
    };

    for (const r of newestFirstRecords) {
      const season = getSeasonLabel(r.month);
      buckets[season].count += 1;
      buckets[season].totalUnits += r.unitsKwh;
      const billVal =
        r.source === 'Predicted (baseline)' ? r.predictedBill ?? 0 : r.billInr ?? 0;
      buckets[season].totalBill += billVal;
    }

    return Object.entries(buckets)
      .filter(([, val]) => val.count > 0)
      .map(([season, val]) => ({
        season,
        monthsLogged: val.count,
        avgUnits: Number((val.totalUnits / val.count).toFixed(1)),
        avgBill: Math.round(val.totalBill / val.count),
      }))
      .sort((a, b) => b.avgUnits - a.avgUnits);
  }, [newestFirstRecords]);

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <DataTag kind="Actual" label="Actual (user-entered)" />
            <DataTag kind="Predicted" label="Predicted (baseline)" />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {newestFirstRecords.length} record{newestFirstRecords.length === 1 ? '' : 's'} archived
            </span>
          </div>
          <h2 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Usage &amp; Prediction History
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Completed sessions are archived here automatically on page reload or Reset. You can also log actual past monthly bills below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={newestFirstRecords.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setShowClearConfirm(true)}
            disabled={newestFirstRecords.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/40 px-3.5 py-2 text-xs sm:text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear all history</span>
          </button>
        </div>
      </section>

      {/* Add Manual Actual Record Form */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Add Actual Monthly Bill Record
          </h3>
          <DataTag kind="Actual" label="Actual (user-entered)" />
        </div>
        <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label htmlFor="hist-month" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Month
            </label>
            <select
              id="hist-month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
            >
              {MONTHS_LIST.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="hist-year" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Year
            </label>
            <input
              id="hist-year"
              type="number"
              min={2000}
              max={2100}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="hist-units" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Units Consumed (kWh)
            </label>
            <input
              id="hist-units"
              type="number"
              min={0}
              step="0.1"
              placeholder="e.g. 320"
              value={unitsKwh}
              onChange={(e) => setUnitsKwh(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="hist-bill" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Bill Amount (₹)
            </label>
            <input
              id="hist-bill"
              type="number"
              min={0}
              step="1"
              placeholder="e.g. 2400"
              value={billInr}
              onChange={(e) => setBillInr(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-900 dark:bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 whitespace-nowrap cursor-pointer h-[38px]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Record</span>
          </button>
        </form>
        {formError && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{formError}</p>}
      </section>

      {/* Empty State */}
      {newestFirstRecords.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-10 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-900/10 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-400">
            <Calendar className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
            No archived or logged records yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            PowerGenome never preloads sample data. Complete a bill calculation (then reset or
            reopen the app) or add an actual monthly bill above to start your permanent history.
          </p>
        </div>
      ) : (
        <>
          {/* Charts: Separate Actual (user-entered) and Predicted (baseline) series, newest first */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Consumption Trend (kWh · Newest First)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Actual user-entered units vs Predicted baseline expected consumption
                  </p>
                </div>
              </div>

              <div className="h-68 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartTheme.axisText }} />
                    <YAxis tick={{ fontSize: 12, fill: chartTheme.axisText }} unit=" kWh" width={68} />
                    <Tooltip
                      formatter={(val: unknown, name: unknown) => [`${val} kWh`, String(name)]}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ''}
                      contentStyle={chartTheme.tooltipStyle}
                      itemStyle={chartTheme.tooltipItemStyle}
                      labelStyle={chartTheme.tooltipLabelStyle}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: chartTheme.axisText }} />
                    <Line
                      type="monotone"
                      name="Actual (user-entered)"
                      dataKey="actualUnitsKwh"
                      stroke={chartTheme.actualGreen}
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: chartTheme.actualGreen }}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      name="Predicted (baseline)"
                      dataKey="predictedExpectedKwh"
                      stroke={chartTheme.predictedBlue}
                      strokeWidth={2.5}
                      strokeDasharray="5 4"
                      dot={{ r: 4, fill: chartTheme.predictedBlue }}
                      connectNulls={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Monthly Bills (₹ · Newest First)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Actual bills kept separate from Predicted (baseline) estimates
                  </p>
                </div>
              </div>

              <div className="h-68 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartTheme.axisText }} />
                    <YAxis
                      tick={{ fontSize: 12, fill: chartTheme.axisText }}
                      tickFormatter={(v) => `₹${v}`}
                      width={64}
                    />
                    <Tooltip
                      formatter={(val: unknown, name: unknown) => [
                        formatINR(Number(val)),
                        String(name),
                      ]}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ''}
                      contentStyle={chartTheme.tooltipStyle}
                      itemStyle={chartTheme.tooltipItemStyle}
                      labelStyle={chartTheme.tooltipLabelStyle}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: chartTheme.axisText }} />
                    <Bar
                      name="Actual (user-entered)"
                      dataKey="actualBillInr"
                      fill={chartTheme.actualGreen}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                    <Bar
                      name="Predicted (baseline)"
                      dataKey="predictedBillInr"
                      fill={chartTheme.predictedBlue}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Seasonal Pattern (ONLY when 6+ records exist) */}
          {seasonalSummary ? (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Seasonal Consumption Pattern
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Calculated from your {newestFirstRecords.length} logged records
                  </p>
                </div>
                <DataTag kind="Actual" label="6+ Records" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {seasonalSummary.map((item) => (
                  <div
                    key={item.season}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-4"
                  >
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {item.season}
                    </p>
                    <p className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatKwh(item.avgUnits)} / mo
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      Avg bill: {formatINR(item.avgBill)} · {item.monthsLogged} record
                      {item.monthsLogged === 1 ? '' : 's'}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] px-5 py-4 text-xs text-slate-600 dark:text-slate-400 shadow-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Seasonal Pattern Insight:
              </span>{' '}
              Add or archive at least <strong>6 records</strong> ({6 - newestFirstRecords.length} more needed) to
              view your Summer, Monsoon, and Winter averages.
            </div>
          )}

          {/* Records Table (Newest First) */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
              History Records (Newest First)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4">Date &amp; Month</th>
                    <th className="py-2.5 px-3">Source</th>
                    <th className="py-2.5 px-3 text-right">Units / Expected</th>
                    <th className="py-2.5 px-3 text-right">Bill / Predicted</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {newestFirstRecords.map((rec) => {
                    const isPredicted = rec.source === 'Predicted (baseline)';
                    const isEditing = !isPredicted && editingId === rec.id && editDraft;

                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 pr-4">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <select
                                value={editDraft.month}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, month: e.target.value })
                                }
                                className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                              >
                                {MONTHS_LIST.map((m) => (
                                  <option key={m} value={m}>
                                    {m}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                value={editDraft.year}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, year: e.target.value })
                                }
                                className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-2 py-1 text-right text-xs tabular-nums text-slate-900 dark:text-slate-100"
                              />
                            </div>
                          ) : (
                            <div>
                              <div className="font-medium text-slate-900 dark:text-slate-100">
                                {rec.month} {rec.year}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                Saved {new Date(rec.timestamp).toLocaleString('en-IN')}
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          <DataTag
                            kind={isPredicted ? 'Predicted' : 'Actual'}
                            label={rec.source}
                          />
                        </td>

                        <td className="py-3 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                          {isEditing ? (
                            <input
                              type="number"
                              step="0.1"
                              value={editDraft.unitsKwh}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, unitsKwh: e.target.value })
                              }
                              className="w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-2 py-1 text-right text-xs tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          ) : isPredicted ? (
                            <div>
                              <div className="font-medium text-sky-700 dark:text-sky-400">
                                {formatKwh(rec.expectedConsumptionKwh ?? rec.unitsKwh)}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                Entered: {formatKwh(rec.unitsKwh)}
                              </div>
                            </div>
                          ) : (
                            formatKwh(rec.unitsKwh)
                          )}
                        </td>

                        <td className="py-3 px-3 text-right tabular-nums font-medium text-slate-900 dark:text-slate-100">
                          {isEditing ? (
                            <input
                              type="number"
                              value={editDraft.billInr}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, billInr: e.target.value })
                              }
                              className="w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-2 py-1 text-right text-xs tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          ) : isPredicted ? (
                            <div>
                              <div className="font-semibold text-sky-700 dark:text-sky-400">
                                {formatINR(rec.predictedBill ?? 0)}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                Prev: {formatINR(rec.previousBill ?? 0)}
                              </div>
                            </div>
                          ) : (
                            formatINR(rec.billInr ?? 0)
                          )}
                        </td>

                        <td className="py-3 pl-3 text-right">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => saveEdit(rec)}
                                aria-label="Save changes"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 cursor-pointer"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(null);
                                  setEditDraft(null);
                                }}
                                aria-label="Cancel edit"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedRecord(rec)}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View details</span>
                              </button>

                              {!isPredicted && (
                                <button
                                  type="button"
                                  onClick={() => startEdit(rec)}
                                  aria-label={`Edit ${rec.month} ${rec.year}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => deleteHistoryRecord(rec.id)}
                                aria-label={`Delete ${rec.month} ${rec.year}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/60 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Clear All History Confirmation Modal */}
      {showClearConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <h3
                  id="clear-history-title"
                  className="text-lg font-semibold text-slate-900 dark:text-slate-100"
                >
                  Clear all usage history?
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  This will permanently remove all {newestFirstRecords.length} saved records from
                  your browser storage. This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllHistory();
                  setShowClearConfirm(false);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 cursor-pointer"
              >
                Confirm Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {selectedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-details-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <DataTag
                    kind={selectedRecord.source === 'Predicted (baseline)' ? 'Predicted' : 'Actual'}
                    label={selectedRecord.source}
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {new Date(selectedRecord.timestamp).toLocaleString('en-IN')}
                  </span>
                </div>
                <h3
                  id="record-details-title"
                  className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  {selectedRecord.month} {selectedRecord.year} — Saved Record Details
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close details"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedRecord.source === 'Actual (user-entered)' ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Units Consumed</div>
                  <div className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatKwh(selectedRecord.unitsKwh)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Actual Bill Paid</div>
                  <div className="mt-1 text-xl font-bold text-emerald-900 dark:text-emerald-400 tabular-nums">
                    {formatINR(selectedRecord.billInr ?? 0)}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Predicted Baseline Results */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-3.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Predicted Bill
                    </div>
                    <div className="mt-1 text-lg font-bold text-sky-700 dark:text-sky-400 tabular-nums">
                      {formatINR(selectedRecord.predictedBill ?? 0)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-3.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Expected Units
                    </div>
                    <div className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatKwh(selectedRecord.expectedConsumptionKwh ?? 0)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-3.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Previous Bill
                    </div>
                    <div className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatINR(selectedRecord.previousBill ?? 0)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-3.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Efficiency Score
                    </div>
                    <div className="mt-1 text-lg font-bold text-emerald-900 dark:text-emerald-400 tabular-nums">
                      {selectedRecord.efficiencyScore ?? '—'} / 100
                    </div>
                  </div>
                </div>

                {/* Household Inputs Snapshot */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    Saved Household Inputs
                  </h4>
                  <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                      <dt className="text-slate-500 dark:text-slate-400">Family Size</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {selectedRecord.familySize} people
                      </dd>
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                      <dt className="text-slate-500 dark:text-slate-400">House Area</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {selectedRecord.houseArea} sq. ft.
                      </dd>
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                      <dt className="text-slate-500 dark:text-slate-400">Avg Temperature</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {selectedRecord.temperature} °C
                      </dd>
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                      <dt className="text-slate-500 dark:text-slate-400">Solar Panel</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                        {selectedRecord.hasSolarPanel ? 'Yes' : 'No'}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                      <dt className="text-slate-500 dark:text-slate-400">Entered Units</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatKwh(selectedRecord.unitsKwh)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Top 3 Appliances */}
                {selectedRecord.top3Appliances && selectedRecord.top3Appliances.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                      Top Consuming Appliances (Estimated)
                    </h4>
                    <div className="space-y-2">
                      {selectedRecord.top3Appliances.map((app) => (
                        <div
                          key={app.name}
                          className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] px-3.5 py-2 text-xs"
                        >
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {app.name} ({app.count} × {app.hoursPerDay}h/day @ {app.wattsUsed}W)
                          </span>
                          <span className="font-semibold text-emerald-900 dark:text-emerald-400 tabular-nums">
                            {app.estimatedMonthlyKwh} kWh ({app.sharePercent}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* All Entered Appliance Inputs */}
                {selectedRecord.applianceInputs && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
                      All Saved Appliance Inputs
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                            <th className="py-1.5 pr-3">Appliance</th>
                            <th className="py-1.5 px-2 text-right">Qty</th>
                            <th className="py-1.5 px-2 text-right">Hrs/Day</th>
                            <th className="py-1.5 pl-2 text-right">Watts</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                          {APPLIANCE_DEFINITIONS.map((def) => {
                            const entry = selectedRecord.applianceInputs?.[def.key];
                            const qty = Number(entry?.count) || 0;
                            const hrs = Number(entry?.hoursPerDay) || 0;
                            const watts =
                              entry?.watts !== '' && entry?.watts !== undefined && Number(entry?.watts) > 0
                                ? Number(entry.watts)
                                : def.defaultWatts;
                            if (qty === 0 && hrs === 0) return null;
                            return (
                              <tr key={def.key}>
                                <td className="py-1.5 pr-3 font-medium text-slate-800 dark:text-slate-200">
                                  {def.name}
                                </td>
                                <td className="py-1.5 px-2 text-right tabular-nums">{qty}</td>
                                <td className="py-1.5 px-2 text-right tabular-nums">{hrs}</td>
                                <td className="py-1.5 pl-2 text-right tabular-nums">{watts} W</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="rounded-lg bg-emerald-900 dark:bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
