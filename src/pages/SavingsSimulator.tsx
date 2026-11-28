import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, BookmarkPlus, Trash2, SlidersHorizontal } from 'lucide-react';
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
import { simulateApplianceChanges } from '../services/predictionService.js';
import { APPLIANCE_DEFINITIONS } from '../utils/applianceDefaults.js';
import type { SimulatorScenario } from '../types/energy';
import { DataTag } from '../components/DataTag';
import { EmptyState } from '../components/EmptyState';
import { formatINR, formatKwh } from '../utils/formatters.js';
import { getChartTheme } from '../utils/chartTheme.js';

export function SavingsSimulator() {
  const {
    householdInput,
    prediction,
    calculationNonce,
    savedScenarios,
    saveSimulatorScenario,
    deleteSimulatorScenario,
    theme,
  } = useEnergy();

  const chartTheme = getChartTheme(theme === 'dark');
  const [hoursMap, setHoursMap] = useState<Record<string, number>>({});
  const [scenarioName, setScenarioName] = useState('');

  useEffect(() => {
    if (!householdInput) return;
    const initial: Record<string, number> = {};
    for (const def of APPLIANCE_DEFINITIONS) {
      const entry = householdInput.appliances?.[def.key];
      initial[def.key] = Math.min(24, Math.max(0, Number(entry?.hoursPerDay) || 0));
    }
    setHoursMap(initial);
  }, [householdInput, calculationNonce]);

  const simulation = useMemo(() => {
    if (!householdInput || !prediction) return null;
    return simulateApplianceChanges(householdInput, prediction, hoursMap);
  }, [householdInput, prediction, hoursMap]);

  if (!householdInput || !prediction || !simulation) {
    return (
      <EmptyState
        title="Enter household data to launch the simulator"
        description="The Energy Savings Simulator starts from your real entered appliance hours so you can safely test daily schedule reductions and compare scenarios."
      />
    );
  }

  const activeAppliances = prediction.appliances.filter((a) => a.count > 0);

  const handleSliderChange = (key: string, nextVal: number) => {
    setHoursMap((prev) => ({ ...prev, [key]: nextVal }));
  };

  const handleReset = () => {
    const resetMap: Record<string, number> = {};
    for (const def of APPLIANCE_DEFINITIONS) {
      const entry = householdInput.appliances?.[def.key];
      resetMap[def.key] = Math.min(24, Math.max(0, Number(entry?.hoursPerDay) || 0));
    }
    setHoursMap(resetMap);
  };

  const handleSaveScenario = () => {
    const trimmed = scenarioName.trim();
    const fallbackName = `Scenario ${savedScenarios.length + 1}`;
    const scenario: SimulatorScenario = {
      id: `sim-${Date.now()}`,
      name: trimmed || fallbackName,
      createdAt: new Date().toISOString(),
      simulatedExpectedKwh: simulation.simulatedExpectedKwh,
      simulatedBill: simulation.simulatedBill,
      kwhReduction: simulation.kwhReduction,
      monthlySavingsInr: simulation.monthlySavingsInr,
      hoursByAppliance: { ...hoursMap },
    };
    saveSimulatorScenario(scenario);
    setScenarioName('');
  };

  const comparisonChartData = [
    {
      name: 'Current Usage',
      bill: prediction.predictedBill,
      kwh: prediction.expectedKwh,
      isBaseline: true,
    },
    ...savedScenarios.map((s) => ({
      name: s.name,
      bill: s.simulatedBill,
      kwh: s.simulatedExpectedKwh,
      isBaseline: false,
    })),
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <DataTag kind="Simulated" label="Simulation" />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Interactive what-if testing · All figures below are Simulation results, not predictions
            </span>
          </div>
          <h2 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Energy Savings Simulator
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Slide daily usage hours up or down to see how schedule changes affect your estimated kWh and ₹ bill.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Reset to current usage</span>
        </button>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Simulated Consumption Change
            </span>
            <DataTag kind="Simulated" label="Simulation" />
          </div>
          <div
            className={`mt-3 text-3xl font-bold tabular-nums ${
              simulation.kwhReduction > 0
                ? 'text-emerald-900 dark:text-emerald-400'
                : simulation.kwhReduction < 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {simulation.kwhReduction > 0 ? '-' : simulation.kwhReduction < 0 ? '+' : ''}
            {formatKwh(Math.abs(simulation.kwhReduction))}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Simulated load: {formatKwh(simulation.simulatedExpectedKwh)} (Baseline:{' '}
            {formatKwh(prediction.expectedKwh)})
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Simulated Monthly Savings
            </span>
            <DataTag kind="Simulated" label="Simulation" />
          </div>
          <div
            className={`mt-3 text-3xl font-bold tabular-nums ${
              simulation.monthlySavingsInr > 0
                ? 'text-emerald-900 dark:text-emerald-400'
                : simulation.monthlySavingsInr < 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {simulation.monthlySavingsInr < 0 ? '-' : ''}
            {formatINR(Math.abs(simulation.monthlySavingsInr))}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {simulation.monthlySavingsInr >= 0
              ? 'Estimated monthly bill reduction in this simulation'
              : 'Estimated monthly bill increase in this simulation'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Updated Simulated Bill
            </span>
            <DataTag kind="Simulated" label="Simulation" />
          </div>
          <div className="mt-3 text-3xl font-bold text-sky-800 dark:text-sky-400 tabular-nums">
            {formatINR(simulation.simulatedBill)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Current baseline estimate: {formatINR(prediction.predictedBill)}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-emerald-900 dark:text-emerald-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Appliance Daily Hours Controls
              </h3>
            </div>
            <DataTag kind="Simulated" label="Simulation" />
          </div>

          {activeAppliances.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No active appliances with count &gt; 0 were entered. Update Household Info to add appliances to simulate.
            </p>
          ) : (
            <div className="space-y-4">
              {activeAppliances.map((app) => {
                const simHours =
                  hoursMap[app.key] !== undefined ? hoursMap[app.key] : app.hoursPerDay;
                const simAppliance = simulation.appliances.find((a) => a.key === app.key);
                const simKwh = simAppliance ? simAppliance.estimatedMonthlyKwh : app.estimatedMonthlyKwh;
                const diffHours = Number((simHours - app.hoursPerDay).toFixed(1));

                return (
                  <div
                    key={app.key}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div>
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {app.name}
                        </span>
                        <span className="ml-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          ({app.count} unit{app.count > 1 ? 's' : ''} · {app.wattsUsed} W)
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs tabular-nums">
                        <span className="text-slate-500 dark:text-slate-400">
                          Current: {app.hoursPerDay}h →{' '}
                          <strong className="text-slate-900 dark:text-slate-100">
                            {simHours}h/day
                          </strong>
                        </span>
                        {diffHours !== 0 && (
                          <span
                            className={`font-semibold ${
                              diffHours < 0
                                ? 'text-emerald-800 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            ({diffHours > 0 ? `+${diffHours}` : diffHours}h)
                          </span>
                        )}
                      </div>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={0.5}
                      value={simHours}
                      aria-label={`${app.name} daily hours`}
                      onChange={(e) => handleSliderChange(app.key, Number(e.target.value))}
                      className="pg-slider w-full cursor-pointer"
                    />

                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>0 hrs</span>
                      <span>
                        Simulated monthly load:{' '}
                        <strong className="text-slate-700 dark:text-slate-200">{simKwh} kWh</strong>{' '}
                        (was {app.estimatedMonthlyKwh} kWh)
                      </span>
                      <span>24 hrs</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Save Scenario
              </h3>
              <DataTag kind="Simulated" label="Max 3 Saved" />
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Save up to 3 simulation snapshots to compare side by side below.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="scenario-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Scenario Name
                </label>
                <input
                  id="scenario-name"
                  type="text"
                  maxLength={32}
                  placeholder="e.g. AC -2 hrs / Night"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-900/15 dark:focus:ring-emerald-500/20"
                />
              </div>

              <button
                type="button"
                onClick={handleSaveScenario}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-900 dark:bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 cursor-pointer"
              >
                <BookmarkPlus className="h-4 w-4" />
                <span>
                  {savedScenarios.length >= 3
                    ? 'Replace Oldest & Save'
                    : 'Save Scenario to Compare'}
                </span>
              </button>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            <p className="font-medium text-slate-700 dark:text-slate-200">
              Current Simulation Snapshot
            </p>
            <p className="mt-1 tabular-nums">
              Bill: {formatINR(simulation.simulatedBill)} · Units:{' '}
              {formatKwh(simulation.simulatedExpectedKwh)} · Savings:{' '}
              {formatINR(simulation.monthlySavingsInr)}/mo
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Saved Scenarios Side-by-Side Comparison
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compare your current baseline against saved simulation scenarios
            </p>
          </div>
          <DataTag kind="Simulated" label="Simulation Comparison" />
        </div>

        {savedScenarios.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 dark:border-slate-700 bg-[#F6FAF8] dark:bg-[#0D1512] p-6 text-center text-sm text-slate-600 dark:text-slate-400">
            Adjust the sliders above and click <strong>Save Scenario to Compare</strong> to compare up to 3 scenarios side by side.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3">Scenario</th>
                    <th className="py-2.5 px-3 text-right">Est. Units</th>
                    <th className="py-2.5 px-3 text-right">Est. Bill</th>
                    <th className="py-2.5 px-3 text-right">Monthly Savings</th>
                    <th className="py-2.5 pl-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  <tr className="bg-slate-50/70 dark:bg-slate-800/40">
                    <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-slate-100">
                      Current Usage (Baseline)
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {formatKwh(prediction.expectedKwh)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatINR(prediction.predictedBill)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-500 dark:text-slate-400">
                      ₹0
                    </td>
                    <td className="py-2.5 pl-2 text-right text-xs text-slate-400">—</td>
                  </tr>

                  {savedScenarios.map((scen) => (
                    <tr key={scen.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                        {scen.name}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {formatKwh(scen.simulatedExpectedKwh)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-medium text-sky-800 dark:text-sky-400">
                        {formatINR(scen.simulatedBill)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-emerald-800 dark:text-emerald-400">
                        {scen.monthlySavingsInr >= 0 ? '+' : ''}
                        {formatINR(scen.monthlySavingsInr)}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => deleteSimulatorScenario(scen.id)}
                          aria-label={`Delete ${scen.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/60 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonChartData} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridStroke} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: chartTheme.axisText }} />
                  <YAxis
                    tick={{ fontSize: 12, fill: chartTheme.axisText }}
                    tickFormatter={(v) => `₹${v}`}
                    width={64}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [formatINR(Number(value)), 'Simulated Bill']}
                    contentStyle={chartTheme.tooltipStyle}
                    itemStyle={chartTheme.tooltipItemStyle}
                    labelStyle={chartTheme.tooltipLabelStyle}
                  />
                  <Bar dataKey="bill" radius={[6, 6, 0, 0]} maxBarSize={52}>
                    {comparisonChartData.map((entry, idx) => (
                      <Cell
                        key={`sim-bar-${idx}`}
                        fill={entry.isBaseline ? chartTheme.baselineSlate : chartTheme.actualGreen}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
