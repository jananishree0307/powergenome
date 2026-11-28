/**
 * PowerGenome Prediction & Energy Intelligence Service
 * ---------------------------------------------------
 * ALL prediction, tariff calculation, appliance estimation, recommendations,
 * alerts, simulation calculations, and ML feature-importance loading logic
 * lives in this single file so a real trained ML API can be connected later
 * without modifying any UI components.
 *
 * Current Mode: Transparent Baseline Estimator ("Demo / Baseline estimate")
 * Future Mode:  Replace or augment `predictElectricityBill` with a fetch call
 *               to your trained ML model API endpoint (e.g. FastAPI / Flask).
 */

import { TARIFF_CONFIG } from '../config/tariff.js';
import { APPLIANCE_DEFINITIONS } from '../utils/applianceDefaults.js';
import { calculateEfficiencyScore } from '../utils/efficiencyScore.js';

/**
 * Computes progressive slab-based electricity bill from total units (kWh).
 * Uses sample rates from `src/config/tariff.js` (verify before real use).
 */
export function calculateSlabBill(unitsKwh) {
  const safeUnits = Math.max(0, Number(unitsKwh) || 0);
  let energyCharge = 0;
  const slabBreakdown = [];

  for (const slab of TARIFF_CONFIG.slabs) {
    if (safeUnits <= slab.minUnits) {
      slabBreakdown.push({
        id: slab.id,
        label: slab.label,
        unitsInSlab: 0,
        ratePerKwh: slab.ratePerKwh,
        amount: 0,
      });
      continue;
    }

    const upperBound = slab.maxUnits === Infinity ? safeUnits : Math.min(safeUnits, slab.maxUnits);
    const unitsInSlab = Math.max(0, upperBound - slab.minUnits);
    const amount = unitsInSlab * slab.ratePerKwh;
    energyCharge += amount;

    slabBreakdown.push({
      id: slab.id,
      label: slab.label,
      unitsInSlab: Number(unitsInSlab.toFixed(1)),
      ratePerKwh: slab.ratePerKwh,
      amount: Number(amount.toFixed(2)),
    });
  }

  const fixedCharge = safeUnits > 0 ? TARIFF_CONFIG.fixedMonthlyCharge : 0;
  const dutyCharge = (energyCharge * TARIFF_CONFIG.electricityDutyPercent) / 100;
  const totalBill = energyCharge + fixedCharge + dutyCharge;
  const effectiveRatePerKwh = safeUnits > 0 ? totalBill / safeUnits : TARIFF_CONFIG.slabs[0].ratePerKwh;

  return {
    unitsKwh: Number(safeUnits.toFixed(1)),
    energyCharge: Number(energyCharge.toFixed(2)),
    fixedCharge: Number(fixedCharge.toFixed(2)),
    dutyCharge: Number(dutyCharge.toFixed(2)),
    totalBill: Math.round(totalBill),
    effectiveRatePerKwh: Number(effectiveRatePerKwh.toFixed(2)),
    slabBreakdown,
  };
}

/**
 * Estimates monthly consumption per appliance using:
 *   Estimated kWh = (watts * hoursPerDay * 30 days * count) / 1000
 * Always labelled "Estimated", never "Measured".
 */
