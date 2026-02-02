import { generateForesights } from './foresights';
import { Transaction } from '@/types';

describe('foresights service', () => {
  it('should generate a low balance foresight if balance is below threshold', () => {
    const transactions: Transaction[] = []; // Not used in this simple case
    const balance = 50;
    const foresights = generateForesights(transactions, balance);

    expect(foresights).toHaveLength(1);
    expect(foresights[0]).toMatch(/Your account balance is running low/);
  });

  it('should generate a high spending foresight if recent spending is high', () => {
    const recentTransactions: Transaction[] = [
      { id: 1, name: 'Groceries', amount: 150, date: new Date().toISOString() , type: "expense" },
      { id: 2, name: 'Dinner', amount: 80, date: new Date().toISOString() , type: "expense"},
    ];
    const balance = 1000;

    const foresights = generateForesights(recentTransactions, balance);

    expect(foresights.some(f => f.includes('Your spending has been higher than usual'))).toBe(true);
  });

  it('should not generate foresights if balance is healthy and spending is normal', () => {
    const transactions: Transaction[] = [
      { id: 1, name: 'Salary', amount: 3000, date: new Date().toISOString(), type: 'income' },
    ];
    const balance = 2000;

    const foresights = generateForesights(transactions, balance);

    expect(foresights).toHaveLength(0);
  });
});
