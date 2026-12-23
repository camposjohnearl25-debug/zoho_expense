import type { Currency, Money } from '@/src/types';

export function toNum(value: Money | number | undefined | null): number {
  if (value === undefined || value === null || value === '') return 0;
  const n = typeof value === 'number' ? value : parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

export function toMoney(value: number): Money {
  return (Number.isFinite(value) ? value : 0).toFixed(4);
}

export function formatAmount(value: Money | number, decimals = 2): string {
  const num = toNum(value);
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatMoney(value: Money | number, currency: Currency = 'AED'): string {
  return `${currency} ${formatAmount(value)}`;
}

export const DEFAULT_FX_TO_AED: Record<Currency, number> = {
  AED: 1,
  USD: 3.6725,
  EUR: 3.98,
  GBP: 4.65,
  INR: 0.044,
  PHP: 0.065,
  SAR: 0.9793,
  SGD: 2.74,
};

export function convertToBase(amount: number, currency: Currency, rateOverride?: number): number {
  const rate = rateOverride ?? DEFAULT_FX_TO_AED[currency] ?? 1;
  return amount * rate;
}
