export type TransactionSource = 'bank' | 'receipt' | 'manual';

export type TransactionCategory = 
  | 'groceries'
  | 'food_drink'
  | 'transport'
  | 'subscriptions'
  | 'shopping'
  | 'bills'
  | 'entertainment'
  | 'health'
  | 'travel'
  | 'income'
  | 'transfer'
  | 'other';

export interface Transaction {
  id: string;
  amount: number;
  merchant: string;
  merchantCanonical: string;
  category: TransactionCategory;
  date: string;
  source: TransactionSource;
  description?: string;
  receiptImagePath?: string;
  isRecurring?: boolean;
}

export interface RecurringCharge {
  id: string;
  merchant: string;
  merchantCanonical: string;
  amount: number;
  cadence: 'weekly' | 'monthly' | 'yearly';
  nextExpectedDate: string;
  confidence: number;
  category: TransactionCategory;
  isNew?: boolean;
}

export type InsightType = 
  | 'baseline_shift'
  | 'new_recurring'
  | 'quiet_leak'
  | 'anomaly'
  | 'forecast'
  | 'support_nudge';

export interface Insight {
  id: string;
  type: InsightType;
  title: string;
  description: string;
  amount?: number;
  percentChange?: number;
  category?: TransactionCategory;
  merchant?: string;
  severity: 'info' | 'warning' | 'alert';
  createdAt: string;
  dismissed?: boolean;
}

export interface ConnectedAccount {
  id: string;
  bankName: string;
  accountType: 'current' | 'savings' | 'credit';
  lastFour: string;
  balance: number;
  lastSynced: string;
  consentExpiry: string;
}

export interface UserPreferences {
  currency: string;
  smallTransactionThreshold: number;
  weekStartsOn: 'sunday' | 'monday';
  isPro: boolean;
  billRemindersEnabled: boolean;
  billReminderDays: number;
  /** Pro: monthly savings target (0/undefined means not set). */
  monthlySavingsTarget?: number;
}

export type MoodLevel = 1 | 2 | 3 | 4 | 5;

export interface MoodEntry {
  id: string;
  mood: MoodLevel;
  date: string;
  note?: string;
}

export interface PaydayPriority {
  id: string;
  label: string;
  amount?: number;
  completed: boolean;
}

export interface PaydayPlan {
  id: string;
  date: string;
  incomeAmount: number;
  priorities: PaydayPriority[];
}

export interface CashFlowEvent {
  id: string;
  date: string;
  amount: number;
  label: string;
  type: 'income' | 'expense';
  isRecurring: boolean;
}

export interface SubscriptionAuditItem extends RecurringCharge {
  lastUsedDate?: string;
  usageFrequency?: 'high' | 'medium' | 'low' | 'unknown';
  annualCost: number;
}

export interface AnnualSummary {
  year: number;
  totalIncome: number;
  totalSpent: number;
  savedAmount: number;
  topCategories: { category: TransactionCategory; amount: number }[];
  topMerchants: { merchant: string; amount: number; count: number }[];
  monthlyAverageSpend: number;
  biggestSpendMonth: { month: string; amount: number };
  lowestSpendMonth: { month: string; amount: number };
  subscriptionsCancelled: number;
  insightsDismissed: number;
}

export const CATEGORY_CONFIG: Record<TransactionCategory, { label: string; icon: string; color: string }> = {
  groceries: { label: 'Groceries', icon: 'ShoppingCart', color: '#34D399' },
  food_drink: { label: 'Food & Drink', icon: 'Coffee', color: '#FBBF24' },
  transport: { label: 'Transport', icon: 'Car', color: '#60A5FA' },
  subscriptions: { label: 'Subscriptions', icon: 'Repeat', color: '#A78BFA' },
  shopping: { label: 'Shopping', icon: 'ShoppingBag', color: '#F472B6' },
  bills: { label: 'Bills', icon: 'FileText', color: '#F87171' },
  entertainment: { label: 'Entertainment', icon: 'Film', color: '#FB923C' },
  health: { label: 'Health', icon: 'Heart', color: '#F87171' },
  travel: { label: 'Travel', icon: 'Plane', color: '#2DD4BF' },
  income: { label: 'Income', icon: 'TrendingUp', color: '#34D399' },
  transfer: { label: 'Transfer', icon: 'ArrowRightLeft', color: '#9BA1B0' },
  other: { label: 'Other', icon: 'MoreHorizontal', color: '#9BA1B0' },
};
