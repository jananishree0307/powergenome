/**
 * PowerGenome Energy Efficiency Score Calculator
 * ----------------------------------------------
 * Project-defined indicator (0–100), NOT an official efficiency certification.
 * Computes score transparently from household inputs and active appliances:
 *   - Units per person (kWh / familySize)
 *   - Units per sq. ft. (kWh / houseArea)
 *   - AC and Water Heater daily hours
 *   - Number of high-load appliances
 *   - Rooftop solar availability
 */

export const EFFICIENCY_DISCLAIMER =
  'Project-defined indicator, not an official efficiency certification.';

export function calculateEfficiencyScore({
  unitsKwh,
  familySize,
  houseArea,
  hasSolarPanel,
  appliances = [],
}) {
  const safeUnits = Math.max(0, Number(unitsKwh) || 0);
  const safeFamily = Math.max(1, Number(familySize) || 1);
  const safeArea = Math.max(100, Number(houseArea) || 1000);

  const baseScore = 72;
  const factors = [];

  // 1. Units per person
  const unitsPerPerson = safeUnits / safeFamily;
  let personDelta = 0;
  let personStatus = 'neutral';
  let personTip = 'Keep per-person usage steady by turning off idle room loads.';

  if (unitsPerPerson <= 55) {
    personDelta = 10;
    personStatus = 'positive';
    personTip = 'Your per-person electricity usage is well below typical urban averages.';
  } else if (unitsPerPerson <= 95) {
    personDelta = 2;
    personStatus = 'positive';
    personTip = 'Moderate per-person consumption; small daily habit changes can raise this further.';
  } else if (unitsPerPerson <= 140) {
    personDelta = -8;
    personStatus = 'negative';
    personTip = 'Per-person electricity use is elevated. Focus on shared cooling and heating schedules.';
  } else {
    personDelta = -16;
    personStatus = 'negative';
    personTip = 'High electricity draw per family member. Review continuous heavy appliances first.';
  }

  factors.push({
    id: 'units_per_person',
    label: 'Units per Person',
    metric: `${unitsPerPerson.toFixed(1)} kWh / person`,
    delta: personDelta,
    status: personStatus,
    tip: personTip,
  });

  // 2. Units per sq. ft.
  const unitsPer100SqFt = safeUnits / (safeArea / 100);
  let areaDelta = 0;
  let areaStatus = 'neutral';
  let areaTip = 'Energy density per sq. ft. is within a balanced range.';

  if (unitsPer100SqFt <= 20) {
    areaDelta = 6;
    areaStatus = 'positive';
    areaTip = 'Low energy intensity relative to your home floor area.';
  } else if (unitsPer100SqFt <= 32) {
    areaDelta = 0;
    areaStatus = 'neutral';
    areaTip = 'Balanced consumption for your house size; LED lighting and fan optimization help.';
  } else {
    areaDelta = -10;
    areaStatus = 'negative';
    areaTip = 'High consumption relative to house area. Check cooling leakage or older appliances.';
  }

  factors.push({
    id: 'units_per_sqft',
    label: 'Units per Sq. Ft.',
    metric: `${(safeUnits / safeArea).toFixed(2)} kWh / sq. ft.`,
    delta: areaDelta,
    status: areaStatus,
    tip: areaTip,
  });

  // 3. AC and Water Heater Hours
  const ac = appliances.find((a) => a.key === 'airConditioner');
  const heater = appliances.find((a) => a.key === 'waterHeater');
  const acHours = ac && ac.count > 0 ? Number(ac.hoursPerDay) || 0 : 0;
  const heaterHours = heater && heater.count > 0 ? Number(heater.hoursPerDay) || 0 : 0;

  let thermalDelta = 0;
  let thermalStatus = 'neutral';
  let thermalTip = 'AC and water heater runtimes are moderate.';

  if (acHours === 0 && heaterHours === 0) {
    thermalDelta = 6;
    thermalStatus = 'positive';
    thermalTip = 'No heavy thermal loads (AC / Water Heater) recorded.';
  } else if (acHours > 8 || heaterHours > 2.5) {
    thermalDelta = -12;
    thermalStatus = 'negative';
    thermalTip =
      acHours > 8
        ? 'AC runs over 8 hrs/day. Raising thermostat to 24–26°C or trimming 1–2 hours saves substantially.'
        : 'Water heater runs over 2.5 hrs/day. Using a timer or switching off right after heating cuts waste.';
  } else if (acHours > 5 || heaterHours > 1.5) {
    thermalDelta = -5;
    thermalStatus = 'negative';
    thermalTip = 'Moderate-high AC or water heater runtime; shaving 30–60 mins daily improves your score.';
  } else {
    thermalDelta = 2;
    thermalStatus = 'positive';
    thermalTip = 'Controlled daily runtime for cooling and water heating.';
  }

  factors.push({
    id: 'ac_heater_hours',
    label: 'AC & Water Heater Hours',
    metric: `AC ${acHours}h · Heater ${heaterHours}h / day`,
    delta: thermalDelta,
    status: thermalStatus,
    tip: thermalTip,
  });

  // 4. Number of High-Load Appliances
  const highLoadCount = appliances.filter(
    (a) => a.count > 0 && (a.estimatedMonthlyKwh >= 100 || a.isHighConsumption)
  ).length;

  let highLoadDelta = 0;
  let highLoadStatus = 'neutral';
  let highLoadTip = 'Manage high-load devices sequentially rather than simultaneously.';

  if (highLoadCount === 0) {
    highLoadDelta = 6;
    highLoadStatus = 'positive';
    highLoadTip = 'No single appliance exceeds 100 kWh/month estimated load.';
  } else if (highLoadCount === 1) {
    highLoadDelta = -2;
    highLoadStatus = 'neutral';
    highLoadTip = '1 high-load appliance detected. Focus efficiency upgrades on that device first.';
  } else {
    highLoadDelta = Math.max(-16, -(highLoadCount * 5));
    highLoadStatus = 'negative';
    highLoadTip = `${highLoadCount} high-load appliances account for a major share of your bill. Consider 5-star inverter replacements or runtime cuts.`;
  }

  factors.push({
    id: 'high_load_appliances',
    label: 'High-Load Appliances',
    metric: `${highLoadCount} high-load device${highLoadCount === 1 ? '' : 's'}`,
    delta: highLoadDelta,
    status: highLoadStatus,
    tip: highLoadTip,
  });

  // 5. Solar Availability
  const solarDelta = hasSolarPanel ? 12 : 0;
  factors.push({
    id: 'solar_availability',
    label: 'Solar Availability',
    metric: hasSolarPanel ? 'Rooftop solar active' : 'No solar installed',
    delta: solarDelta,
    status: hasSolarPanel ? 'positive' : 'neutral',
    tip: hasSolarPanel
      ? 'Solar generation offsets grid draw. Shift daytime washing/heating to sunny hours (10 AM–3 PM).'
      : 'Adding rooftop solar in the future can meaningfully offset daytime appliance consumption.',
  });

  const rawScore = baseScore + factors.reduce((sum, f) => sum + f.delta, 0);
  const clampedScore = Math.max(10, Math.min(99, Math.round(rawScore)));

  let band = 'Moderate';
  if (clampedScore >= 80) band = 'Efficient';
  else if (clampedScore < 55) band = 'Needs Attention';

  const improvementTips = factors
    .filter((f) => f.status !== 'positive' || f.id === 'solar_availability')
    .map((f) => ({ id: f.id, label: f.label, tip: f.tip, status: f.status }));

  return {
    score: clampedScore,
    baseScore,
    band,
    disclaimer: EFFICIENCY_DISCLAIMER,
    factors,
    improvementTips,
  };
}
