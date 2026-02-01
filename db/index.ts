
import * as SQLite from 'expo-sqlite';

// Define interfaces for our data structures for type safety
export interface Transaction {
  id: string;
  accountId: string;
  amount: number;
  date: string;
  name: string;
  category?: string;
  isRecurring?: boolean;
}

export interface Account {
  id: string;
  name: string;
  mask?: string;
  type?: string;
  balance?: number;
}

export interface MoodCheckin {
  id?: number;
  mood: number;
  note?: string;
  date: string;
}


// Open a database, creating the file if it doesn't exist
const db = SQLite.openDatabase('tally.db');

/**
 * A promise-based wrapper for database transactions to simplify async operations.
 */
const executeSqlAsync = (
  tx: SQLite.SQLTransaction,
  sql: string,
  params: any[] = []
): Promise<SQLite.SQLResultSet> => {
  return new Promise((resolve, reject) => {
    tx.executeSql(
      sql,
      params,
      (_, resultSet) => resolve(resultSet),
      (_, error) => {
        reject(error);
        return false; // Stop the transaction
      }
    );
  });
};


export const initializeDB = () => {
  db.transaction(tx => {
    // Transactions Table
    tx.executeSql(
      `CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY NOT NULL,
        accountId TEXT NOT NULL,
        amount REAL NOT NULL,
        date TEXT NOT NULL,
        name TEXT NOT NULL,
        category TEXT,
        isRecurring BOOLEAN DEFAULT 0,
        FOREIGN KEY (accountId) REFERENCES accounts(id)
      );`
    );
    // Accounts Table
    tx.executeSql(
      `CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        mask TEXT,
        type TEXT,
        balance REAL
      );`
    );
    // Categories Table
    tx.executeSql(
      `CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        color TEXT
      );`
    );
    // Mood Check-ins Table
    tx.executeSql(
      `CREATE TABLE IF NOT EXISTS mood_checkins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        mood INTEGER NOT NULL, -- 1-5 scale
        note TEXT,
        date TEXT NOT NULL
      );`
    );
    // Settings Table
    tx.executeSql(
      `CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );`
    );
    // Seed default settings
    tx.executeSql('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?);', ['isLearningEnabled', 'true']);

    console.log("Database initialized successfully with full schema.");
  }, (error) => {
    console.error("Database initialization failed: ", error);
  });
};

// --- Data Access Functions ---

export const getTransactions = async (): Promise<Transaction[]> => {
  return new Promise((resolve, reject) => {
    db.transaction(async tx => {
      try {
        const rs = await executeSqlAsync(tx, 'SELECT * FROM transactions ORDER BY date DESC;');
        resolve(rs.rows._array);
      } catch (error) {
        reject(error);
      }
    });
  });
};

export const addTransaction = async (txData: Transaction): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.transaction(async tx => {
      try {
        await executeSqlAsync(
          tx,
          'INSERT INTO transactions (id, accountId, amount, date, name, category, isRecurring) VALUES (?, ?, ?, ?, ?, ?, ?);',
          [txData.id, txData.accountId, txData.amount, txData.date, txData.name, txData.category, txData.isRecurring ? 1 : 0]
        );
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  });
};

export const addMoodCheckin = async (mood: number, note?: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const date = new Date().toISOString();
    db.transaction(async tx => {
      try {
        await executeSqlAsync(
          tx,
          'INSERT INTO mood_checkins (mood, note, date) VALUES (?, ?, ?);',
          [mood, note, date]
        );
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  });
};

export const getMoodCheckins = async (): Promise<MoodCheckin[]> => {
  return new Promise((resolve, reject) => {
    db.transaction(async tx => {
      try {
        const rs = await executeSqlAsync(tx, 'SELECT * FROM mood_checkins ORDER BY date DESC;');
        resolve(rs.rows._array);
      } catch (error) {
        reject(error);
      }
    });
  });
};


export default db;