export function estimateAppliances(appliancesInput, effectiveRatePerKwh) {
  const rate = effectiveRatePerKwh > 0 ? effectiveRatePerKwh : TARIFF_CONFIG.slabs[1].ratePerKwh;

  const items = APPLIANCE_DEFINITIONS.map((def) => {
    const raw = appliancesInput?.[def.key] || {};
    const count = Math.max(0, Number(raw.count) || 0);
    const hoursPerDay = Math.min(24, Math.max(0, Number(raw.hoursPerDay) || 0));
    const hasCustomWatts =
      raw.watts !== '' && raw.watts !== null && raw.watts !== undefined && Number(raw.watts) > 0;
    const wattsUsed = hasCustomWatts ? Number(raw.watts) : def.defaultWatts;

    // Formula: watts * hours * 30 days / 1000
    const estimatedMonthlyKwh = (count * wattsUsed * hoursPerDay * 30) / 1000;
    const estimatedMonthlyCost = estimatedMonthlyKwh * rate;

    const isUnusualHours = count > 0 && hoursPerDay > def.unusualHoursThreshold;

    const reducibleHours =
      count > 0 && def.suggestedReductionHours > 0
        ? Math.min(hoursPerDay, def.suggestedReductionHours)
        : 0;
    const potentialSavingsKwh = (count * wattsUsed * reducibleHours * 30) / 1000;
    const potentialSavingsInr = potentialSavingsKwh * rate;

    return {
      key: def.key,
      name: def.name,
      count,
      hoursPerDay,
      wattsUsed,
      isDefaultWatts: !hasCustomWatts,
      defaultWatts: def.defaultWatts,
      estimatedMonthlyKwh: Number(estimatedMonthlyKwh.toFixed(1)),
      estimatedMonthlyCost: Math.round(estimatedMonthlyCost),
      isUnusualHours,
      unusualHoursThreshold: def.unusualHoursThreshold,
      suggestedReductionHours: def.suggestedReductionHours,
      potentialSavingsKwh: Number(potentialSavingsKwh.toFixed(1)),
      potentialSavingsInr: Math.round(potentialSavingsInr),
      consumptionType: 'Estimated',
    };
  });

  const totalEstimatedApplianceKwh = items.reduce((sum, item) => sum + item.estimatedMonthlyKwh, 0);

  return items.map((item) => {
    const sharePercent =
      totalEstimatedApplianceKwh > 0
        ? Number(((item.estimatedMonthlyKwh / totalEstimatedApplianceKwh) * 100).toFixed(1))
        : 0;
    const isHighConsumption = sharePercent >= 22 || item.estimatedMonthlyKwh >= 120;

    let reductionOpportunity = null;
    if (
      item.count > 0 &&
      item.suggestedReductionHours > 0 &&
      (isHighConsumption || item.isUnusualHours)
    ) {
      const hourLabel =
        item.suggestedReductionHours === 1 ? '1 hour' : `${item.suggestedReductionHours} hours`;
      reductionOpportunity = `${item.name}: ${isHighConsumption ? 'High estimated consumption' : 'Long daily usage'} (${item.estimatedMonthlyKwh} kWh/month). Try reducing ${hourLabel} daily to save ~${item.potentialSavingsKwh} kWh (approx. ₹${item.potentialSavingsInr}/month).`;
    }

    return {
      ...item,
      sharePercent,
      isHighConsumption,
      reductionOpportunity,
    };
  });
}

/**
 * Generates structured Smart Alerts strictly from user-entered household inputs & baseline estimate.
 * Categories: Bill Spike, Excessive AC Usage, Energy Wastage, Seasonal Alert, Savings Opportunity.
 */
