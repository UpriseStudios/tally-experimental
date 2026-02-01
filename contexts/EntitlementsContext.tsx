import React, { useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';

/**
 * Entitlements model for Tally
 *
 * - hasPro: one-time unlock (non-consumable IAP)
 * - hasBankSync: monthly subscription (auto-renewing)
 *
 * NOTE: This implementation is a local mock so you can wire UI/logic now.
 * Replace purchase/restore implementations with StoreKit / Google Play via
 * expo-iap or react-native-purchases (RevenueCat) once you start TrueLayer work.
 */
const KEY_HAS_PRO = 'entitlement_has_pro_v1';
const KEY_HAS_BANK_SYNC = 'entitlement_has_bank_sync_v1';

/**
 * Entitlement limits configuration
 * Makes it easy to adjust limits without changing business logic
 */
const ENTITLEMENT_LIMITS = {
  FREE: {
    connectedBanks: 0,
    transactionHistory: 90, // days
    insights: false,
    annualWrapped: false,
    subscriptionAudit: false,
  },
  BANK_SYNC_ONLY: {
    connectedBanks: 1,
    transactionHistory: 365,
    insights: true,
    annualWrapped: false,
    subscriptionAudit: false,
  },
  PRO_WITH_BANK_SYNC: {
    connectedBanks: 3,
    transactionHistory: Infinity,
    insights: true,
    annualWrapped: true,
    subscriptionAudit: true,
  },
  PRO_WITHOUT_BANK_SYNC: {
    connectedBanks: 0,
    transactionHistory: 365,
    insights: true,
    annualWrapped: true,
    subscriptionAudit: true,
  },
} as const;

export type Entitlements = {
  hasPro: boolean;
  hasBankSync: boolean;
  isLoading: boolean;

  /** Base Camp users get 1 bank, Pro users get up to 3 when Bank Sync is active. */
  maxConnectedBanks: number;
  
  /** Transaction history retention in days */
  transactionHistoryDays: number;
  
  /** Feature flags */
  canViewInsights: boolean;
  canViewAnnualWrapped: boolean;
  canViewSubscriptionAudit: boolean;

  purchasePro: () => Promise<void>;
  startBankSync: () => Promise<void>;
  cancelBankSync: () => Promise<void>;
  restore: () => Promise<void>;

  /** Dev/testing helpers */
  _setHasPro: (value: boolean) => Promise<void>;
  _setHasBankSync: (value: boolean) => Promise<void>;
};

export const [EntitlementsProvider, useEntitlements] = createContextHook<Entitlements>(() => {
  const [hasPro, setHasPro] = useState(false);
  const [hasBankSync, setHasBankSync] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([
        AsyncStorage.getItem(KEY_HAS_PRO),
        AsyncStorage.getItem(KEY_HAS_BANK_SYNC),
      ]);
      setHasPro(p ? JSON.parse(p) : false);
      setHasBankSync(s ? JSON.parse(s) : false);
    } catch (e) {
      console.log('Entitlements load error:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const persist = async (key: string, value: boolean) => {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  };

  const _setHasPro = useCallback(async (value: boolean) => {
    setHasPro(value);
    await persist(KEY_HAS_PRO, value);
  }, []);

  const _setHasBankSync = useCallback(async (value: boolean) => {
    setHasBankSync(value);
    await persist(KEY_HAS_BANK_SYNC, value);
  }, []);

  /**
   * Mock purchase flow (UI + gating work now).
   * Replace later with real IAP purchase + receipt validation.
   */
  const purchasePro = useCallback(async () => {
    setIsLoading(true);
    await _setHasPro(true);
    setIsLoading(false);
  }, [_setHasPro]);

  /**
   * Mock subscription start. Replace with real subscription purchase.
   */
  const startBankSync = useCallback(async () => {
    await _setHasBankSync(true);
  }, [_setHasBankSync]);

  /**
   * Mock subscription cancel. Replace with real cancellation state sync from store.
   */
  const cancelBankSync = useCallback(async () => {
    await _setHasBankSync(false);
  }, [_setHasBankSync]);

  /**
   * Mock restore: re-load local flags.
   * Replace later with store restore / customer info fetch.
   */
  const restore = useCallback(async () => {
    await load();
  }, [load]);

  // Calculate entitlements based on purchased features
  const getLimits = () => {
    if (hasPro && hasBankSync) {
      return ENTITLEMENT_LIMITS.PRO_WITH_BANK_SYNC;
    }
    if (hasPro && !hasBankSync) {
      return ENTITLEMENT_LIMITS.PRO_WITHOUT_BANK_SYNC;
    }
    if (!hasPro && hasBankSync) {
      return ENTITLEMENT_LIMITS.BANK_SYNC_ONLY;
    }
    return ENTITLEMENT_LIMITS.FREE;
  };

  const limits = getLimits();

  return {
    hasPro,
    hasBankSync,
    isLoading,
    maxConnectedBanks: limits.connectedBanks,
    transactionHistoryDays: limits.transactionHistory,
    canViewInsights: limits.insights,
    canViewAnnualWrapped: limits.annualWrapped,
    canViewSubscriptionAudit: limits.subscriptionAudit,
    purchasePro,
    startBankSync,
    cancelBankSync,
    restore,
    _setHasPro,
    _setHasBankSync,
  };
});
