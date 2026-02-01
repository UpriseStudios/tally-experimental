import React, { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { MoodEntry, MoodLevel, PaydayPlan, PaydayPriority } from '@/types';

const MOOD_ENTRIES_KEY = 'moodEntries';
const PAYDAY_PLANS_KEY = 'paydayPlans';
const LAST_CHECKIN_KEY = 'lastMoodCheckin';
const BILL_REMINDERS_KEY = 'billRemindersEnabled';
const PAYDAY_PROMPT_SHOWN_KEY = 'paydayPromptShownDate';

export const [WellnessProvider, useWellness] = createContextHook(() => {
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>([]);
  const [paydayPlans, setPaydayPlans] = useState<PaydayPlan[]>([]);
  const [billRemindersEnabled, setBillRemindersEnabled] = useState(false);
  const [lastCheckinDate, setLastCheckinDate] = useState<string | null>(null);
  const [lastPaydayPromptDate, setLastPaydayPromptDate] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [moods, plans, reminders, checkin, paydayPrompt] = await Promise.all([
        AsyncStorage.getItem(MOOD_ENTRIES_KEY),
        AsyncStorage.getItem(PAYDAY_PLANS_KEY),
        AsyncStorage.getItem(BILL_REMINDERS_KEY),
        AsyncStorage.getItem(LAST_CHECKIN_KEY),
        AsyncStorage.getItem(PAYDAY_PROMPT_SHOWN_KEY),
      ]);

      if (moods) setMoodEntries(JSON.parse(moods));
      if (plans) setPaydayPlans(JSON.parse(plans));
      if (reminders) setBillRemindersEnabled(JSON.parse(reminders));
      if (checkin) setLastCheckinDate(checkin);
      if (paydayPrompt) setLastPaydayPromptDate(paydayPrompt);
    } catch (error) {
      console.log('WellnessContext load error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addMoodEntry = useCallback(async (mood: MoodLevel, note?: string) => {
    const entry: MoodEntry = {
      id: `mood_${Date.now()}`,
      mood,
      date: new Date().toISOString(),
      note,
    };

    const updated = [entry, ...moodEntries].slice(0, 365);
    setMoodEntries(updated);
    setLastCheckinDate(new Date().toISOString().split('T')[0]);

    try {
      await AsyncStorage.setItem(MOOD_ENTRIES_KEY, JSON.stringify(updated));
      await AsyncStorage.setItem(LAST_CHECKIN_KEY, new Date().toISOString().split('T')[0]);
    } catch (error) {
      console.log('Save mood error:', error);
    }

    return entry;
  }, [moodEntries]);

  const getMoodTrend = useCallback((days: number = 30) => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const recentMoods = moodEntries.filter(e => new Date(e.date) >= cutoff);
    if (recentMoods.length === 0) return null;

    const average = recentMoods.reduce((sum, e) => sum + e.mood, 0) / recentMoods.length;
    return {
      average: Math.round(average * 10) / 10,
      count: recentMoods.length,
      entries: recentMoods,
    };
  }, [moodEntries]);

  const shouldShowCheckin = useCallback(() => {
    if (!lastCheckinDate) return true;
    const today = new Date().toISOString().split('T')[0];
    return lastCheckinDate !== today;
  }, [lastCheckinDate]);

  const savePaydayPlan = useCallback(async (incomeAmount: number, priorities: Omit<PaydayPriority, 'id' | 'completed'>[]) => {
    const plan: PaydayPlan = {
      id: `payday_${Date.now()}`,
      date: new Date().toISOString(),
      incomeAmount,
      priorities: priorities.map((p, i) => ({
        ...p,
        id: `priority_${Date.now()}_${i}`,
        completed: false,
      })),
    };

    const updated = [plan, ...paydayPlans].slice(0, 24);
    setPaydayPlans(updated);
    setLastPaydayPromptDate(new Date().toISOString().split('T')[0]);

    try {
      await AsyncStorage.setItem(PAYDAY_PLANS_KEY, JSON.stringify(updated));
      await AsyncStorage.setItem(PAYDAY_PROMPT_SHOWN_KEY, new Date().toISOString().split('T')[0]);
    } catch (error) {
      console.log('Save payday plan error:', error);
    }

    return plan;
  }, [paydayPlans]);

  const shouldShowPaydayPrompt = useCallback((hasRecentIncome: boolean) => {
    if (!hasRecentIncome) return false;
    if (!lastPaydayPromptDate) return true;
    
    const today = new Date().toISOString().split('T')[0];
    return lastPaydayPromptDate !== today;
  }, [lastPaydayPromptDate]);

  const toggleBillReminders = useCallback(async (enabled: boolean) => {
    setBillRemindersEnabled(enabled);
    try {
      await AsyncStorage.setItem(BILL_REMINDERS_KEY, JSON.stringify(enabled));
    } catch (error) {
      console.log('Save bill reminders error:', error);
    }
  }, []);

  return {
    moodEntries,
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
  };
});
