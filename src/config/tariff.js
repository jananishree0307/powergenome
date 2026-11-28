/**
 * PowerGenome Residential Electricity Tariff Configuration
 * ---------------------------------------------------------
 * IMPORTANT: SAMPLE RATES ONLY — VERIFY BEFORE REAL USE.
 * These slab-based domestic tariff rates are representative sample figures
 * in Indian Rupees (INR / ₹) for demonstration purposes.
 * Edit the slabs, fixed charges, and duty percentage below to match your
 * local electricity distribution utility (DISCOM) schedule.
 */

export const TARIFF_CONFIG = {
  currencySymbol: '₹',
  rateNote: 'Sample rates, verify before real use',
  fixedMonthlyCharge: 125, // Sample fixed meter & demand charge in ₹ per month
  electricityDutyPercent: 5, // Sample state electricity duty (%)
  solarOffsetPercent: 20, // Sample rooftop solar self-consumption offset (%)
  solarMaxOffsetKwh: 180, // Sample monthly solar offset cap in kWh

  // Progressive domestic slabs (units in kWh per month, rate in ₹ per kWh)
  // Sample rates, verify before real use.
  slabs: [
    { id: 'slab-1', label: '0 – 100 kWh', minUnits: 0, maxUnits: 100, ratePerKwh: 3.5 },
    { id: 'slab-2', label: '101 – 200 kWh', minUnits: 100, maxUnits: 200, ratePerKwh: 5.2 },
    { id: 'slab-3', label: '201 – 400 kWh', minUnits: 200, maxUnits: 400, ratePerKwh: 7.1 },
    { id: 'slab-4', label: '401 – 600 kWh', minUnits: 400, maxUnits: 600, ratePerKwh: 8.6 },
    { id: 'slab-5', label: 'Above 600 kWh', minUnits: 600, maxUnits: Infinity, ratePerKwh: 9.8 },
  ],
};
