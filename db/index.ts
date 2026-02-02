import * as SQLite from 'expo-sqlite';
import { runMigrations } from './migrationRunner';
import { MoodCheckin, PaydayPlan, Transaction } from '@/types';

// --- Database Initialization ---

const db = SQLite.openDatabase('tally.db');

export const initializeDB = async (): Promise<void> => {
  try {
    await runMigrations();
    console.log("Database initialized and migrations are up to date.");
  } catch (error) {
    console.error("Failed to initialize database:", error);
    throw error;
  }
};

// --- Data Access Functions (Repository Pattern) ---

const executeSql = (
  tx: SQLite.SQLTransactionAsync,
  sql: string,
  params: any[] = []
) => {
  return tx.executeSqlAsync(sql, params);
};

// -- Transactions --
export const getTransactions = async (): Promise<Transaction[]> => {
  let transactions: Transaction[] = [];
  await db.readTransactionAsync(async (tx) => {
    const rs = await executeSql(tx, 'SELECT * FROM transactions ORDER BY date DESC;');
    transactions = rs.rows as Transaction[];
  });
  return transactions;
};

export const addTransaction = async (txData: Transaction): Promise<void> => {
  await db.transactionAsync(async (tx) => {
    await executeSql(
      tx,
      'INSERT INTO transactions (id, accountId, amount, date, name, category, isRecurring) VALUES (?, ?, ?, ?, ?, ?, ?);',
      [txData.id, txData.accountId, txData.amount, txData.date, txData.name, txData.category, txData.isRecurring ? 1 : 0]
    );
  });
};

// -- Mood Check-ins --
export const addMoodCheckin = async (mood: number, note?: string): Promise<MoodCheckin> => {
  const date = new Date().toISOString();
  let insertedId: number | undefined;
  await db.transactionAsync(async (tx) => {
    const result = await executeSql(
      tx,
      'INSERT INTO mood_checkins (mood, note, date) VALUES (?, ?, ?);',
      [mood, note, date]
    );
    insertedId = result.insertId;
  });
  return { id: insertedId, mood, note, date };
};

export const getMoodCheckins = async (): Promise<MoodCheckin[]> => {
  let moodCheckins: MoodCheckin[] = [];
  await db.readTransactionAsync(async (tx) => {
    const rs = await executeSql(tx, 'SELECT * FROM mood_checkins ORDER BY date DESC;');
    moodCheckins = rs.rows as MoodCheckin[];
  });
  return moodCheckins;
};

// -- Payday Plans --
export const addPaydayPlan = async (plan: Omit<PaydayPlan, 'id'>): Promise<PaydayPlan> => {
  const newPlan: PaydayPlan = {
    id: `payday_${Date.now()}`,
    ...plan,
    priorities: plan.priorities.map((p, i) => ({ ...p, id: `priority_${Date.now()}_${i}` }))
  }

  await db.transactionAsync(async (tx) => {
    await executeSql(
      tx,
      'INSERT INTO payday_plans (id, date, incomeAmount, priorities) VALUES (?, ?, ?, ?);',
      [newPlan.id, newPlan.date, newPlan.incomeAmount, JSON.stringify(newPlan.priorities)]
    );
  });
  return newPlan;
};

export const getPaydayPlans = async (): Promise<PaydayPlan[]> => {
  let plans: PaydayPlan[] = [];
  await db.readTransactionAsync(async (tx) => {
    const rs = await executeSql(tx, 'SELECT * FROM payday_plans ORDER BY date DESC;');
    // Manually parse the JSON from the priorities column
    plans = rs.rows.map((row: any) => ({
      ...row,
      priorities: JSON.parse(row.priorities),
    }));
  });
  return plans;
};


// -- Settings --
export const getSetting = async (key: string): Promise<string | null> => {
  let value: string | null = null;
  await db.readTransactionAsync(async (tx) => {
    const rs = await executeSql(tx, 'SELECT value FROM settings WHERE key = ?;', [key]);
    if (rs.rows.length > 0) {
      value = rs.rows[0].value;
    }
  });
  return value;
};

export const saveSetting = async (key: string, value: string): Promise<void> => {
  await db.transactionAsync(async (tx) => {
    await executeSql(
      tx,
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?);',
      [key, value]
    );
  });
};


// --- Export all data access functions ---
export * from './goals';
export default db;