function generateHouseholdAlerts(input, prediction, appliances) {
  const alerts = [];
  const ac = appliances.find((a) => a.key === 'airConditioner');
  const unusualAppliances = appliances.filter((a) => a.isUnusualHours);
  const summerMonths = ['March', 'April', 'May', 'June'];
  const winterMonths = ['November', 'December', 'January', 'February'];
  const monsoonMonths = ['July', 'August', 'September'];

  // 1. Bill Spike Alert
  if (prediction.differencePercent >= 12 || prediction.differenceAmount >= 500) {
    alerts.push({
      id: 'alert-bill-spike-high',
      type: 'Bill Spike',
      severity: 'High',
      title: `Predicted bill could jump by ${prediction.differencePercent.toFixed(1)}% (+₹${prediction.differenceAmount})`,
      reason: `Triggered because your expected next-month bill (₹${prediction.predictedBill}) exceeds last month's bill (₹${Math.round(input.previousBill)}) by more than 12% or ₹500.`,
      description: `Expected usage (${prediction.expectedKwh} kWh) pushes into higher tariff slabs compared to ${input.unitsConsumed} kWh last month.`,
    });
  } else if (prediction.differencePercent >= 5) {
    alerts.push({
      id: 'alert-bill-spike-medium',
      type: 'Bill Spike',
      severity: 'Medium',
      title: `Bill projected to rise ${prediction.differencePercent.toFixed(1)}% next month`,
      reason: `Triggered because expected bill (₹${prediction.predictedBill}) is 5%–12% higher than your previous bill (₹${Math.round(input.previousBill)}).`,
      description: `Reviewing peak runtime on your top consuming appliances can bring the bill back down.`,
    });
  }

  // 2. Excessive AC Usage Alert
  if (ac && ac.count > 0 && ac.hoursPerDay >= 8) {
    alerts.push({
      id: 'alert-excessive-ac-high',
      type: 'Excessive AC Usage',
      severity: 'High',
      title: `High AC runtime detected (${ac.hoursPerDay} hrs/day)`,
      reason: `Triggered because you entered ${ac.hoursPerDay} hours/day for ${ac.count} Air Conditioner(s), above the 8-hour heavy-use threshold.`,
      description: `Estimated at ${ac.estimatedMonthlyKwh} kWh/month (₹${ac.estimatedMonthlyCost}). Raising the thermostat to 25°C or trimming 1 hour daily helps significantly.`,
    });
  } else if (ac && ac.count > 0 && ac.hoursPerDay >= 5) {
    alerts.push({
      id: 'alert-excessive-ac-medium',
      type: 'Excessive AC Usage',
      severity: 'Medium',
      title: `Moderate-high AC usage (${ac.hoursPerDay} hrs/day)`,
      reason: `Triggered because AC daily usage (${ac.hoursPerDay} hrs/day) accounts for ${ac.sharePercent}% of your estimated appliance load.`,
      description: `Using sleep/timer mode at night can cut 30–60 minutes of compressor operation effortlessly.`,
    });
  }

  // 3. Energy Wastage Alert (several appliances with long hours)
  if (unusualAppliances.length >= 2) {
    const names = unusualAppliances.map((a) => `${a.name} (${a.hoursPerDay}h)`).join(', ');
    alerts.push({
      id: 'alert-energy-wastage-high',
      type: 'Energy Wastage',
      severity: 'High',
      title: `${unusualAppliances.length} appliances running unusually long hours`,
      reason: `Triggered because multiple entered appliances exceed typical daily durations: ${names}.`,
      description: `Long continuous runtimes across multiple devices compound quickly under slab-based billing.`,
    });
  } else if (unusualAppliances.length === 1) {
    const app = unusualAppliances[0];
    alerts.push({
      id: 'alert-energy-wastage-medium',
      type: 'Energy Wastage',
      severity: 'Medium',
      title: `${app.name} running ${app.hoursPerDay} hrs/day`,
      reason: `Triggered because ${app.name} exceeds the typical ${app.unusualHoursThreshold} hrs/day reference threshold.`,
      description: app.reductionOpportunity || `Estimated at ${app.estimatedMonthlyKwh} kWh/month.`,
    });
  }

  // 4. Seasonal Alert (based on month & temperature)
  if (input.temperature >= 33 || summerMonths.includes(input.month)) {
    alerts.push({
      id: 'alert-seasonal-warm',
      type: 'Seasonal Alert',
      severity: input.temperature >= 36 ? 'High' : 'Medium',
      title: `Warm season cooling demand (${input.month}, ${input.temperature}°C)`,
      reason: `Triggered by your entered month (${input.month}) and outdoor temperature (${input.temperature}°C).`,
      description: `Warm weather causes AC and refrigerator compressors to work harder. Cleaning AC filters and keeping curtains drawn midday reduces heat gain.`,
    });
  } else if (input.temperature <= 17 || winterMonths.includes(input.month)) {
    alerts.push({
      id: 'alert-seasonal-cool',
      type: 'Seasonal Alert',
      severity: 'Low',
      title: `Cooler season water-heating notice (${input.month}, ${input.temperature}°C)`,
      reason: `Triggered by your entered month (${input.month}) and temperature (${input.temperature}°C).`,
      description: `Lower ambient temperatures increase geyser heating duration. Switch off the water heater promptly once heated rather than leaving it on standby.`,
    });
  } else if (monsoonMonths.includes(input.month)) {
    alerts.push({
      id: 'alert-seasonal-monsoon',
      type: 'Seasonal Alert',
      severity: 'Low',
      title: `Monsoon humidity & appliance advisory (${input.month})`,
      reason: `Triggered because ${input.month} falls in the high-humidity monsoon period.`,
      description: `Using AC Dry Mode instead of Cool Mode during humid evenings lowers compressor draw while keeping rooms comfortable.`,
    });
  }

  // 5. Savings Opportunity Alert
  if (prediction.estimatedMonthlySavings > 0) {
    alerts.push({
      id: 'alert-savings-opportunity',
      type: 'Savings Opportunity',
      severity: prediction.estimatedMonthlySavings >= 400 ? 'Medium' : 'Low',
      title: `Estimated ₹${prediction.estimatedMonthlySavings}/month savings potential identified`,
      reason: `Triggered because trimming high-consumption or long-hour appliances saves ~₹${prediction.estimatedMonthlySavings}/month in our baseline calculation.`,
      description:
        prediction.expectedKwh > 400
          ? `Your expected usage (${prediction.expectedKwh} kWh) enters a higher tariff slab (>400 kWh), so each saved unit yields higher ₹ savings.`
          : `Visit Smart Recommendations or the Savings Simulator to test small daily hour adjustments.`,
    });
  }

  return alerts;
}

