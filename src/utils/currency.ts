export interface CurrencyConfig {
  code: string;
  symbol: string;
  name: string;
  rateToEur: number; // 1 EUR = rateToEur * TargetCurrency
  decimals: number;
}

export const SUPPORTED_CURRENCIES: CurrencyConfig[] = [
  { code: 'EUR', symbol: '€', name: 'Euro (Base)', rateToEur: 1.0, decimals: 2 },
  { code: 'USD', symbol: '$', name: 'US Dollar', rateToEur: 1.08, decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', rateToEur: 0.85, decimals: 2 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rateToEur: 162.5, decimals: 0 },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', rateToEur: 1.48, decimals: 2 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rateToEur: 1.65, decimals: 2 },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', rateToEur: 0.96, decimals: 2 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rateToEur: 90.2, decimals: 2 },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham', rateToEur: 3.97, decimals: 2 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', rateToEur: 1.45, decimals: 2 },
];

export function convertAmount(amountInEur: number, targetRate: number): number {
  return amountInEur * targetRate;
}

export function formatCurrencyValue(
  amountInEur: number, 
  currency: CurrencyConfig
): string {
  const converted = amountInEur * currency.rateToEur;
  const formattedNumber = converted.toLocaleString(undefined, {
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  });

  // For symbols like CHF / AED, format with a space
  if (currency.symbol.length > 2) {
    return `${currency.symbol} ${formattedNumber}`;
  }
  return `${currency.symbol}${formattedNumber}`;
}
