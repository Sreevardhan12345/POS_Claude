export function toNumber(value) {
  if (value === undefined || value === null) {
    return 0;
  }
  const normalized = String(value).replace(/[^0-9.-]+/g, "");
  const numeric = Number(normalized);
  return Number.isFinite(numeric) ? numeric : 0;
}

export function formatINR(value) {
  return `₹${toNumber(value).toFixed(2)}`;
}
