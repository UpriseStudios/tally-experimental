import { Transaction, RecurringCharge, Insight, ConnectedAccount, CashFlowEvent, SubscriptionAuditItem } from '@/types';

const today = new Date();
const formatDate = (daysAgo: number): string => {
  const date = new Date(today);
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString();
};

const futureDate = (daysAhead: number): string => {
  const date = new Date(today);
  date.setDate(date.getDate() + daysAhead);
  return date.toISOString();
};

export const mockTransactions: Transaction[] = [
  {
    id: '1',
    amount: -4.50,
    merchant: 'Pret A Manger',
    merchantCanonical: 'pret',
    category: 'food_drink',
    date: formatDate(0),
    source: 'bank',
  },
  {
    id: '2',
    amount: -67.43,
    merchant: 'Tesco Superstore',
    merchantCanonical: 'tesco',
    category: 'groceries',
    date: formatDate(0),
    source: 'bank',
  },
  {
    id: '3',
    amount: -9.99,
    merchant: 'Spotify',
    merchantCanonical: 'spotify',
    category: 'subscriptions',
    date: formatDate(1),
    source: 'bank',
    isRecurring: true,
  },
  {
    id: '4',
    amount: -3.80,
    merchant: 'Costa Coffee',
    merchantCanonical: 'costa',
    category: 'food_drink',
    date: formatDate(1),
    source: 'bank',
  },
  {
    id: '5',
    amount: -42.00,
    merchant: 'Shell',
    merchantCanonical: 'shell',
    category: 'transport',
    date: formatDate(1),
    source: 'bank',
  },
  {
    id: '6',
    amount: 2850.00,
    merchant: 'Salary - Acme Inc',
    merchantCanonical: 'acme_salary',
    category: 'income',
    date: formatDate(2),
    source: 'bank',
    isRecurring: true,
  },
  {
    id: '7',
    amount: -15.99,
    merchant: 'Netflix',
    merchantCanonical: 'netflix',
    category: 'subscriptions',
    date: formatDate(3),
    source: 'bank',
    isRecurring: true,
  },
  {
    id: '8',
    amount: -4.20,
    merchant: 'Pret A Manger',
    merchantCanonical: 'pret',
    category: 'food_drink',
    date: formatDate(3),
    source: 'bank',
  },
  {
    id: '9',
    amount: -89.00,
    merchant: 'EE Mobile',
    merchantCanonical: 'ee',
    category: 'bills',
    date: formatDate(4),
    source: 'bank',
    isRecurring: true,
  },
  {
    id: '10',
    amount: -24.99,
    merchant: 'Amazon',
    merchantCanonical: 'amazon',
    category: 'shopping',
    date: formatDate(4),
    source: 'bank',
  },
  {
    id: '11',
    amount: -156.00,
    merchant: 'British Gas',
    merchantCanonical: 'british_gas',
    category: 'bills',
    date: formatDate(5),
    source: 'bank',
    isRecurring: true,
  },
  {
    id: '12',
    amount: -4.80,
    merchant: 'Costa Coffee',
    merchantCanonical: 'costa',
    category: 'food_drink',
    date: formatDate(5),
    source: 'bank',
  },
  {
    id: '13',
    amount: -32.50,
    merchant: 'Deliveroo',
    merchantCanonical: 'deliveroo',
    category: 'food_drink',
    date: formatDate(6),
    source: 'bank',
  },
  {
    id: '14',
    amount: -5.20,
    merchant: 'Pret A Manger',
    merchantCanonical: 'pret',
    category: 'food_drink',
    date: formatDate(6),
    source: 'bank',
  },
  {
    id: '15',
    amount: -750.00,
    merchant: 'Rent - Landlord',
    merchantCanonical: 'rent',
    category: 'bills',
    date: formatDate(7),
    source: 'bank',
    isRecurring: true,
  },
  {
    id: '16',
    amount: -78.45,
    merchant: 'Sainsburys',
    merchantCanonical: 'sainsburys',
    category: 'groceries',
    date: formatDate(7),
    source: 'bank',
  },
  {
    id: '17',
    amount: -9.98,
    merchant: 'Adobe Creative Cloud',
    merchantCanonical: 'adobe',
    category: 'subscriptions',
    date: formatDate(8),
    source: 'bank',
    isRecurring: true,
  },
  {
    id: '18',
    amount: -4.60,
    merchant: 'Costa Coffee',
    merchantCanonical: 'costa',
    category: 'food_drink',
    date: formatDate(9),
    source: 'bank',
  },
  {
    id: '19',
    amount: -18.50,
    merchant: 'Uber',
    merchantCanonical: 'uber',
    category: 'transport',
    date: formatDate(10),
    source: 'bank',
  },
  {
    id: '20',
    amount: -52.00,
    merchant: 'Gymbox',
    merchantCanonical: 'gymbox',
    category: 'health',
    date: formatDate(11),
    source: 'bank',
    isRecurring: true,
  },
];

