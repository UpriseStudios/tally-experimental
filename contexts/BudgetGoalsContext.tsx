import React, { useState, useEffect, useCallback, useMemo } from 'react';
import createContextHook from '@nkzw/create-context-hook';
import { Goal } from '@/types';
import {
  addGoal as dbAddGoal,
  getActiveGoals as dbGetActiveGoals,
  updateGoalAmount as dbUpdateGoalAmount,
  archiveGoal as dbArchiveGoal,
} from '@/db';

export const [BudgetGoalsProvider, useBudgetGoals] = createContextHook(() => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    setIsLoading(true);
    try {
      const activeGoals = await dbGetActiveGoals();
      setGoals(activeGoals);
    } catch (error) {
      console.error('Failed to load budget goals:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addGoal = useCallback(async (goalData: Omit<Goal, 'id' | 'current_amount' | 'start_date'>) => {
    try {
      const newGoal = await dbAddGoal(goalData);
      setGoals(prev => [newGoal, ...prev]);
      return newGoal;
    } catch (error) {
      console.error('Failed to add budget goal:', error);
      throw error;
    }
  }, []);

  const updateGoalAmount = useCallback(async (id: number, newAmount: number) => {
    try {
      await dbUpdateGoalAmount(id, newAmount);
      setGoals(prev => prev.map(g => g.id === id ? { ...g, current_amount: newAmount } : g));
    } catch (error) {
      console.error('Failed to update goal amount:', error);
      throw error;
    }
  }, []);

  const archiveGoal = useCallback(async (id: number) => {
    try {
      await dbArchiveGoal(id);
      setGoals(prev => prev.filter(g => g.id !== id));
    } catch (error) {
      console.error('Failed to archive goal:', error);
      throw error;
    }
  }, []);

  const totalSaved = useMemo(() => {
    return goals.reduce((sum, goal) => sum + goal.current_amount, 0);
  }, [goals]);

  const totalTarget = useMemo(() => {
    return goals.reduce((sum, goal) => sum + goal.target_amount, 0);
  }, [goals]);

  return {
    goals,
    isLoading,
    addGoal,
    updateGoalAmount,
    archiveGoal,
    totalSaved,
    totalTarget,
    reload: loadGoals,
  };
});
