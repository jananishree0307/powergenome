/**
 * Formatting helpers for Indian Rupees (₹), electricity units (kWh), and percentages.
 */

export function formatINR(amount, decimals = 0) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '₹0';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(amount));
}

export function formatKwh(units, decimals = 1) {
  if (units === null || units === undefined || Number.isNaN(Number(units))) {
    return '0 kWh';
  }
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(units));
  return `${formatted} kWh`;
}

export function formatSignedPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0.0%';
  }
  const num = Number(value);
  const sign = num > 0 ? '+' : '';
  return `${sign}${num.toFixed(1)}%`;
}