/**
 * Generates personalized Smart Recommendations ONLY from the user's entered appliance data.
 * Never returns generic recommendations for appliances the user didn't enter.
 */
export function generateRecommendations(householdInput, prediction) {
  if (!householdInput || !prediction) return [];

  const recs = [];
  const rate = prediction.billDetails?.effectiveRatePerKwh || TARIFF_CONFIG.slabs[1].ratePerKwh;
  const appliances = prediction.appliances || [];
  const active = appliances.filter((a) => a.count > 0 && a.hoursPerDay > 0);

  if (active.length === 0) return [];

  const ac = active.find((a) => a.key === 'airConditioner');
  const heater = active.find((a) => a.key === 'waterHeater');
  const lights = active.find((a) => a.key === 'lights');
  const fan = active.find((a) => a.key === 'ceilingFan');
  const fridge = active.find((a) => a.key === 'refrigerator');
  const washer = active.find((a) => a.key === 'washingMachine');
  const tv = active.find((a) => a.key === 'television');
  const microwave = active.find((a) => a.key === 'microwave');
  const other = active.find((a) => a.key === 'other');

  // 1. Reduce AC by 1 hour daily
  if (ac && ac.hoursPerDay >= 1.5) {
    const savedKwh = Number(((ac.count * ac.wattsUsed * 1 * 30) / 1000).toFixed(1));
    const savedInr = Math.round(savedKwh * rate);
    recs.push({
      id: 'rec-reduce-ac-1hr',
      title: 'Reduce Air Conditioner runtime by 1 hour daily',
      reason: `You reported ${ac.count} AC unit(s) running ${ac.hoursPerDay} hrs/day (est. ${ac.estimatedMonthlyKwh} kWh/month).`,
      suggestedAction: 'Set a sleep off-timer 1 hour before waking up and pair with a ceiling fan.',
      estimatedSavingsKwh: savedKwh,
      estimatedSavingsInr: savedInr,
      priority: ac.hoursPerDay >= 6 ? 'High' : 'Medium',
    });
  }

  // 2. Water heater timer / runtime trim
  if (heater && heater.hoursPerDay >= 1) {
    const trim = Math.min(0.5, heater.hoursPerDay);
    const savedKwh = Number(((heater.count * heater.wattsUsed * trim * 30) / 1000).toFixed(1));
    const savedInr = Math.round(savedKwh * rate);
    recs.push({
      id: 'rec-water-heater-trim',
      title: 'Switch off Water Heater right after heating (cut 30 mins/day)',
      reason: `You entered ${heater.count} Water Heater(s) at ${heater.hoursPerDay} hrs/day (${heater.wattsUsed} W rating).`,
      suggestedAction: 'Avoid leaving the geyser powered on for reheating cycles; heat only when needed.',
      estimatedSavingsKwh: savedKwh,
      estimatedSavingsInr: savedInr,
      priority: heater.hoursPerDay >= 2 ? 'High' : 'Medium',
    });
  }

  // 3. Natural lighting during daytime
  if (lights && lights.hoursPerDay >= 6) {
    const trim = lights.hoursPerDay >= 10 ? 2 : 1;
    const savedKwh = Number(((lights.count * lights.wattsUsed * trim * 30) / 1000).toFixed(1));
    const savedInr = Math.round(savedKwh * rate);
    recs.push({
      id: 'rec-natural-lighting',
      title: `Use natural daylight to trim lighting by ${trim} hr${trim > 1 ? 's' : ''}/day`,
      reason: `Your ${lights.count} light fixture(s) run ${lights.hoursPerDay} hrs/day (${lights.estimatedMonthlyKwh} kWh/month).`,
      suggestedAction: 'Keep curtains open in living/study areas during daylight and switch off unoccupied room lights.',
      estimatedSavingsKwh: savedKwh,
      estimatedSavingsInr: savedInr,
      priority: lights.hoursPerDay >= 12 ? 'Medium' : 'Low',
    });
  }

  // 4. Switch off unused fans / appliances
  if (fan && fan.hoursPerDay >= 10) {
    const savedKwh = Number(((fan.count * fan.wattsUsed * 2 * 30) / 1000).toFixed(1));
    const savedInr = Math.round(savedKwh * rate);
    recs.push({
      id: 'rec-unused-fans',
      title: 'Switch off Ceiling Fans in unoccupied rooms (2 hrs/day saved)',
      reason: `You logged ${fan.count} fan(s) running ${fan.hoursPerDay} hrs/day (est. ${fan.estimatedMonthlyKwh} kWh/month).`,
      suggestedAction: 'Turn off fans when leaving rooms for more than 15 minutes; consider BLDC fans if upgrading.',
      estimatedSavingsKwh: savedKwh,
      estimatedSavingsInr: savedInr,
      priority: fan.estimatedMonthlyKwh >= 80 ? 'Medium' : 'Low',
    });
  }

  // 5. Avoid standby / phantom power (TV, Microwave, Other)
  const standbyDevices = [tv, microwave, other].filter(Boolean);
  if (standbyDevices.length > 0) {
    const standbyUnits = standbyDevices.reduce((sum, d) => sum + d.count, 0);
    // Conservative 6 W standby draw for ~16 idle hours/day across 30 days
    const savedKwh = Number(((standbyUnits * 6 * 16 * 30) / 1000).toFixed(1));
    const savedInr = Math.max(15, Math.round(savedKwh * rate));
    const names = standbyDevices.map((d) => d.name).join(', ');
    recs.push({
      id: 'rec-standby-power',
      title: 'Eliminate overnight standby power on entertainment & kitchen devices',
      reason: `You have ${standbyUnits} unit(s) across ${names} that commonly draw standby power when left plugged in.`,
      suggestedAction: 'Use a main wall switch or smart power strip at night for TVs, set-top boxes, routers, and microwaves.',
      estimatedSavingsKwh: savedKwh,
      estimatedSavingsInr: savedInr,
      priority: 'Low',
    });
  }

  // 6. Shift usage to solar hours (ONLY if solar = Yes)
  if (householdInput.hasSolarPanel) {
    const shiftable = [washer, heater, microwave, ac].filter(Boolean);
    if (shiftable.length > 0) {
      const shiftableKwh = shiftable.reduce((sum, d) => sum + d.estimatedMonthlyKwh, 0);
      // Assume shifting ~20% of shiftable runtime to peak solar window avoids grid tariff
      const savedKwh = Number((shiftableKwh * 0.2).toFixed(1));
      const savedInr = Math.round(savedKwh * rate);
      recs.push({
        id: 'rec-solar-shift',
        title: 'Shift heavy appliance runs to sunny rooftop solar hours (10 AM – 3 PM)',
        reason: `Your household has Solar Panels enabled alongside ${shiftable.map((s) => s.name).join(', ')}.`,
        suggestedAction: 'Run washing machine cycles and daytime water heating while your panels generate peak power.',
        estimatedSavingsKwh: savedKwh,
        estimatedSavingsInr: savedInr,
        priority: 'High',
      });
    }
  }

  // 7. Energy-efficient replacement for highest-consuming appliance (if >= 100 kWh/month)
  const highDraw = active
    .filter((a) => a.estimatedMonthlyKwh >= 100 && (a.key === 'airConditioner' || a.key === 'refrigerator' || a.key === 'ceilingFan'))
    .sort((a, b) => b.estimatedMonthlyKwh - a.estimatedMonthlyKwh)[0];

  if (highDraw) {
    const savedKwh = Number((highDraw.estimatedMonthlyKwh * 0.22).toFixed(1));
    const savedInr = Math.round(savedKwh * rate);
    const upgradeHint =
      highDraw.key === 'airConditioner'
        ? '5-star Inverter AC'
        : highDraw.key === 'ceilingFan'
          ? 'BLDC energy-saving fans'
          : '5-star inverter refrigerator';
    recs.push({
      id: `rec-upgrade-${highDraw.key}`,
      title: `Consider ${upgradeHint} when replacing your ${highDraw.name}`,
      reason: `${highDraw.name} is a high-consumption load in your home at ~${highDraw.estimatedMonthlyKwh} kWh/month.`,
      suggestedAction: `When due for replacement or servicing, upgrading to ${upgradeHint} typically cuts draw by ~20–25%.`,
      estimatedSavingsKwh: savedKwh,
      estimatedSavingsInr: savedInr,
      priority: 'Medium',
    });
  }

  // Fallback for fridge-only or low-hour active entries
  if (recs.length === 0 && fridge) {
    const savedKwh = Number((fridge.estimatedMonthlyKwh * 0.08).toFixed(1));
    const savedInr = Math.max(20, Math.round(savedKwh * rate));
    recs.push({
      id: 'rec-fridge-maintenance',
      title: 'Check refrigerator door seals and keep 10 cm rear ventilation gap',
      reason: `Refrigerator is your primary active appliance (~${fridge.estimatedMonthlyKwh} kWh/month).`,
      suggestedAction: 'Keep thermostat at medium setting (3–4°C) and avoid placing hot food directly inside.',
      estimatedSavingsKwh: savedKwh,
      estimatedSavingsInr: savedInr,
      priority: 'Low',
    });
  }

  const priorityOrder = { High: 0, Medium: 1, Low: 2 };
  return recs.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority] || b.estimatedSavingsInr - a.estimatedSavingsInr);
}

