import {
  Printer,
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  ArrowRight,
} from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';
import { DataTag } from '../components/DataTag';
import { EmptyState } from '../components/EmptyState';
import { formatINR, formatKwh, formatSignedPercent } from '../utils/formatters.js';

export function BillPrediction() {
  const { prediction, householdInput, navigate } = useEnergy();

  if (!prediction || !householdInput) {
    return (
      <EmptyState
        title="No bill prediction generated yet"
        description="Enter your household profile, recent bill units, and appliance usage first to view your transparent next-month electricity bill estimate."
      />
    );
  }

  const isIncrease = prediction.differenceAmount > 0;
  const isDecrease = prediction.differenceAmount < 0;

  const handleDownloadReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="hidden print:block border-b border-slate-300 pb-4 mb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          PowerGenome — Household Electricity Bill Report
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Understand Your Energy. Predict Your Bills. Save Smarter. · Generated{' '}
          {new Date(prediction.generatedAt).toLocaleDateString('en-IN')}
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <DataTag kind="Predicted" />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {prediction.modelBadge}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {prediction.tariffNote}
            </span>
          </div>
          <h2 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Next Month Electricity Bill Estimate
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Based on {householdInput.month} usage ({formatKwh(prediction.actualUnitsConsumed)}),
            appliance runtime estimates, and sample domestic tariff slabs.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadReport}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-900 dark:bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 dark:hover:bg-emerald-500 whitespace-nowrap shrink-0 cursor-pointer no-print"
        >
          <Printer className="h-4 w-4" />
          <span>Download Report</span>
        </button>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Estimated Next Month Bill
            </span>
            <DataTag kind="Predicted" />
          </div>
          <div className="mt-3 text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {formatINR(prediction.predictedBill)}
          </div>
          <p className="mt-2 text-xs font-medium text-sky-800 dark:text-sky-400">
            {prediction.modelBadge}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Expected Consumption
            </span>
            <DataTag kind="Predicted" />
          </div>
          <div className="mt-3 text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {formatKwh(prediction.expectedKwh)}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Last billed usage: {formatKwh(prediction.actualUnitsConsumed)} (Actual)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Difference vs Previous Month
            </span>
            <DataTag kind="Predicted" />
          </div>

          <div className="mt-3 flex items-center gap-2">
            {isIncrease ? (
              <TrendingUp className="h-7 w-7 text-amber-600 dark:text-amber-400 shrink-0" />
            ) : isDecrease ? (
              <TrendingDown className="h-7 w-7 text-emerald-700 dark:text-emerald-400 shrink-0" />
            ) : (
              <Minus className="h-7 w-7 text-slate-500 dark:text-slate-400 shrink-0" />
            )}
            <span
              className={`text-3xl font-bold tracking-tight tabular-nums ${
                isIncrease
                  ? 'text-amber-700 dark:text-amber-400'
                  : isDecrease
                    ? 'text-emerald-800 dark:text-emerald-400'
                    : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {prediction.differenceAmount > 0 ? '+' : ''}
              {formatINR(prediction.differenceAmount)}
            </span>
          </div>

          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {formatSignedPercent(prediction.differencePercent)} compared to{' '}
            {formatINR(prediction.previousBill)} previous bill
          </p>
        </div>
      </section>

      {prediction.uncertaintyRange ? (
        <section className="rounded-xl border border-sky-200 dark:border-sky-800/80 bg-sky-50/70 dark:bg-sky-950/40 p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Model Prediction Uncertainty Range
            </h3>
            <DataTag kind="Predicted" />
          </div>
          <p className="mt-2 text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatINR(prediction.uncertaintyRange[0])} – {formatINR(prediction.uncertaintyRange[1])}
          </p>
        </section>
      ) : (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-4 sm:p-5 shadow-xs flex items-start gap-3">
          <Info className="h-5 w-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              No prediction interval shown:
            </span>{' '}
            The current calculation uses the transparent baseline tariff formula ({prediction.modelBadge}).
            An uncertainty range will appear automatically once a trained ML model providing confidence
            intervals is connected.
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              How Units Are Estimated
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Transparent baseline calculation before applying tariff slabs
            </p>
          </div>

          <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="py-2.5 flex items-center justify-between gap-2">
              <dt className="text-slate-600 dark:text-slate-400">Last billed units (Actual)</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                {formatKwh(prediction.actualUnitsConsumed)}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <dt className="text-slate-600 dark:text-slate-400">Appliance total (Estimated)</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                {formatKwh(prediction.totalEstimatedApplianceKwh)}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <dt className="text-slate-600 dark:text-slate-400">Temperature adjustment</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                +{formatKwh(prediction.temperatureAdjustmentKwh)}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <dt className="text-slate-600 dark:text-slate-400">Solar offset</dt>
              <dd className="font-medium text-emerald-800 dark:text-emerald-400 tabular-nums">
                -{formatKwh(prediction.solarOffsetKwh)}
              </dd>
            </div>
            <div className="pt-3 flex items-center justify-between gap-2 font-semibold">
              <dt className="text-slate-900 dark:text-slate-100">Net expected units</dt>
              <dd className="text-sky-800 dark:text-sky-400 tabular-nums">
                {formatKwh(prediction.expectedKwh)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111B18] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Slab-Based Tariff Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {prediction.tariffNote} · Configured in{' '}
                <code className="font-mono text-slate-700 dark:text-slate-300">src/config/tariff.js</code>
              </p>
            </div>
            <DataTag kind="Predicted" label="Demo / Baseline estimate" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4">Consumption Slab</th>
                  <th className="py-2.5 px-4 text-right">Units Billed</th>
                  <th className="py-2.5 px-4 text-right">Rate (₹/kWh)</th>
                  <th className="py-2.5 pl-4 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {prediction.billDetails.slabBreakdown.map((slab) => (
                  <tr key={slab.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4 font-medium text-slate-800 dark:text-slate-200">
                      {slab.label}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {slab.unitsInSlab.toFixed(1)} kWh
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-700 dark:text-slate-300">
                      ₹{slab.ratePerKwh.toFixed(2)}
                    </td>
                    <td className="py-2.5 pl-4 text-right tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatINR(slab.amount, 2)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-slate-200 dark:border-slate-800 text-sm">
                <tr>
                  <td colSpan={3} className="py-2 pr-4 text-right text-slate-600 dark:text-slate-400">
                    Fixed meter charge
                  </td>
                  <td className="py-2 pl-4 text-right tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(prediction.billDetails.fixedCharge, 2)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={3} className="py-2 pr-4 text-right text-slate-600 dark:text-slate-400">
                    Sample electricity duty
                  </td>
                  <td className="py-2 pl-4 text-right tabular-nums text-slate-900 dark:text-slate-100">
                    {formatINR(prediction.billDetails.dutyCharge, 2)}
                  </td>
                </tr>
                <tr className="border-t border-slate-200 dark:border-slate-800 font-semibold">
                  <td colSpan={3} className="py-3 pr-4 text-right text-slate-900 dark:text-slate-100">
                    Total Estimated Next Month Bill
                  </td>
                  <td className="py-3 pl-4 text-right tabular-nums text-emerald-900 dark:text-emerald-400 text-base">
                    {formatINR(prediction.predictedBill)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 no-print">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Want to see which appliances drive this usage?
            </span>
            <button
              type="button"
              onClick={() => navigate('appliances')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 cursor-pointer"
            >
              <span>Inspect Appliance Intelligence</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
