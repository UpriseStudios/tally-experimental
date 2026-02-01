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
    try {
      // Preferred: encrypted payload
      const encryptedStored = await secureGetJson<ConnectedAccount[]>(STORAGE_KEY);
      if (encryptedStored && Array.isArray(encryptedStored)) {
        setAccounts(encryptedStored);
        return;
      }

      // Migration path: plain JSON from older builds
      const legacyStored = await AsyncStorage.getItem(STORAGE_KEY);
      if (legacyStored) {
        const parsed = JSON.parse(legacyStored);
        setAccounts(parsed);
        await secureSetJson(STORAGE_KEY, parsed);
        await AsyncStorage.removeItem(STORAGE_KEY);
        return;
      }

      // First run
      setAccounts(mockAccounts);
      await secureSetJson(STORAGE_KEY, mockAccounts);
    } catch (error) {
      console.error('Error loading connected accounts:', error);
      setAccounts(mockAccounts);
    } finally {
      setIsLoading(false);
    }
  };

  const addAccount = useCallback(async (account: ConnectedAccount) => {
    try {
      setAccounts(prev => {
        const updated = [...prev, account];
        secureSetJson(STORAGE_KEY, updated).catch(err =>
          console.error('Error persisting account:', err)
        );
        return updated;
      });
      console.log('Account added successfully:', account.bankName);
    } catch (error) {
      console.error('Error adding account:', error);
      throw error; // Re-throw to allow caller to handle
    }
  }, []);

  const removeAccount = useCallback(async (accountId: string) => {
    try {
      setAccounts(prev => {
        const updated = prev.filter(acc => acc.id !== accountId);
        secureSetJson(STORAGE_KEY, updated).catch(err =>
          console.error('Error persisting account removal:', err)
        );
        return updated;
      });
      console.log('Account removed successfully:', accountId);
    } catch (error) {
      console.error('Error removing account:', error);
      throw error;
    }
  }, []);

  const updateAccount = useCallback(async (accountId: string, updates: Partial<ConnectedAccount>) => {
    try {
      setAccounts(prev => {
        const updated = prev.map(acc => 
          acc.id === accountId ? { ...acc, ...updates } : acc
        );
        secureSetJson(STORAGE_KEY, updated).catch(err =>
          console.error('Error persisting account update:', err)
        );
        return updated;
      });
    } catch (error) {
      console.error('Error updating account:', error);
      throw error;
    }
  }, []);

  return {
    accounts,
    isLoading,
    addAccount,
    removeAccount,
    updateAccount,
  };
});
