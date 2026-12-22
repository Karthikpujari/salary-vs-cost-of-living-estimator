export type CurrencyCode =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'CHF'
  | 'CAD'
  | 'INR'
  | 'SGD'
  | 'JPY'
  | 'AUD'
  | 'AED';

export interface CurrencyInfo {
  code: CurrencyCode;
  symbol: string;
  name: string;
  /** Approximate units per 1 USD */
  perUsd: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', perUsd: 1 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', perUsd: 0.92 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', perUsd: 0.79 },
  CHF: { code: 'CHF', symbol: 'CHF ', name: 'Swiss Franc', perUsd: 0.88 },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', perUsd: 1.38 },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', perUsd: 84.5 },
  SGD: { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', perUsd: 1.34 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', perUsd: 153 },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', perUsd: 1.54 },
  AED: { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', perUsd: 3.67 },
};

export function toUsd(amount: number, currency: CurrencyCode): number {
  const rate = CURRENCIES[currency]?.perUsd ?? 1;
  return amount / rate;
}

export function fromUsd(usdAmount: number, currency: CurrencyCode): number {
  const rate = CURRENCIES[currency]?.perUsd ?? 1;
  return usdAmount * rate;
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  options?: { compact?: boolean; decimals?: number }
): string {
  const decimals = options?.decimals ?? (currency === 'JPY' ? 0 : 0);
  const threshold = decimals === 0 ? 0.5 : Math.pow(10, -decimals) / 2;
  const normalized = Math.abs(amount) < threshold ? 0 : amount;
  const abs = Math.abs(normalized);
  const sign = normalized < 0 ? '-' : '';

  if (options?.compact && abs >= 1000) {
    return `${sign}${new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(abs)}`;
  }

  return `${sign}${new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(abs)}`;
}
