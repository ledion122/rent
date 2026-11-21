import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const FALLBACK_CAR_IMAGE = 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&q=70';
export const INSURANCE_PER_DAY = 15;

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: Number.isInteger(price) ? 0 : 2,
  }).format(price || 0);
}

const MONTHS_SQ = ['Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor', 'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor'];
const MONTHS_SQ_SHORT = ['Jan', 'Shk', 'Mar', 'Pri', 'Maj', 'Qer', 'Kor', 'Gus', 'Sht', 'Tet', 'Nën', 'Dhj'];

/** Dates are stored as UTC midnight; read them back in UTC so the day never shifts. */
function parts(date: string | Date) {
  const d = new Date(date);
  return { day: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear(), valid: !Number.isNaN(d.getTime()) };
}

export function formatDate(date: string | Date): string {
  const p = parts(date);
  if (!p.valid) return '';
  return `${p.day} ${MONTHS_SQ[p.month]} ${p.year}`;
}

export function formatShortDate(date: string | Date): string {
  const p = parts(date);
  if (!p.valid) return '';
  return `${p.day} ${MONTHS_SQ_SHORT[p.month]}`;
}

export function formatDateRange(start: string | Date, end: string | Date): string {
  const s = parts(start);
  const e = parts(end);
  if (!s.valid || !e.valid) return '';
  if (s.year === e.year) return `${formatShortDate(start)} – ${formatShortDate(end)} ${e.year}`;
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export function timeAgo(date: string | Date): string {
  const diff = Date.now() - new Date(date).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'tani';
  if (min < 60) return `${min} min më parë`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} orë më parë`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} ditë më parë`;
  return formatDate(date);
}

/** Local calendar date as YYYY-MM-DD (what <input type="date"> uses). */
export function toISODate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return toISODate(new Date(y, m - 1, d + days));
}

/** Number of rental days. Pickup day counts, return day does not (same rule as the server). */
export function calculateDays(start: string, end: string): number {
  if (!start || !end) return 0;
  const [sy, sm, sd] = start.slice(0, 10).split('-').map(Number);
  const [ey, em, ed] = end.slice(0, 10).split('-').map(Number);
  const days = Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86400000);
  return Number.isFinite(days) ? days : 0;
}

export interface PriceBreakdown {
  days: number;
  subtotal: number;
  discountPercent: number;
  discount: number;
  insuranceCost: number;
  total: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Mirrors server/utils/helpers.js so the renter sees exactly what will be charged. */
export function calculatePrice(
  vehicle: { dailyPrice: number; weeklyDiscount?: number; monthlyDiscount?: number },
  start: string,
  end: string,
  insurance = false
): PriceBreakdown {
  const days = calculateDays(start, end);
  if (days <= 0) return { days: 0, subtotal: 0, discountPercent: 0, discount: 0, insuranceCost: 0, total: 0 };
  const subtotal = round2(vehicle.dailyPrice * days);
  let discountPercent = 0;
  if (days >= 30 && (vehicle.monthlyDiscount || 0) > 0) discountPercent = vehicle.monthlyDiscount || 0;
  else if (days >= 7 && (vehicle.weeklyDiscount || 0) > 0) discountPercent = vehicle.weeklyDiscount || 0;
  const discount = round2((subtotal * discountPercent) / 100);
  const insuranceCost = insurance ? round2(days * INSURANCE_PER_DAY) : 0;
  return { days, subtotal, discountPercent, discount, insuranceCost, total: round2(subtotal - discount + insuranceCost) };
}

/** True when [start, end) overlaps any of the given ranges. Back-to-back is allowed. */
export function findOverlap<T extends { startDate: string; endDate: string }>(start: string, end: string, ranges: T[]): T | undefined {
  return ranges.find((r) => start < r.endDate.slice(0, 10) && end > r.startDate.slice(0, 10));
}

export function getErrorMessage(err: unknown, fallback = 'Diçka shkoi keq. Provoni përsëri.'): string {
  const anyErr = err as { response?: { data?: { message?: string } }; message?: string };
  if (anyErr?.response?.data?.message) return anyErr.response.data.message;
  if (anyErr?.message === 'Network Error') return 'Nuk ka lidhje me serverin. Kontrolloni internetin.';
  return fallback;
}

/** Resize + compress an image file in the browser before upload (keeps requests small). */
export function compressImage(file: File, maxSize = 1280, quality = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Skedari nuk është foto'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Foto nuk u lexua'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Foto nuk u lexua'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function truncate(str: string, length: number): string {
  if (!str || str.length <= length) return str;
  return str.slice(0, length) + '…';
}

export function initials(first?: string, last?: string): string {
  return `${first?.charAt(0) || ''}${last?.charAt(0) || ''}`.toUpperCase();
}

export const KOSOVO_CITIES = [
  { name: 'Prishtinë', lat: 42.6629, lng: 21.1655 },
  { name: 'Prizren', lat: 42.2139, lng: 20.7397 },
  { name: 'Pejë', lat: 42.6593, lng: 20.2886 },
  { name: 'Gjakovë', lat: 42.3803, lng: 20.4308 },
  { name: 'Ferizaj', lat: 42.3703, lng: 21.1553 },
  { name: 'Gjilan', lat: 42.4635, lng: 21.4694 },
  { name: 'Mitrovicë', lat: 42.8838, lng: 20.8662 },
  { name: 'Podujevë', lat: 42.9106, lng: 21.1931 },
  { name: 'Vushtrri', lat: 42.8231, lng: 20.9675 },
  { name: 'Aeroporti i Prishtinës', lat: 42.5728, lng: 21.0358 },
];