/**
 * Core baseline consumption & bill computation shared by both
 * `predictElectricityBill` and `simulateApplianceChanges`.
 */
function computeBaselineExpectedKwh(householdInput, applianceItems) {
  const unitsConsumed = Math.max(0, Number(householdInput.unitsConsumed) || 0);
  const temperature = Number(householdInput.temperature) || 28;
  const hasSolarPanel = Boolean(householdInput.hasSolarPanel);

  const totalEstimatedApplianceKwh = applianceItems.reduce(
    (sum, item) => sum + item.estimatedMonthlyKwh,
    0
  );

  let grossExpectedKwh = unitsConsumed;
  if (totalEstimatedApplianceKwh > 0 && unitsConsumed > 0) {
    grossExpectedKwh = 0.65 * unitsConsumed + 0.35 * totalEstimatedApplianceKwh;
  } else if (totalEstimatedApplianceKwh > 0 && unitsConsumed === 0) {
    grossExpectedKwh = totalEstimatedApplianceKwh;
  }

  const acItem = applianceItems.find((a) => a.key === 'airConditioner');
  const heaterItem = applianceItems.find((a) => a.key === 'waterHeater');
  let temperatureAdjustmentKwh = 0;

  if (temperature > 32 && acItem && acItem.count > 0 && acItem.hoursPerDay > 0) {
    const extraFactor = Math.min(0.15, (temperature - 32) * 0.015);
    temperatureAdjustmentKwh += grossExpectedKwh * extraFactor;
  }
  if (temperature < 18 && heaterItem && heaterItem.count > 0 && heaterItem.hoursPerDay > 0) {
    const extraFactor = Math.min(0.1, (18 - temperature) * 0.012);
    temperatureAdjustmentKwh += grossExpectedKwh * extraFactor;
  }

  grossExpectedKwh += temperatureAdjustmentKwh;

  const solarOffsetKwh = hasSolarPanel
    ? Math.min(
        TARIFF_CONFIG.solarMaxOffsetKwh,
        (grossExpectedKwh * TARIFF_CONFIG.solarOffsetPercent) / 100
      )
    : 0;

  const expectedKwh = Math.max(0, Number((grossExpectedKwh - solarOffsetKwh).toFixed(1)));

  return {
    totalEstimatedApplianceKwh: Number(totalEstimatedApplianceKwh.toFixed(1)),
    grossExpectedKwh: Number(grossExpectedKwh.toFixed(1)),
    temperatureAdjustmentKwh: Number(temperatureAdjustmentKwh.toFixed(1)),
    solarOffsetKwh: Number(solarOffsetKwh.toFixed(1)),
    expectedKwh,
  };
}

