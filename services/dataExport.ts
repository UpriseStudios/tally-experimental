/**
 * Data Export Service
 * 
 * Privacy-first data export: All exports happen locally.
 * 
 * Formats:
 * - CSV: Spreadsheet-friendly (Excel, Google Sheets)
 * - JSON: Complete backup with full structure
 * 
 * Features:
 * - Date range filtering
 * - Category filtering
 * - Selective data types
 * - Quick presets
 */

import { Transaction, Goal, MoodCheckin } from '@/types';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

export interface ExportOptions {
  format: 'csv' | 'json';
  dateRange?: {
    start: Date;
    end: Date;
  };
  includeTransactions?: boolean;
  includeGoals?: boolean;
  includeMood?: boolean;
  categories?: string[];
}

export interface ExportResult {
  success: boolean;
  filePath?: string;
  error?: string;
}

/**
 * Export data and share
 */
export async function exportAndShare(
  transactions: Transaction[],
  goals: Goal[],
  moodCheckins: MoodCheckin[],
  options: ExportOptions
): Promise<ExportResult> {
  try {
    // Filter data
    let filteredTx = transactions;
    if (options.dateRange) {
      filteredTx = filterByDateRange(transactions, options.dateRange);
    }
    if (options.categories?.length) {
      filteredTx = filteredTx.filter(t => options.categories!.includes(t.category || 'other'));
    }

    // Generate content
    let content: string;
    let filename: string;

    if (options.format === 'csv') {
      content = generateCSV(filteredTx, goals, moodCheckins, options);
      filename = `tally-export-${getDateString()}.csv`;
    } else {
      content = generateJSON(filteredTx, goals, moodCheckins, options);
      filename = `tally-export-${getDateString()}.json`;
    }

    // Write file
    const filePath = `${FileSystem.documentDirectory}${filename}`;
    await FileSystem.writeAsStringAsync(filePath, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    // Share
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(filePath, {
        mimeType: options.format === 'csv' ? 'text/csv' : 'application/json',
        dialogTitle: 'Export Tally Data',
      });
    }

    return { success: true, filePath };
  } catch (error) {
    console.error('Export failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Export failed',
    };
  }
}

/**
 * Generate CSV
 */
function generateCSV(
  transactions: Transaction[],
  goals: Goal[],
  moodCheckins: MoodCheckin[],
  options: ExportOptions
): string {
  const sections: string[] = [];

  if (options.includeTransactions !== false && transactions.length > 0) {
    sections.push('=== TRANSACTIONS ===');
    sections.push('Date,Name,Amount,Category,Type,Recurring');
    transactions.forEach(t => {
      sections.push([
        new Date(t.date).toISOString().split('T')[0],
        escapeCSV(t.name),
        t.amount,
        escapeCSV(t.category || 'other'),
        t.amount >= 0 ? 'income' : 'expense',
        t.isRecurring || t.recurring ? 'yes' : 'no',
      ].join(','));
    });
    sections.push('');
  }

  if (options.includeGoals !== false && goals.length > 0) {
    sections.push('=== GOALS ===');
    sections.push('Name,Target,Current,Deadline,Status');
    goals.forEach(g => {
      sections.push([
        escapeCSV(g.name),
        g.target_amount,
        g.current_amount,
        g.deadline || '',
        g.is_completed ? 'completed' : 'active',
      ].join(','));
    });
    sections.push('');
  }

  if (options.includeMood !== false && moodCheckins.length > 0) {
    sections.push('=== MOOD CHECK-INS ===');
    sections.push('Date,Mood,Note');
    moodCheckins.forEach(m => {
      sections.push([
        new Date(m.date).toISOString().split('T')[0],
        m.mood,
        escapeCSV(m.note || ''),
      ].join(','));
    });
  }

  return sections.join('\n');
}

/**
 * Generate JSON
 */
function generateJSON(
  transactions: Transaction[],
  goals: Goal[],
  moodCheckins: MoodCheckin[],
  options: ExportOptions
): string {
  const data: any = {
    version: '2.0',
    exportDate: new Date().toISOString(),
  };

  if (options.includeTransactions !== false) {
    data.transactions = transactions.map(t => ({
      id: t.id,
      date: t.date,
      name: t.name,
      amount: t.amount,
      category: t.category,
      isRecurring: t.isRecurring || t.recurring,
    }));
  }

  if (options.includeGoals !== false) {
    data.goals = goals.map(g => ({
      id: g.id,
      name: g.name,
      targetAmount: g.target_amount,
      currentAmount: g.current_amount,
      deadline: g.deadline,
      isCompleted: g.is_completed,
    }));
  }

  if (options.includeMood !== false) {
    data.moodCheckins = moodCheckins.map(m => ({
      id: m.id,
      date: m.date,
      mood: m.mood,
      note: m.note,
    }));
  }

  return JSON.stringify(data, null, 2);
}

function filterByDateRange(transactions: Transaction[], range: { start: Date; end: Date }): Transaction[] {
  return transactions.filter(t => {
    const date = new Date(t.date);
    return date >= range.start && date <= range.end;
  });
}

function escapeCSV(value: string): string {
  if (!value) return '';
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function getDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * Quick export presets
 */
export const ExportPresets = {
  fullBackup: (tx: Transaction[], goals: Goal[], mood: MoodCheckin[]) =>
    exportAndShare(tx, goals, mood, { format: 'json' }),
  
  allTransactionsCSV: (tx: Transaction[], goals: Goal[], mood: MoodCheckin[]) =>
    exportAndShare(tx, goals, mood, { format: 'csv', includeGoals: false, includeMood: false }),
  
  last30DaysCSV: (tx: Transaction[], goals: Goal[], mood: MoodCheckin[]) => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);
    return exportAndShare(tx, goals, mood, {
      format: 'csv',
      dateRange: { start, end },
      includeGoals: false,
      includeMood: false,
    });
  },
};

export default { exportAndShare, ExportPresets };
