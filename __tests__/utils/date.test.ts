/**
 * Tests for date utility functions
 */

import {
  formatRelativeDate,
  getDaysAgo,
  getDaysAhead,
  isToday,
  isPastDate,
  getTimeOfDayGreeting,
} from '../../utils/date';

describe('Date Utils', () => {
  describe('formatRelativeDate', () => {
    it('should return "Today" for current date', () => {
      const today = new Date();
      expect(formatRelativeDate(today)).toBe('Today');
    });

    it('should return "Yesterday" for yesterday', () => {
      const yesterday = getDaysAgo(1);
      expect(formatRelativeDate(yesterday)).toBe('Yesterday');
    });

    it('should return "Tomorrow" for tomorrow', () => {
      const tomorrow = getDaysAhead(1);
      expect(formatRelativeDate(tomorrow)).toBe('Tomorrow');
    });

    it('should handle invalid dates', () => {
      expect(formatRelativeDate('invalid')).toBe('Invalid date');
    });

    it('should return day name for dates within last 7 days', () => {
      const threeDaysAgo = getDaysAgo(3);
      const result = formatRelativeDate(threeDaysAgo);
      // Should be a day name like "Monday", "Tuesday", etc.
      expect(result).toMatch(/Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday/);
    });
  });

  describe('getDaysAgo', () => {
    it('should return date N days ago', () => {
      const today = new Date();
      const threeDaysAgo = getDaysAgo(3);
      
      const diffMs = today.getTime() - threeDaysAgo.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      
      expect(diffDays).toBe(3);
    });
  });

  describe('getDaysAhead', () => {
    it('should return date N days ahead', () => {
      const today = new Date();
      const threeDaysAhead = getDaysAhead(3);
      
      const diffMs = threeDaysAhead.getTime() - today.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      
      expect(diffDays).toBe(3);
    });
  });

  describe('isToday', () => {
    it('should return true for today', () => {
      expect(isToday(new Date())).toBe(true);
    });

    it('should return false for yesterday', () => {
      expect(isToday(getDaysAgo(1))).toBe(false);
    });

    it('should return false for tomorrow', () => {
      expect(isToday(getDaysAhead(1))).toBe(false);
    });
  });

  describe('isPastDate', () => {
    it('should return true for past dates', () => {
      const yesterday = getDaysAgo(1);
      expect(isPastDate(yesterday)).toBe(true);
    });

    it('should return false for future dates', () => {
      const tomorrow = getDaysAhead(1);
      expect(isPastDate(tomorrow)).toBe(false);
    });
  });

  describe('getTimeOfDayGreeting', () => {
    it('should return valid greeting', () => {
      const greeting = getTimeOfDayGreeting();
      expect(['morning', 'afternoon', 'evening']).toContain(greeting);
    });
  });
});
