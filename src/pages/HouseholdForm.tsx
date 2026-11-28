import React, { useState } from 'react';
import { Loader2, RotateCcw, Calculator, AlertCircle, Sun } from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';
import {
  APPLIANCE_DEFINITIONS,
  MONTHS_LIST,
  createInitialAppliancesState,
} from '../utils/applianceDefaults.js';
import type { HouseholdInput } from '../types/energy';
import { DataTag } from '../components/DataTag';

function getBlankFormState(): HouseholdInput {
  const currentMonthName = MONTHS_LIST[new Date().getMonth()] || 'January';
  return {
    month: currentMonthName,
    familySize: '',
    houseArea: '',
    temperature: '',
    hasSolarPanel: false,
    unitsConsumed: '',
    previousBill: '',
    appliances: createInitialAppliancesState(),
  };
}

export function HouseholdForm() {
  const { householdInput, prediction, calculateAndSave, resetSession, isCalculating, navigate } =
    useEnergy();

  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const [formState, setFormState] = useState<HouseholdInput>(() => {
    if (householdInput) {
      return {
        ...householdInput,
        appliances: {
          ...createInitialAppliancesState(),
          ...(householdInput.appliances || {}),
        },
      };
    }
    return getBlankFormState();
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formBannerError, setFormBannerError] = useState<string | null>(null);

  const handleFieldChange = (field: keyof HouseholdInput, value: string | boolean) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    setFormBannerError(null);
  };

  const handleApplianceChange = (
    applianceKey: string,
    subField: 'count' | 'hoursPerDay' | 'watts',
    value: string
  ) => {
    setFormState((prev) => ({
      ...prev,
      appliances: {
        ...prev.appliances,
        [applianceKey]: {
          ...(prev.appliances[applianceKey] || { count: '', hoursPerDay: '', watts: '' }),
          [subField]: value,
        },
      },
    }));

    const errKey = `appliance_${applianceKey}_${subField}`;
    if (errors[errKey]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[errKey];
        return next;
      });
    }
    setFormBannerError(null);
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!formState.month) {
      nextErrors.month = 'Please select a billing month.';
    }

    const familySize = Number(formState.familySize);
    if (formState.familySize === '' || Number.isNaN(familySize) || familySize < 1 || familySize > 25) {
      nextErrors.familySize = 'Enter a family size between 1 and 25.';
    }

    const houseArea = Number(formState.houseArea);
    if (formState.houseArea === '' || Number.isNaN(houseArea) || houseArea < 100 || houseArea > 25000) {
      nextErrors.houseArea = 'Enter house area between 100 and 25,000 sq. ft.';
    }

    const temperature = Number(formState.temperature);
    if (formState.temperature === '' || Number.isNaN(temperature) || temperature < -5 || temperature > 55) {
      nextErrors.temperature = 'Enter average temperature between -5°C and 55°C.';
    }

    const unitsConsumed = Number(formState.unitsConsumed);
    if (formState.unitsConsumed === '' || Number.isNaN(unitsConsumed) || unitsConsumed <= 0 || unitsConsumed > 20000) {
      nextErrors.unitsConsumed = 'Enter units consumed greater than 0 kWh.';
    }

    const previousBill = Number(formState.previousBill);
    if (formState.previousBill === '' || Number.isNaN(previousBill) || previousBill < 0 || previousBill > 250000) {
      nextErrors.previousBill = 'Enter your previous month bill (₹0 or more).';
    }

    for (const def of APPLIANCE_DEFINITIONS) {
      const item = formState.appliances[def.key] || { count: '', hoursPerDay: '', watts: '' };
      const count = item.count === '' ? 0 : Number(item.count);
      const hours = item.hoursPerDay === '' ? 0 : Number(item.hoursPerDay);
      const watts = item.watts === '' ? null : Number(item.watts);

      if (Number.isNaN(count) || count < 0 || !Number.isInteger(count) || count > 100) {
        nextErrors[`appliance_${def.key}_count`] = 'Use a whole number (0–100).';
      }
      if (Number.isNaN(hours) || hours < 0 || hours > 24) {
        nextErrors[`appliance_${def.key}_hoursPerDay`] = 'Hours/day must be between 0 and 24.';
      }
      if (count > 0 && hours === 0) {
        nextErrors[`appliance_${def.key}_hoursPerDay`] = 'Enter daily hours (or set count to 0).';
      }
      if (watts !== null && (Number.isNaN(watts) || watts <= 0 || watts > 15000)) {
        nextErrors[`appliance_${def.key}_watts`] = 'Watts must be between 1 and 15,000.';
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormBannerError('Please fix the highlighted fields before calculating your next bill.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    await calculateAndSave(formState);
    navigate('prediction');
  };

  const handleRequestReset = () => {
    setShowResetConfirm(true);
  };

  const handleConfirmReset = () => {
    setShowResetConfirm(false);
    resetSession();
    setFormState(getBlankFormState());
    setErrors({});
    setFormBannerError(null);
  };

  const inputBaseClass =
    'mt-1.5 w-full rounded-lg border bg-white dark:bg-[#0B1210] px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Household &amp; Energy Profile
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Enter your latest meter reading, bill amount, and daily appliance usage. Blank wattage
              fields automatically use sensible Indian household defaults.
            </p>
          </div>
          <DataTag kind="Actual" label="User-Entered Inputs" />
        </div>
      </div>

      {formBannerError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-800 dark:text-red-300"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
          <div>
            <p className="font-semibold">Unable to calculate yet</p>
            <p className="text-xs mt-0.5">{formBannerError}</p>
          </div>
        </div>
      )}

      {/* Section 1 */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          1. Household &amp; Last Bill Details
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          All fields below are required so the baseline estimator can compare your next bill against last month.
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label htmlFor="month" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Billing Month
            </label>
            <select
              id="month"
              value={formState.month}
              onChange={(e) => handleFieldChange('month', e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1210] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-900/15 dark:focus:ring-emerald-500/20"
            >
              {MONTHS_LIST.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Month of your latest completed electricity bill
            </p>
            {errors.month && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.month}</p>}
          </div>

          <div>
            <label htmlFor="familySize" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Family Size (people)
            </label>
            <input
              id="familySize"
              type="number"
              min={1}
              max={25}
              placeholder="e.g. 4"
              value={formState.familySize}
              onChange={(e) => handleFieldChange('familySize', e.target.value)}
              className={`${inputBaseClass} ${
                errors.familySize
                  ? 'border-red-400 dark:border-red-500 focus:ring-red-200 dark:focus:ring-red-500/20'
                  : 'border-slate-300 dark:border-slate-700 focus:border-emerald-700 focus:ring-emerald-900/15 dark:focus:ring-emerald-500/20'
              }`}
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Total members living in the home</p>
            {errors.familySize && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.familySize}</p>}
          </div>

          <div>
            <label htmlFor="houseArea" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              House Area (sq. ft.)
            </label>
            <input
              id="houseArea"
              type="number"
              min={100}
              max={25000}
              placeholder="e.g. 1200"
              value={formState.houseArea}
              onChange={(e) => handleFieldChange('houseArea', e.target.value)}
              className={`${inputBaseClass} ${
                errors.houseArea
                  ? 'border-red-400 dark:border-red-500 focus:ring-red-200 dark:focus:ring-red-500/20'
                  : 'border-slate-300 dark:border-slate-700 focus:border-emerald-700 focus:ring-emerald-900/15 dark:focus:ring-emerald-500/20'
              }`}
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Approximate built-up floor area</p>
            {errors.houseArea && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.houseArea}</p>}
          </div>

          <div>
            <label htmlFor="temperature" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Average Temperature (°C)
            </label>
            <input
              id="temperature"
              type="number"
              min={-5}
              max={55}
              step="0.5"
              placeholder="e.g. 32"
              value={formState.temperature}
              onChange={(e) => handleFieldChange('temperature', e.target.value)}
              className={`${inputBaseClass} ${
                errors.temperature
                  ? 'border-red-400 dark:border-red-500 focus:ring-red-200 dark:focus:ring-red-500/20'
                  : 'border-slate-300 dark:border-slate-700 focus:border-emerald-700 focus:ring-emerald-900/15 dark:focus:ring-emerald-500/20'
              }`}
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Expected daytime/monthly average temperature
            </p>
            {errors.temperature && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.temperature}</p>}
          </div>

          <div>
            <label htmlFor="unitsConsumed" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Electricity Units Consumed (kWh)
            </label>
            <input
              id="unitsConsumed"
              type="number"
              min={1}
              step="0.1"
              placeholder="e.g. 340"
              value={formState.unitsConsumed}
              onChange={(e) => handleFieldChange('unitsConsumed', e.target.value)}
              className={`${inputBaseClass} ${
                errors.unitsConsumed
                  ? 'border-red-400 dark:border-red-500 focus:ring-red-200 dark:focus:ring-red-500/20'
                  : 'border-slate-300 dark:border-slate-700 focus:border-emerald-700 focus:ring-emerald-900/15 dark:focus:ring-emerald-500/20'
              }`}
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Found as &quot;Units Billed&quot; on your electricity bill
            </p>
            {errors.unitsConsumed && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.unitsConsumed}</p>
            )}
          </div>

          <div>
            <label htmlFor="previousBill" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Previous Month&apos;s Bill (₹)
            </label>
            <input
              id="previousBill"
              type="number"
              min={0}
              step="1"
              placeholder="e.g. 2450"
              value={formState.previousBill}
              onChange={(e) => handleFieldChange('previousBill', e.target.value)}
              className={`${inputBaseClass} ${
                errors.previousBill
                  ? 'border-red-400 dark:border-red-500 focus:ring-red-200 dark:focus:ring-red-500/20'
                  : 'border-slate-300 dark:border-slate-700 focus:border-emerald-700 focus:ring-emerald-900/15 dark:focus:ring-emerald-500/20'
              }`}
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Total amount in Rupees from your last bill
            </p>
            {errors.previousBill && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.previousBill}</p>
            )}
          </div>
        </div>

        {/* Solar Panel Toggle */}
        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-900/10 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-400 shrink-0">
              <Sun className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Solar Panel Available?
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select Yes if your home has rooftop solar reducing grid-billed units
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#0B1210] p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleFieldChange('hasSolarPanel', true)}
              className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                formState.hasSolarPanel
                  ? 'bg-emerald-900 dark:bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => handleFieldChange('hasSolarPanel', false)}
              className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                !formState.hasSolarPanel
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              No
            </button>
          </div>
        </div>
      </section>

      {/* Section 2: Appliances */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              2. Household Appliances
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Enter quantity and daily usage hours for appliances you use. Leave count as 0 or blank if you don&apos;t have one.
            </p>
          </div>
          <DataTag kind="Estimated" label="Estimated Appliance Load" />
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {APPLIANCE_DEFINITIONS.map((def) => {
            const item = formState.appliances[def.key] || {
              count: '',
              hoursPerDay: '',
              watts: '',
            };
            const countNum = Math.max(0, Number(item.count) || 0);
            const hoursNum = Math.min(24, Math.max(0, Number(item.hoursPerDay) || 0));
            const wattsNum = Number(item.watts) > 0 ? Number(item.watts) : def.defaultWatts;
            const liveEstimatedKwh = ((countNum * wattsNum * hoursNum * 30) / 1000).toFixed(1);

            const countErr = errors[`appliance_${def.key}_count`];
            const hoursErr = errors[`appliance_${def.key}_hoursPerDay`];
            const wattsErr = errors[`appliance_${def.key}_watts`];

            return (
              <div
                key={def.key}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#F6FAF8] dark:bg-[#0D1512] p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {def.name}
                    </h4>
                    {countNum > 0 && hoursNum > 0 && (
                      <span className="text-[11px] font-medium text-sky-800 dark:text-sky-400 tabular-nums">
                        Est. {liveEstimatedKwh} kWh/mo
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {def.helperText}
                  </p>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor={`${def.key}-count`}
                      className="block text-[11px] font-medium text-slate-700 dark:text-slate-300"
                    >
                      Count
                    </label>
                    <input
                      id={`${def.key}-count`}
                      type="number"
                      min={0}
                      max={100}
                      placeholder="0"
                      value={item.count}
                      onChange={(e) =>
                        handleApplianceChange(def.key, 'count', e.target.value)
                      }
                      className={`mt-1 w-full rounded-md border bg-white dark:bg-[#0B1210] px-2.5 py-1.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${
                        countErr
                          ? 'border-red-400 dark:border-red-500 focus:ring-red-200 dark:focus:ring-red-500/20'
                          : 'border-slate-300 dark:border-slate-700 focus:border-emerald-700 focus:ring-emerald-900/15 dark:focus:ring-emerald-500/20'
                      }`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`${def.key}-hours`}
                      className="block text-[11px] font-medium text-slate-700 dark:text-slate-300"
                    >
                      Hours / day
                    </label>
                    <input
                      id={`${def.key}-hours`}
                      type="number"
                      min={0}
                      max={24}
                      step="0.5"
                      placeholder="0"
                      value={item.hoursPerDay}
                      onChange={(e) =>
                        handleApplianceChange(def.key, 'hoursPerDay', e.target.value)
                      }
                      className={`mt-1 w-full rounded-md border bg-white dark:bg-[#0B1210] px-2.5 py-1.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${
                        hoursErr
                          ? 'border-red-400 dark:border-red-500 focus:ring-red-200 dark:focus:ring-red-500/20'
                          : 'border-slate-300 dark:border-slate-700 focus:border-emerald-700 focus:ring-emerald-900/15 dark:focus:ring-emerald-500/20'
                      }`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`${def.key}-watts`}
                      className="block text-[11px] font-medium text-slate-700 dark:text-slate-300"
                    >
                      Watts (opt.)
                    </label>
                    <input
                      id={`${def.key}-watts`}
                      type="number"
                      min={1}
                      max={15000}
                      placeholder={`${def.defaultWatts}`}
                      value={item.watts}
                      onChange={(e) =>
                        handleApplianceChange(def.key, 'watts', e.target.value)
                      }
                      className={`mt-1 w-full rounded-md border bg-white dark:bg-[#0B1210] px-2.5 py-1.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${
                        wattsErr
                          ? 'border-red-400 dark:border-red-500 focus:ring-red-200 dark:focus:ring-red-500/20'
                          : 'border-slate-300 dark:border-slate-700 focus:border-emerald-700 focus:ring-emerald-900/15 dark:focus:ring-emerald-500/20'
                      }`}
                    />
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Default rating: {def.defaultWatts} W</span>
                  {(countErr || hoursErr || wattsErr) && (
                    <span className="text-red-600 dark:text-red-400 font-medium">
                      {countErr || hoursErr || wattsErr}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Action Footer */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-4 sm:p-5 shadow-xs">
        <button
          type="button"
          onClick={handleRequestReset}
          disabled={isCalculating}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Reset Form</span>
        </button>

        <button
          type="submit"
          disabled={isCalculating}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-900 dark:bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 dark:hover:bg-emerald-500 disabled:opacity-70 whitespace-nowrap cursor-pointer"
        >
          {isCalculating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Calculating Baseline Estimate...</span>
            </>
          ) : (
            <>
              <Calculator className="h-4 w-4" />
              <span>Calculate My Next Bill</span>
            </>
          )}
        </button>
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-6 shadow-xl">
            <h3
              id="reset-dialog-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Confirm Session Reset
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Reset will clear the current data. It will be saved to history first.
            </p>
            {!prediction && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                No completed prediction exists yet, so only the current blank/partial form fields will be cleared.
              </p>
            )}
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
