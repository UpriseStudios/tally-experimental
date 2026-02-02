
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { MoodCheckin, PaydayPlan, PaydayPriority } from '@/types';
import {
  addMoodCheckin as dbAddMoodCheckin,
  getMoodCheckins as dbGetMoodCheckins,
  addPaydayPlan as dbAddPaydayPlan,
  getPaydayPlans as dbGetPaydayPlans,
  getSetting as dbGetSetting,
  saveSetting as dbSaveSetting,
} from '@/db';

// --- Constants for Database Settings --- 
const LAST_CHECKIN_KEY = 'lastMoodCheckinDate';
const PAYDAY_PROMPT_SHOWN_KEY = 'paydayPromptShownDate';
const BILL_REMINDERS_KEY = 'billRemindersEnabled';

export const [WellnessProvider, useWellness] = createContextHook(() => {
  // State is now for UI and caching, not the source of truth.
  const [moodCheckins, setMoodCheckins] = useState<MoodCheckin[]>([]);
  const [paydayPlans, setPaydayPlans] = useState<PaydayPlan[]>([]);
  const [billRemindersEnabled, setBillRemindersEnabled] = useState(false);
  const [lastCheckinDate, setLastCheckinDate] = useState<string | null>(null);
  const [lastPaydayPromptDate, setLastPaydayPromptDate] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load all data from the database on initial mount.
  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [moods, plans, reminders, checkin, paydayPrompt] = await Promise.all([
        dbGetMoodCheckins(),
        dbGetPaydayPlans(),
        dbGetSetting(BILL_REMINDERS_KEY),
        dbGetSetting(LAST_CHECKIN_KEY),
        dbGetSetting(PAYDAY_PROMPT_SHOWN_KEY),
      ]);

      setMoodCheckins(moods);
      setPaydayPlans(plans);
      setBillRemindersEnabled(reminders === 'true');
      setLastCheckinDate(checkin);
      setLastPaydayPromptDate(paydayPrompt);

    } catch (error) {
      console.error('Failed to load wellness data from database:', error);
      // Handle error appropriately, maybe show an error message to the user
    } finally {
      setIsLoading(false);
    }
  };

  const addMoodEntry = useCallback(async (mood: number, note?: string) => {
    try {
      const newCheckin = await dbAddMoodCheckin(mood, note);
      setMoodCheckins(prev => [newCheckin, ...prev]);

      const today = new Date().toISOString().split('T')[0];
      setLastCheckinDate(today);
      await dbSaveSetting(LAST_CHECKIN_KEY, today);

      return newCheckin;
    } catch (error) {
      console.error("Failed to save mood entry:", error);
      throw error; // Re-throw for UI to handle
    }
  }, []);

  const savePaydayPlan = useCallback(async (incomeAmount: number, priorities: Omit<PaydayPriority, 'id' | 'completed'>[]) => {
    try {
      const planData: Omit<PaydayPlan, 'id'> = {
        date: new Date().toISOString(),
        incomeAmount,
        priorities,
      };
      const newPlan = await dbAddPaydayPlan(planData);
      setPaydayPlans(prev => [newPlan, ...prev]);

      const today = new Date().toISOString().split('T')[0];
      setLastPaydayPromptDate(today);
      await dbSaveSetting(PAYDAY_PROMPT_SHOWN_KEY, today);

      return newPlan;
    } catch (error) {
      console.error("Failed to save payday plan:", error);
      throw error;
    }
  }, []);

  const toggleBillReminders = useCallback(async (enabled: boolean) => {
    try {
      await dbSaveSetting(BILL_REMINDERS_KEY, String(enabled));
      setBillRemindersEnabled(enabled);
    } catch (error) {
      console.error("Failed to save bill reminder setting:", error);
      throw error;
    }
  }, []);

  const getMoodTrend = useMemo(() => {
    // This is now derived from the state, which is a cache of the DB.
    const recentMoods = moodCheckins.slice(0, 30); // Assuming check-ins are sorted by date desc
    if (recentMoods.length === 0) return null;

    const average = recentMoods.reduce((sum, e) => sum + e.mood, 0) / recentMoods.length;
    return {
      average: Math.round(average * 10) / 10,
      count: recentMoods.length,
      entries: recentMoods,
    };
  }, [moodCheckins]);

  const shouldShowCheckin = useCallback(() => {
    if (isLoading) return false; // Don't show while loading
    if (!lastCheckinDate) return true;
    const today = new Date().toISOString().split('T')[0];
    return lastCheckinDate !== today;
  }, [lastCheckinDate, isLoading]);

  const shouldShowPaydayPrompt = useCallback((hasRecentIncome: boolean) => {
    if (isLoading || !hasRecentIncome) return false;
    if (!lastPaydayPromptDate) return true;
    const today = new Date().toISOString().split('T')[0];
    return lastPaydayPromptDate !== today;
  }, [lastPaydayPromptDate, isLoading]);

  return {
    moodEntries: moodCheckins, // Keep original name for compatibility
    paydayPlans,
    billRemindersEnabled,
    isLoading,
    addMoodEntry,
    getMoodTrend,
    shouldShowCheckin,
    savePaydayPlan,
    shouldShowPaydayPrompt,
    toggleBillReminders,
    lastCheckinDate,
    reload: loadAllData, // Expose a reload function
  };
});
