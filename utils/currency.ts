/**
 * Currency formatting utilities
 * Supports internationalization and user preferences
 */

export type CurrencyCode = 'GBP' | 'USD' | 'EUR' | 'CAD' | 'AUD';

interface CurrencyFormatOptions {
  currency?: CurrencyCode;
  locale?: string;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  showSymbol?: boolean;
}

/**
 * Format a number as currency with proper localization
 * @param amount - The amount to format
 * @param options - Formatting options
 * @returns Formatted currency string
 * 
 * @example
 * formatCurrency(1234.56) // "£1,234.56"
 * formatCurrency(1234.56, { currency: 'USD' }) // "$1,234.56"
 * formatCurrency(1234, { minimumFractionDigits: 0 }) // "£1,234"
 */
export const formatCurrency = (
  amount: number,
  options: CurrencyFormatOptions = {}
): string => {
  const {
    currency = 'GBP',
    locale = 'en-GB',
    minimumFractionDigits = 2,
    maximumFractionDigits = 2,
    showSymbol = true,
  } = options;

  if (isNaN(amount)) {
    console.error('Invalid amount passed to formatCurrency:', amount);
    return `${getCurrencySymbol(currency)}0.00`;
  }

  try {
    const formatter = new Intl.NumberFormat(locale, {
      style: showSymbol ? 'currency' : 'decimal',
      currency,
      minimumFractionDigits,
      maximumFractionDigits,
    });

    return formatter.format(amount);
  } catch (error) {
    console.error('Error formatting currency:', error);
    // Fallback to simple formatting
    return `${getCurrencySymbol(currency)}${Math.abs(amount).toFixed(minimumFractionDigits)}`;
  }
};

/**
 * Format currency without decimals (for display of large amounts)
 * @param amount - The amount to format
 * @param options - Formatting options
 * @returns Formatted currency string without decimals
 * 
 * @example
 * formatCurrencyCompact(1234.56) // "£1,235"
 */
export const formatCurrencyCompact = (
  amount: number,
  options: Omit<CurrencyFormatOptions, 'minimumFractionDigits' | 'maximumFractionDigits'> = {}
): string => {
  return formatCurrency(amount, {
    ...options,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
};

/**
 * Get currency symbol for a given currency code
 * @param currency - Currency code
 * @returns Currency symbol
 */
export const getCurrencySymbol = (currency: CurrencyCode = 'GBP'): string => {
  const symbols: Record<CurrencyCode, string> = {
    GBP: '£',
    USD: '$',
    EUR: '€',
    CAD: 'CA$',
    AUD: 'A$',
  };

  return symbols[currency] || currency;
};

/**
 * Parse currency string back to number
 * @param currencyString - Currency string to parse (e.g., "£1,234.56")
 * @returns Parsed number or null if invalid
 */
export const parseCurrency = (currencyString: string): number | null => {
  if (!currencyString) return null;

  // Remove currency symbols, spaces, and commas
  const cleaned = currencyString
    .replace(/[£$€,\s]/g, '')
    .trim();

  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? null : parsed;
};

/**
 * Format a transaction amount with proper sign and color indication
 * @param amount - Transaction amount (negative for expenses, positive for income)
 * @param options - Formatting options
 * @returns Object with formatted string and color indicator
 */
export const formatTransactionAmount = (
  amount: number,
  options: CurrencyFormatOptions = {}
): { formatted: string; isExpense: boolean; isIncome: boolean } => {
  const isExpense = amount < 0;
  const isIncome = amount > 0;
  
  const formatted = formatCurrency(Math.abs(amount), options);
  
  return {
    formatted: isExpense ? `-${formatted}` : formatted,
    isExpense,
    isIncome,
  };
};

/**
 * Validate if a currency code is supported
 * @param code - Currency code to validate
 * @returns True if supported
 */
export const isSupportedCurrency = (code: string): code is CurrencyCode => {
  return ['GBP', 'USD', 'EUR', 'CAD', 'AUD'].includes(code);
};
