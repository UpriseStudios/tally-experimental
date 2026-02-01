/**
 * Date formatting and manipulation utilities
 * Handles timezone-aware formatting and relative dates
 */

/**
 * Format a date relative to today (Today, Yesterday, or full date)
 * @param date - Date to format
 * @returns Formatted date string
 * 
 * @example
 * formatRelativeDate(new Date()) // "Today"
 * formatRelativeDate(yesterday) // "Yesterday"
 * formatRelativeDate(lastWeek) // "Monday, 20 January"
 */
export const formatRelativeDate = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(d.getTime())) {
    console.error('Invalid date passed to formatRelativeDate:', date);
    return 'Invalid date';
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dateOnly = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  
  const diffMs = today.getTime() - dateOnly.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays === -1) return 'Tomorrow';
  
  // Within the last 7 days, show day name
  if (diffDays > 0 && diffDays < 7) {
    return d.toLocaleDateString('en-GB', { weekday: 'long' });
  }
  
  // Within the next 7 days, show "Next Monday"
  if (diffDays < 0 && diffDays > -7) {
    return `Next ${d.toLocaleDateString('en-GB', { weekday: 'long' })}`;
  }
  
  // Otherwise show full date
  return d.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: now.getFullYear() !== d.getFullYear() ? 'numeric' : undefined,
  });
};

/**
 * Format date for display in transactions list
 * @param date - Date to format
 * @returns Formatted date string
 */
export const formatTransactionDate = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(d.getTime())) {
    return 'Invalid date';
  }

  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * Get a date N days in the past
 * @param daysAgo - Number of days ago
 * @returns Date object
 */
export const getDaysAgo = (daysAgo: number): Date => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date;
};

/**
 * Get a date N days in the future
 * @param daysAhead - Number of days ahead
 * @returns Date object
 */
export const getDaysAhead = (daysAhead: number): Date => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date;
};

/**
 * Format a date range for display
 * @param startDate - Start date
 * @param endDate - End date
 * @returns Formatted date range string
 * 
 * @example
 * formatDateRange(jan1, jan31) // "1 Jan - 31 Jan 2025"
 */
export const formatDateRange = (
  startDate: Date | string,
  endDate: Date | string
): string => {
  const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
  const end = typeof endDate === 'string' ? new Date(endDate) : endDate;

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return 'Invalid date range';
  }

  const sameMonth = start.getMonth() === end.getMonth();
  const sameYear = start.getFullYear() === end.getFullYear();

  if (sameMonth && sameYear) {
    return `${start.getDate()} - ${end.getDate()} ${start.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`;
  }

  if (sameYear) {
    return `${start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} - ${end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }

  return `${start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} - ${end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
};

/**
 * Get time of day greeting
 * @returns Greeting string
 */
export const getTimeOfDayGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
};

/**
 * Format date for API requests (ISO 8601)
 * @param date - Date to format
 * @returns ISO 8601 formatted string
 */
export const formatDateForAPI = (date: Date | string): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(d.getTime())) {
    throw new Error('Invalid date passed to formatDateForAPI');
  }

  return d.toISOString();
};

/**
 * Check if a date is in the past
 * @param date - Date to check
 * @returns True if date is in the past
 */
export const isPastDate = (date: Date | string): boolean => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.getTime() < Date.now();
};

/**
 * Check if a date is today
 * @param date - Date to check
 * @returns True if date is today
 */
export const isToday = (date: Date | string): boolean => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const today = new Date();
  
  return (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  );
};

/**
 * Get start and end of current month
 * @returns Object with startDate and endDate
 */
export const getCurrentMonthRange = (): { startDate: Date; endDate: Date } => {
  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  
  return { startDate, endDate };
};

/**
 * Get start and end of current week
 * @param startOnMonday - Whether week starts on Monday (default: true)
 * @returns Object with startDate and endDate
 */
export const getCurrentWeekRange = (
  startOnMonday: boolean = true
): { startDate: Date; endDate: Date } => {
  const now = new Date();
  const day = now.getDay();
  
  // Adjust for Monday start (0 = Sunday, 1 = Monday, etc.)
  const daysFromStart = startOnMonday 
    ? (day === 0 ? 6 : day - 1) 
    : day;
  
  const startDate = new Date(now);
  startDate.setDate(now.getDate() - daysFromStart);
  startDate.setHours(0, 0, 0, 0);
  
  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + 6);
  endDate.setHours(23, 59, 59, 999);
  
  return { startDate, endDate };
};