/**
 * Energy Savings Simulator calculation.
 * Adjusts appliance hours relative to the user's current baseline so simulated
 * savings reflect real kWh changes passed through `calculateSlabBill`.
 * Always labelled "Simulation", never "Prediction".
 */
export function simulateApplianceChanges(householdInput, currentPrediction, simulatedHoursMap) {
  const modifiedAppliancesInput = { ...(householdInput.appliances || {}) };
  for (const def of APPLIANCE_DEFINITIONS) {
    const original = modifiedAppliancesInput[def.key] || { count: 0, hoursPerDay: 0, watts: '' };
    const simHours =
      simulatedHoursMap[def.key] !== undefined
        ? simulatedHoursMap[def.key]
        : Number(original.hoursPerDay) || 0;
    modifiedAppliancesInput[def.key] = {
      ...original,
      hoursPerDay: simHours,
    };
  }

  const simAppliances = estimateAppliances(
    modifiedAppliancesInput,
    currentPrediction.billDetails?.effectiveRatePerKwh || TARIFF_CONFIG.slabs[2].ratePerKwh
  );

  const totalSimApplianceKwh = simAppliances.reduce((sum, a) => sum + a.estimatedMonthlyKwh, 0);
  const applianceDeltaKwh = currentPrediction.totalEstimatedApplianceKwh - totalSimApplianceKwh;

  // Apply direct appliance kWh delta to current baseline expected kWh (floored at 0)
  const simulatedExpectedKwh = Math.max(
    0,
    Number((currentPrediction.expectedKwh - applianceDeltaKwh).toFixed(1))
  );

  const simulatedBillDetails = calculateSlabBill(simulatedExpectedKwh);
  const kwhReduction = Number((currentPrediction.expectedKwh - simulatedExpectedKwh).toFixed(1));
  const monthlySavingsInr = Math.round(currentPrediction.predictedBill - simulatedBillDetails.totalBill);

  return {
    isSimulation: true,
    label: 'Simulation',
    simulatedExpectedKwh,
    simulatedBill: simulatedBillDetails.totalBill,
    kwhReduction,
    monthlySavingsInr,
    totalSimApplianceKwh: Number(totalSimApplianceKwh.toFixed(1)),
    billDetails: simulatedBillDetails,
    appliances: simAppliances,
  };
}

