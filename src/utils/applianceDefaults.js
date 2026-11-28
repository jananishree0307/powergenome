/**
 * Default household appliance specifications and sensible wattage ratings.
 * Used when the user leaves the optional wattage field blank.
 */

export const MONTHS_LIST = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const APPLIANCE_DEFINITIONS = [
  {
    key: 'airConditioner',
    name: 'Air Conditioner',
    defaultWatts: 1500,
    unusualHoursThreshold: 8,
    suggestedReductionHours: 1,
    helperText: '1.5 Ton split AC typically draws 1,400–1,600 W',
  },
  {
    key: 'refrigerator',
    name: 'Refrigerator',
    defaultWatts: 180,
    unusualHoursThreshold: 25, // Runs continuously on thermostat duty cycle
    suggestedReductionHours: 0,
    helperText: 'Average compressor-adjusted draw (~150–200 W)',
  },
  {
    key: 'washingMachine',
    name: 'Washing Machine',
    defaultWatts: 500,
    unusualHoursThreshold: 3,
    suggestedReductionHours: 0.5,
    helperText: 'Semi/fully automatic washer averages ~450–600 W',
  },
  {
    key: 'television',
    name: 'Television',
    defaultWatts: 120,
    unusualHoursThreshold: 8,
    suggestedReductionHours: 1,
    helperText: 'LED / Smart TV typically draws 80–150 W',
  },
  {
    key: 'ceilingFan',
    name: 'Ceiling Fan',
    defaultWatts: 75,
    unusualHoursThreshold: 18,
    suggestedReductionHours: 2,
    helperText: 'Standard AC induction fan draws ~70–80 W',
  },
  {
    key: 'lights',
    name: 'Lights',
    defaultWatts: 15,
    unusualHoursThreshold: 12,
    suggestedReductionHours: 1,
    helperText: 'LED bulb / tube light averages ~12–20 W per unit',
  },
  {
    key: 'waterHeater',
    name: 'Water Heater',
    defaultWatts: 2000,
    unusualHoursThreshold: 2.5,
    suggestedReductionHours: 0.5,
    helperText: 'Storage geyser typically draws ~2,000 W',
  },
  {
    key: 'microwave',
    name: 'Microwave',
    defaultWatts: 1200,
    unusualHoursThreshold: 2,
    suggestedReductionHours: 0.25,
    helperText: 'Solo / convection microwave draws ~1,000–1,400 W',
  },
  {
    key: 'other',
    name: 'Other',
    defaultWatts: 100,
    unusualHoursThreshold: 10,
    suggestedReductionHours: 1,
    helperText: 'Routers, laptops, mixers, or miscellaneous devices',
  },
];

export function createInitialAppliancesState() {
  return APPLIANCE_DEFINITIONS.reduce((acc, item) => {
    acc[item.key] = {
      count: '',
      hoursPerDay: '',
      watts: '',
    };
    return acc;
  }, {});
}
