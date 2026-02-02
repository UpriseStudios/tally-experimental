
import React, { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureGetJson, secureSetJson } from '@/services/secureStorage';
import createContextHook from '@nkzw/create-context-hook';
import { ConnectedAccount } from '@/types';
import { mockAccounts } from '@/mocks/transactions';

const STORAGE_KEY = 'connected_accounts';

export const [ConnectedAccountsProvider, useConnectedAccounts] = createContextHook(() => {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    setIsLoading(true);
    try {
      // 1. Try to load from secure, encrypted storage.
      const encryptedStored = await secureGetJson<ConnectedAccount[]>(STORAGE_KEY);
      if (encryptedStored && Array.isArray(encryptedStored)) {
        setAccounts(encryptedStored);
        return;
      }

      // 2. Migration path: Try to load from legacy, unencrypted storage.
      const legacyStored = await AsyncStorage.getItem(STORAGE_KEY);
      if (legacyStored) {
        const parsed = JSON.parse(legacyStored);
        if (Array.isArray(parsed)) {
          setAccounts(parsed);
          // Securely store the migrated data and remove the old version.
          await secureSetJson(STORAGE_KEY, parsed);
          await AsyncStorage.removeItem(STORAGE_KEY);
          return;
        }
      }

      // 3. First run or no data. Load mocks in dev, empty array in prod.
      if (__DEV__) {
        // If in development, start with mock data for easy testing.
        await secureSetJson(STORAGE_KEY, mockAccounts);
        setAccounts(mockAccounts);
      } else {
        // In production, start with a clean slate.
        setAccounts([]);
      }

    } catch (error) {
      console.error('Error loading connected accounts:', error);
      // Fallback to an empty state in case of any error.
      setAccounts(__DEV__ ? mockAccounts : []);
    } finally {
      setIsLoading(false);
    }
  };

  const addAccount = useCallback(async (account: ConnectedAccount) => {
    try {
      const updatedAccounts = [...accounts, account];
      // Persist first, then update state to guarantee data integrity.
      await secureSetJson(STORAGE_KEY, updatedAccounts);
      setAccounts(updatedAccounts);
      console.log('Account added and persisted:', account.bankName);
    } catch (error) {
      console.error('Error adding account:', error);
      throw error; // Re-throw to allow UI to handle the error
    }
  }, [accounts]);

  const removeAccount = useCallback(async (accountId: string) => {
    try {
      const updatedAccounts = accounts.filter(acc => acc.id !== accountId);
      // Persist first, then update state.
      await secureSetJson(STORAGE_KEY, updatedAccounts);
      setAccounts(updatedAccounts);
      console.log('Account removed and persisted:', accountId);
    } catch (error) {
      console.error('Error removing account:', error);
      throw error;
    }
  }, [accounts]);

  const updateAccount = useCallback(async (accountId: string, updates: Partial<ConnectedAccount>) => {
    try {
      const updatedAccounts = accounts.map(acc =>
        acc.id === accountId ? { ...acc, ...updates } : acc
      );
      // Persist first, then update state.
      await secureSetJson(STORAGE_KEY, updatedAccounts);
      setAccounts(updatedAccounts);
    } catch (error) {
      console.error('Error updating account:', error);
      throw error;
    }
  }, [accounts]);

  return {
    accounts,
    isLoading,
    addAccount,
    removeAccount,
    updateAccount,
    loadAccounts, // Exposing for pull-to-refresh functionality
  };
});