/**
 * Main prediction entry point used by the UI.
 * To connect a trained ML model later:
 *   1. Call your ML API endpoint (e.g., POST /api/predict) with `householdInput`.
 *   2. Return the same shape below (including `uncertaintyRange: [low, high]` if your model outputs one).
 */
export async function predictElectricityBill(householdInput) {
  const unitsConsumed = Math.max(0, Number(householdInput.unitsConsumed) || 0);
  const previousBill = Math.max(0, Number(householdInput.previousBill) || 0);
  const familySize = Math.max(1, Number(householdInput.familySize) || 1);
  const houseArea = Math.max(100, Number(householdInput.houseArea) || 1000);
  const temperature = Number(householdInput.temperature) || 28;
  const hasSolarPanel = Boolean(householdInput.hasSolarPanel);

  // Step 1: Initial appliance estimate using a nominal tariff rate
  const preliminaryAppliances = estimateAppliances(
    householdInput.appliances,
    TARIFF_CONFIG.slabs[2].ratePerKwh
  );

  // Step 2: Transparent baseline expected consumption (kWh)
  const {
    totalEstimatedApplianceKwh,
    grossExpectedKwh,
    temperatureAdjustmentKwh,
    solarOffsetKwh,
    expectedKwh,
  } = computeBaselineExpectedKwh(householdInput, preliminaryAppliances);

  // Step 3: Compute slab-based bill from expected kWh
  const billDetails = calculateSlabBill(expectedKwh);

  // Step 4: Recompute appliance cost share using the actual effective tariff rate
  const appliances = estimateAppliances(householdInput.appliances, billDetails.effectiveRatePerKwh);

  // Step 5: Difference vs previous month
  const differenceAmount = Math.round(billDetails.totalBill - previousBill);
  const differencePercent =
    previousBill > 0
      ? Number((((billDetails.totalBill - previousBill) / previousBill) * 100).toFixed(1))
      : 0;

  // Step 6: Savings potential from top reduction opportunities
  const estimatedMonthlySavings = appliances.reduce((sum, item) => {
    if (item.isHighConsumption || item.isUnusualHours) {
      return sum + item.potentialSavingsInr;
    }
    return sum;
  }, 0);

  // Step 7: Efficiency indicator using dedicated `src/utils/efficiencyScore.js`
  const efficiency = calculateEfficiencyScore({
    unitsKwh: expectedKwh,
    familySize,
    houseArea,
    hasSolarPanel,
    appliances,
  });

  const predictionSummary = {
    isBaselineDemo: true,
    modelBadge: 'Demo / Baseline estimate',
    modelType: 'Transparent Slab Tariff Baseline',
    // Uncertainty range is null until a trained ML model with prediction intervals is connected
    uncertaintyRange: null,
    month: householdInput.month,
    predictedBill: billDetails.totalBill,
    expectedKwh,
    grossExpectedKwh,
    solarOffsetKwh,
    temperatureAdjustmentKwh,
    previousBill: Math.round(previousBill),
    actualUnitsConsumed: Number(unitsConsumed.toFixed(1)),
    differenceAmount,
    differencePercent,
    totalEstimatedApplianceKwh,
    estimatedMonthlySavings: Math.round(estimatedMonthlySavings),
    billDetails,
    appliances,
    efficiency,
    tariffNote: TARIFF_CONFIG.rateNote,
    generatedAt: new Date().toISOString(),
  };

  predictionSummary.alerts = generateHouseholdAlerts(
    { familySize, houseArea, temperature, hasSolarPanel, unitsConsumed, previousBill, month: householdInput.month },
    predictionSummary,
    appliances
  );

  return predictionSummary;
}

