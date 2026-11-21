const DAY_MS = 1000 * 60 * 60 * 24;
const INSURANCE_PER_DAY = 15;

/** Normalize any date input to UTC midnight so day math is stable across timezones. */
const toDay = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const countDays = (startDate, endDate) => {
  const start = toDay(startDate);
  const end = toDay(endDate);
  if (!start || !end) return 0;
  return Math.round((end - start) / DAY_MS);
};

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Full price breakdown for a rental. Pickup day counts, return day does not
 * (21 -> 23 = 2 days). The client mirrors this logic to show the same total.
 */
const calculateBookingPrice = (vehicle, startDate, endDate, insurance = false) => {
  const days = countDays(startDate, endDate);
  if (days <= 0) {
    return { days: 0, subtotal: 0, discountPercent: 0, discount: 0, insuranceCost: 0, total: 0 };
  }

  const subtotal = round2(vehicle.dailyPrice * days);
  let discountPercent = 0;
  if (days >= 30 && vehicle.monthlyDiscount > 0) discountPercent = vehicle.monthlyDiscount;
  else if (days >= 7 && vehicle.weeklyDiscount > 0) discountPercent = vehicle.weeklyDiscount;

  const discount = round2((subtotal * discountPercent) / 100);
  const insuranceCost = insurance ? round2(days * INSURANCE_PER_DAY) : 0;
  const total = round2(subtotal - discount + insuranceCost);

  return { days, subtotal, discountPercent, discount, insuranceCost, total };
};

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pick = (obj, keys) => {
  const out = {};
  keys.forEach((k) => {
    if (obj[k] !== undefined) out[k] = obj[k];
  });
  return out;
};

const formatDate = (date) => {
  const d = new Date(date);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getUTCFullYear()}`;
};

const paginate = (page = 1, limit = 10) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;
  return { page: pageNum, limit: limitNum, skip };
};

const sameId = (a, b) => a != null && b != null && String(a._id || a) === String(b._id || b);

module.exports = {
  DAY_MS,
  INSURANCE_PER_DAY,
  toDay,
  countDays,
  calculateBookingPrice,
  escapeRegex,
  pick,
  formatDate,
  paginate,
  sameId,
};