export const mockRecurringCharges: RecurringCharge[] = [
  {
    id: 'r1',
    merchant: 'Spotify',
    merchantCanonical: 'spotify',
    amount: 9.99,
    cadence: 'monthly',
    nextExpectedDate: futureDate(28),
    confidence: 0.95,
    category: 'subscriptions',
  },
  {
    id: 'r2',
    merchant: 'Netflix',
    merchantCanonical: 'netflix',
    amount: 15.99,
    cadence: 'monthly',
    nextExpectedDate: futureDate(27),
    confidence: 0.92,
    category: 'subscriptions',
  },
  {
    id: 'r3',
    merchant: 'Adobe Creative Cloud',
    merchantCanonical: 'adobe',
    amount: 9.98,
    cadence: 'monthly',
    nextExpectedDate: futureDate(22),
    confidence: 0.88,
    category: 'subscriptions',
    isNew: true,
  },
  {
    id: 'r4',
    merchant: 'EE Mobile',
    merchantCanonical: 'ee',
    amount: 89.00,
    cadence: 'monthly',
    nextExpectedDate: futureDate(26),
    confidence: 0.98,
    category: 'bills',
  },
  {
    id: 'r5',
    merchant: 'British Gas',
    merchantCanonical: 'british_gas',
    amount: 156.00,
    cadence: 'monthly',
    nextExpectedDate: futureDate(25),
    confidence: 0.85,
    category: 'bills',
  },
  {
    id: 'r6',
    merchant: 'Gymbox',
    merchantCanonical: 'gymbox',
    amount: 52.00,
    cadence: 'monthly',
    nextExpectedDate: futureDate(19),
    confidence: 0.90,
    category: 'health',
  },
  {
    id: 'r7',
    merchant: 'Rent',
    merchantCanonical: 'rent',
    amount: 750.00,
    cadence: 'monthly',
    nextExpectedDate: futureDate(23),
    confidence: 0.99,
    category: 'bills',
  },
];

export const mockInsights: Insight[] = [
  {
    id: 'i1',
    type: 'baseline_shift',
    title: 'Food & Drink is up 32%',
    description: "You've spent £46 more than usual this week on food and drinks.",
    amount: 46,
    percentChange: 32,
    category: 'food_drink',
    severity: 'warning',
    createdAt: formatDate(0),
  },
  {
    id: 'i2',
    type: 'new_recurring',
    title: 'New monthly charge detected',
    description: 'Adobe Creative Cloud (£9.98/mo) started charging this month.',
    amount: 9.98,
    merchant: 'Adobe Creative Cloud',
    severity: 'info',
    createdAt: formatDate(1),
  },
  {
    id: 'i3',
    type: 'quiet_leak',
    title: 'Coffee is adding up',
    description: 'Small coffee purchases total ~£112/month across Pret and Costa.',
    amount: 112,
    category: 'food_drink',
    severity: 'info',
    createdAt: formatDate(2),
  },
  {
    id: 'i4',
    type: 'forecast',
    title: '£1,082 in recurring charges coming',
    description: 'Expected in the next 30 days from 7 subscriptions and bills.',
    amount: 1082,
    severity: 'info',
    createdAt: formatDate(0),
  },
];

export const mockAccounts: ConnectedAccount[] = [
  {
    id: 'acc1',
    bankName: 'Monzo',
    accountType: 'current',
    lastFour: '4521',
    balance: 1847.32,
    lastSynced: formatDate(0),
    consentExpiry: futureDate(67),
  },
];

export const getWeeklyTotal = (): number => {
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  
  return mockTransactions
    .filter(t => new Date(t.date) >= weekAgo && t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
};

export const getTodayTotal = (): number => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  
  return mockTransactions
    .filter(t => new Date(t.date) >= todayStart && t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
};

export const getUpcomingRecurringTotal = (): number => {
  return mockRecurringCharges.reduce((sum, r) => sum + r.amount, 0);
};

export const getFinancialStrainIndicators = () => {
  const monthlySpendTrendUp = true;
  
  const frequentOverdraft = false;
  
  const quietLeaksGrowing = mockInsights.some(i => i.type === 'quiet_leak');
  
  const largeAnomalySpends = mockTransactions.some(t => 
    t.amount < -200 && t.category !== 'bills' && !t.isRecurring
  );
  
  return {
    monthlySpendTrendUp,
    frequentOverdraft,
    quietLeaksGrowing,
    largeAnomalySpends,
  };
};

export const getCashFlowEvents = (): CashFlowEvent[] => {
  const events: CashFlowEvent[] = [];
  
  mockRecurringCharges.forEach(charge => {
    events.push({
      id: `cf_${charge.id}`,
      date: charge.nextExpectedDate,
      amount: charge.amount,
      label: charge.merchant,
      type: 'expense',
      isRecurring: true,
    });
  });
  
  const nextPayday = new Date();
  nextPayday.setDate(nextPayday.getDate() + 25);
  events.push({
    id: 'cf_salary',
    date: nextPayday.toISOString(),
    amount: 2850,
    label: 'Salary - Acme Inc',
    type: 'income',
    isRecurring: true,
  });
  
  return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
};

export const getSubscriptionAuditItems = (): SubscriptionAuditItem[] => {
  return mockRecurringCharges
    .filter(c => c.category === 'subscriptions' || c.category === 'health')
    .map(charge => ({
      ...charge,
      annualCost: charge.cadence === 'yearly' ? charge.amount : charge.amount * 12,
      usageFrequency: charge.merchantCanonical === 'adobe' ? 'low' as const : 
                      charge.merchantCanonical === 'gymbox' ? 'medium' as const : 'high' as const,
      lastUsedDate: formatDate(Math.floor(Math.random() * 30)),
    }));
};

export const getSafeToSpend = (balance: number): number => {
  const upcomingTotal = getUpcomingRecurringTotal();
  return balance - upcomingTotal;
};

export const getBreathingSpaceDays = (balance: number): number => {
  const monthlyExpenses = getWeeklyTotal() * 4;
  const dailyExpense = monthlyExpenses / 30;
  return Math.floor(balance / dailyExpense);
};

export const hasRecentIncome = (): boolean => {
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  
  return mockTransactions.some(t => 
    t.category === 'income' && 
    new Date(t.date) >= threeDaysAgo
  );
};

export const getRecentIncomeAmount = (): number => {
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  
  const recentIncome = mockTransactions.find(t => 
    t.category === 'income' && 
    new Date(t.date) >= threeDaysAgo
  );
  
  return recentIncome ? recentIncome.amount : 0;
};