/**
 * Loads precomputed SHAP / feature importance explanations from:
 *   public/model/feature_importance.json (served at /model/feature_importance.json)
 *
 * Never computes SHAP values in the browser.
 * If the file is missing or invalid, returns { connected: false, features: [] }.
 */
export async function fetchFeatureImportance() {
  try {
    const response = await fetch('/model/feature_importance.json', { cache: 'no-store' });
    if (!response.ok) {
      return { connected: false, features: [] };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { connected: false, features: [] };
    }

    const data = await response.json();
    if (!data || !Array.isArray(data.features) || data.features.length === 0) {
      return { connected: false, features: [] };
    }

    const normalized = data.features
      .filter((item) => item && typeof item.label === 'string' && typeof item.importance === 'number')
      .map((item) => ({
        feature: item.feature || item.label,
        label: item.label,
        importance: Math.abs(Number(item.importance)),
        direction: item.direction === 'decreases' ? 'decreases' : 'increases',
      }))
      .sort((a, b) => b.importance - a.importance);

    if (normalized.length === 0) {
      return { connected: false, features: [] };
    }

    return {
      connected: true,
      modelName: data.modelName || 'Connected ML Model',
      generatedAt: data.generatedAt || null,
      features: normalized,
    };
  } catch {
    return { connected: false, features: [] };
  }
}
