import React, { useMemo, useState } from 'react';
import {
  Plus,
  Download,
  Pencil,
  Trash2,
  TrendingUp,
  TrendingDown,
  Minus,
  Calendar,
  Check,
  X,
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
} from 'recharts';
import { useEnergy } from '../context/EnergyContext';
import { MONTHS_LIST } from '../utils/applianceDefaults.js';
import type { UsageRecord } from '../types/energy';
import { DataTag } from '../components/DataTag';
import { formatINR, formatKwh, formatSignedPercent } from '../utils/formatters.js';
import { getChartTheme } from '../utils/chartTheme.js';

function sortChronologically(records: UsageRecord[]): UsageRecord[] {
  return [...records].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return MONTHS_LIST.indexOf(a.month) - MONTHS_LIST.indexOf(b.month);
  });
}

function getSeasonLabel(month: string): 'Summer (Mar–Jun)' | 'Monsoon (Jul–Oct)' | 'Winter (Nov–Feb)' {
  if (['March', 'April', 'May', 'June'].includes(month)) return 'Summer (Mar–Jun)';
  if (['July', 'August', 'September', 'October'].includes(month)) return 'Monsoon (Jul–Oct)';
  return 'Winter (Nov–Feb)';
}

export function UsageHistory() {
  const { usageRecords, addUsageRecord, updateUsageRecord, deleteUsageRecord, theme } = useEnergy();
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

  const sortedRecords = useMemo(() => sortChronologically(usageRecords), [usageRecords]);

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

    addUsageRecord({
      month,
      year: yr,
      unitsKwh: Number(units.toFixed(1)),
      billInr: Math.round(bill),
    });

    setUnitsKwh('');
    setBillInr('');
    setFormError(null);
  };

  const startEdit = (record: UsageRecord) => {
    setEditingId(record.id);
    setEditDraft({
      month: record.month,
      year: String(record.year),
      unitsKwh: String(record.unitsKwh),
      billInr: String(record.billInr),
    });
  };

  const saveEdit = (original: UsageRecord) => {
    if (!editDraft) return;
    const yr = Number(editDraft.year);
    const units = Number(editDraft.unitsKwh);
    const bill = Number(editDraft.billInr);
    if (Number.isNaN(yr) || Number.isNaN(units) || Number.isNaN(bill) || units < 0 || bill < 0) {
      return;
    }
    updateUsageRecord({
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
    if (sortedRecords.length === 0) return;
    const header = 'Month,Year,Units (kWh),Bill (INR)';
    const rows = sortedRecords.map(
      (r) => `${r.month},${r.year},${r.unitsKwh},${r.billInr}`
    );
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

  const chartData = sortedRecords.map((r) => ({
    label: `${r.month.slice(0, 3)} ${String(r.year).slice(-2)}`,
    fullLabel: `${r.month} ${r.year}`,
    unitsKwh: r.unitsKwh,
    billInr: r.billInr,
  }));

  const latestRecord = sortedRecords.length >= 1 ? sortedRecords[sortedRecords.length - 1] : null;
  const previousRecord = sortedRecords.length >= 2 ? sortedRecords[sortedRecords.length - 2] : null;
  const unitsDelta =
    latestRecord && previousRecord
      ? Number((latestRecord.unitsKwh - previousRecord.unitsKwh).toFixed(1))
      : 0;
  const billDelta =
    latestRecord && previousRecord ? latestRecord.billInr - previousRecord.billInr : 0;
  const billDeltaPct =
    latestRecord && previousRecord && previousRecord.billInr > 0
      ? Number(((billDelta / previousRecord.billInr) * 100).toFixed(1))
      : 0;

  const seasonalSummary = useMemo(() => {
    if (sortedRecords.length < 6) return null;
    const buckets: Record<string, { count: number; totalUnits: number; totalBill: number }> = {
      'Summer (Mar–Jun)': { count: 0, totalUnits: 0, totalBill: 0 },
      'Monsoon (Jul–Oct)': { count: 0, totalUnits: 0, totalBill: 0 },
      'Winter (Nov–Feb)': { count: 0, totalUnits: 0, totalBill: 0 },
    };

    for (const r of sortedRecords) {
      const season = getSeasonLabel(r.month);
      buckets[season].count += 1;
      buckets[season].totalUnits += r.unitsKwh;
      buckets[season].totalBill += r.billInr;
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
  }, [sortedRecords]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <DataTag kind="Actual" label="User-Entered Records" />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Stored locally in your browser · {sortedRecords.length} month
              {sortedRecords.length === 1 ? '' : 's'} logged
            </span>
          </div>
          <h2 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Electricity Usage History
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Log your past monthly electricity bills to track trends and unlock seasonal insights after 6+ months.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={sortedRecords.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Add Monthly Record
        </h3>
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

      {sortedRecords.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-10 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-900/10 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-400">
            <Calendar className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
            No monthly usage records yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            PowerGenome never preloads sample history. Add your actual past electricity bills above
            or submit the Household Information form to begin building your consumption timeline.
          </p>
        </div>
      ) : (
        <>
          {previousRecord && latestRecord ? (
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Previous Logged ({previousRecord.month} {previousRecord.year})
                  </span>
                  <DataTag kind="Actual" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatINR(previousRecord.billInr)}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatKwh(previousRecord.unitsKwh)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Latest Logged ({latestRecord.month} {latestRecord.year})
                  </span>
                  <DataTag kind="Actual" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatINR(latestRecord.billInr)}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatKwh(latestRecord.unitsKwh)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Month-over-Month Change
                </span>
                <div className="mt-2 flex items-center gap-2">
                  {billDelta > 0 ? (
                    <TrendingUp className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  ) : billDelta < 0 ? (
                    <TrendingDown className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <Minus className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                  )}
                  <span
                    className={`text-2xl font-bold tabular-nums ${
                      billDelta > 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : billDelta < 0
                          ? 'text-emerald-800 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {billDelta > 0 ? '+' : ''}
                    {formatINR(billDelta)} ({formatSignedPercent(billDeltaPct)})
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Units change: {unitsDelta > 0 ? '+' : ''}
                  {formatKwh(unitsDelta)}
                </p>
              </div>
            </section>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400 shadow-xs">
              Log at least <strong>2 months</strong> to see a previous vs. current month comparison.
            </div>
          )}

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Consumption Trend (kWh)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Monthly billed electricity units over time
                  </p>
                </div>
                <DataTag kind="Actual" />
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: chartTheme.axisText }} />
                    <YAxis tick={{ fontSize: 12, fill: chartTheme.axisText }} unit=" kWh" width={68} />
                    <Tooltip
                      formatter={(val: unknown) => [`${val} kWh`, 'Units Consumed']}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ''}
                      contentStyle={chartTheme.tooltipStyle}
                      itemStyle={chartTheme.tooltipItemStyle}
                      labelStyle={chartTheme.tooltipLabelStyle}
                    />
                    <Line
                      type="monotone"
                      dataKey="unitsKwh"
                      stroke={chartTheme.actualGreen}
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: chartTheme.actualGreen }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Monthly Electricity Bills (₹)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Actual monthly amounts paid in Rupees
                  </p>
                </div>
                <DataTag kind="Actual" />
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: chartTheme.axisText }} />
                    <YAxis
                      tick={{ fontSize: 12, fill: chartTheme.axisText }}
                      tickFormatter={(v) => `₹${v}`}
                      width={64}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [formatINR(Number(val)), 'Bill Paid']}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ''}
                      contentStyle={chartTheme.tooltipStyle}
                      itemStyle={chartTheme.tooltipItemStyle}
                      labelStyle={chartTheme.tooltipLabelStyle}
                    />
                    <Bar dataKey="billInr" fill={chartTheme.predictedBlue} radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {seasonalSummary ? (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Seasonal Consumption Pattern
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Calculated from your {sortedRecords.length} logged months
                  </p>
                </div>
                <DataTag kind="Actual" label="6+ Months Data" />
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
                      Avg bill: {formatINR(item.avgBill)} · {item.monthsLogged} month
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
              Add at least <strong>6 monthly records</strong> ({6 - sortedRecords.length} more needed) to
              view your Summer, Monsoon, and Winter averages.
            </div>
          )}

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Recorded Monthly Entries
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4">Month</th>
                    <th className="py-2.5 px-3 text-right">Year</th>
                    <th className="py-2.5 px-3 text-right">Units (kWh)</th>
                    <th className="py-2.5 px-3 text-right">Bill (₹)</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {sortedRecords.map((rec) => {
                    const isEditing = editingId === rec.id && editDraft;
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                          {isEditing ? (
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
                          ) : (
                            rec.month
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                          {isEditing ? (
                            <input
                              type="number"
                              value={editDraft.year}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, year: e.target.value })
                              }
                              className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-2 py-1 text-right text-xs tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          ) : (
                            rec.year
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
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
                          ) : (
                            formatKwh(rec.unitsKwh)
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-medium text-slate-900 dark:text-slate-100">
                          {isEditing ? (
                            <input
                              type="number"
                              value={editDraft.billInr}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, billInr: e.target.value })
                              }
                              className="w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-2 py-1 text-right text-xs tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          ) : (
                            formatINR(rec.billInr)
                          )}
                        </td>
                        <td className="py-2.5 pl-3 text-right">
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
                                onClick={() => startEdit(rec)}
                                aria-label={`Edit ${rec.month} ${rec.year}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteUsageRecord(rec.id)}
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
    </div>
  );
}
