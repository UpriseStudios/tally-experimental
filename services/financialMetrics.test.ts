import { calculateAverageDailySpending, calculateTotalSpending } from './financialMetrics';
import { Transaction } from '@/types';

describe('financialMetrics service', () => {
  const transactions: Transaction[] = [
    { id: 1, name: 'Coffee', amount: 5, date: '2024-01-10T09:00:00.000Z', type: 'expense' },
    { id: 2, name: 'Lunch', amount: 15, date: '2024-01-10T13:00:00.000Z', type: 'expense' },
    { id: 3, name: 'Groceries', amount: 60, date: '2024-01-11T18:00:00.000Z', type: 'expense' },
    { id: 4, name: 'Salary', amount: 2000, date: '2024-01-12T09:00:00.000Z', type: 'income' },
    { id: 5, name: 'Dinner', amount: 40, date: '2024-01-12T19:00:00.000Z', type: 'expense' },
  ];

  describe('calculateTotalSpending', () => {
    it('should calculate the total of all expense transactions', () => {
      const totalSpending = calculateTotalSpending(transactions);
      // 5 (Coffee) + 15 (Lunch) + 60 (Groceries) + 40 (Dinner) = 120
      expect(totalSpending).toBe(120);
    });

    it('should return 0 if there are no expense transactions', () => {
      const incomeOnly: Transaction[] = [
        { id: 1, name: 'Salary', amount: 2000, date: new Date().toISOString(), type: 'income' },
      ];
      const totalSpending = calculateTotalSpending(incomeOnly);
      expect(totalSpending).toBe(0);
    });
  });

  describe('calculateAverageDailySpending', () => {
    it('should calculate the average daily spending over the period', () => {
      // Total spending is 120, over a period of 3 days (10th, 11th, 12th)
      // Average should be 120 / 3 = 40
      const avgSpending = calculateAverageDailySpending(transactions);
      expect(avgSpending).toBeCloseTo(40);
    });

    it('should return 0 if there are no transactions', () => {
      const avgSpending = calculateAverageDailySpending([]);
      expect(avgSpending).toBe(0);
    });
  });
});
