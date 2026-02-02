import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { runSql } from '@/db';
import { Transaction } from '@/types';

interface TransactionsContextType {
  transactions: Transaction[];
  loading: boolean;
}

const TransactionsContext = createContext<TransactionsContextType | undefined>(undefined);

export const useTransactions = () => {
  const context = useContext(TransactionsContext);
  if (!context) {
    throw new Error('useTransactions must be used within a TransactionsProvider');
  }
  return context;
};

export const TransactionsProvider = ({ children }: { children: ReactNode }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      // This assumes a 'transactions' table exists.
      const result = await runSql('SELECT * FROM transactions ORDER BY date DESC;');
      // The result from runSql has rows in _array
      const loadedTransactions = result.rows._array || [];
      setTransactions(loadedTransactions);
    } catch (error) {
      console.error('Failed to load transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, []);

  return (
    <TransactionsContext.Provider value={{ transactions, loading }}>
      {children}
    </TransactionsContext.Provider>
  );
};
