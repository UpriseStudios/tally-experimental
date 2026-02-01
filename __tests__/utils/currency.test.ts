/**
 * Tests for currency utility functions
 * 
 * To run tests:
 * npm install --save-dev jest @testing-library/react-native
 * npm test
 */

import {
  formatCurrency,
  formatCurrencyCompact,
  getCurrencySymbol,
  parseCurrency,
  formatTransactionAmount,
  isSupportedCurrency,
} from '../../utils/currency';

describe('Currency Utils', () => {
  describe('formatCurrency', () => {
    it('should format GBP correctly', () => {
      expect(formatCurrency(1234.56)).toBe('£1,234.56');
    });

    it('should format USD correctly', () => {
      expect(formatCurrency(1234.56, { currency: 'USD', locale: 'en-US' })).toBe('$1,234.56');
    });

    it('should handle zero', () => {
      expect(formatCurrency(0)).toBe('£0.00');
    });

    it('should handle negative numbers', () => {
      expect(formatCurrency(-100.50)).toBe('-£100.50');
    });

    it('should respect minimumFractionDigits', () => {
      expect(formatCurrency(1234, { minimumFractionDigits: 0 })).toBe('£1,234');
    });

    it('should handle invalid numbers gracefully', () => {
      expect(formatCurrency(NaN)).toBe('£0.00');
    });
  });

  describe('formatCurrencyCompact', () => {
    it('should format without decimals', () => {
      expect(formatCurrencyCompact(1234.56)).toBe('£1,235');
    });

    it('should round correctly', () => {
      expect(formatCurrencyCompact(1234.4)).toBe('£1,234');
      expect(formatCurrencyCompact(1234.5)).toBe('£1,235');
    });
  });

  describe('getCurrencySymbol', () => {
    it('should return correct symbols', () => {
      expect(getCurrencySymbol('GBP')).toBe('£');
      expect(getCurrencySymbol('USD')).toBe('$');
      expect(getCurrencySymbol('EUR')).toBe('€');
      expect(getCurrencySymbol('CAD')).toBe('CA$');
      expect(getCurrencySymbol('AUD')).toBe('A$');
    });

    it('should return currency code for unsupported currencies', () => {
      expect(getCurrencySymbol('JPY' as any)).toBe('JPY');
    });
  });

  describe('parseCurrency', () => {
    it('should parse currency strings correctly', () => {
      expect(parseCurrency('£1,234.56')).toBe(1234.56);
      expect(parseCurrency('$100.00')).toBe(100);
      expect(parseCurrency('€50')).toBe(50);
    });

    it('should handle strings without currency symbols', () => {
      expect(parseCurrency('1234.56')).toBe(1234.56);
    });

    it('should return null for invalid strings', () => {
      expect(parseCurrency('invalid')).toBeNull();
      expect(parseCurrency('')).toBeNull();
    });
  });

  describe('formatTransactionAmount', () => {
    it('should identify expenses correctly', () => {
      const result = formatTransactionAmount(-50.00);
      expect(result.isExpense).toBe(true);
      expect(result.isIncome).toBe(false);
      expect(result.formatted).toContain('-');
    });

    it('should identify income correctly', () => {
      const result = formatTransactionAmount(2500.00);
      expect(result.isExpense).toBe(false);
      expect(result.isIncome).toBe(true);
    });

    it('should format amounts correctly', () => {
      const expense = formatTransactionAmount(-100.50);
      expect(expense.formatted).toBe('-£100.50');

      const income = formatTransactionAmount(2500.00);
      expect(income.formatted).toBe('£2,500.00');
    });
  });

  describe('isSupportedCurrency', () => {
    it('should return true for supported currencies', () => {
      expect(isSupportedCurrency('GBP')).toBe(true);
      expect(isSupportedCurrency('USD')).toBe(true);
      expect(isSupportedCurrency('EUR')).toBe(true);
    });

    it('should return false for unsupported currencies', () => {
      expect(isSupportedCurrency('JPY')).toBe(false);
      expect(isSupportedCurrency('INVALID')).toBe(false);
    });
  });
});
