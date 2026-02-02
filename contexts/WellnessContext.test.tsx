
import { renderHook, act } from '@testing-library/react-hooks';
import { WellnessProvider, useWellness } from './WellnessContext';
import * as db from '@/db';
import { MoodCheckin, PaydayPlan } from '@/types';

// --- Mock the entire @/db module ---
jest.mock('@/db', () => ({
  getMoodCheckins: jest.fn(),
  addMoodCheckin: jest.fn(),
  getPaydayPlans: jest.fn(),
  addPaydayPlan: jest.fn(),
  getSetting: jest.fn(),
  saveSetting: jest.fn(),
}));

// --- Type-safe mock casting ---
const mockedDb = db as jest.Mocked<typeof db>;

const mockMoodCheckins: MoodCheckin[] = [
  { id: 1, date: '2023-10-26T10:00:00.000Z', mood: 4, note: 'Feeling good' },
  { id: 2, date: '2023-10-25T10:00:00.000Z', mood: 2, note: 'Feeling tired' },
];

const mockPaydayPlans: PaydayPlan[] = [
    { id: 1, date: '2023-10-20T10:00:00.000Z', incomeAmount: 2000, priorities: [] },
];

describe('WellnessContext', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
    
    // --- Default Mock Implementations ---
    mockedDb.getMoodCheckins.mockResolvedValue([...mockMoodCheckins]);
    mockedDb.getPaydayPlans.mockResolvedValue([...mockPaydayPlans]);
    mockedDb.getSetting.mockImplementation(async (key) => {
      if (key === 'billRemindersEnabled') return 'true';
      if (key === 'lastMoodCheckinDate') return '2023-10-26';
      if (key === 'paydayPromptShownDate') return '2023-10-20';
      return null;
    });
    mockedDb.addMoodCheckin.mockImplementation(async (mood, note) => {
        const newCheckin: MoodCheckin = { id: Date.now(), date: new Date().toISOString(), mood, note };
        return newCheckin;
    });
    mockedDb.addPaydayPlan.mockImplementation(async (plan) => {
        const newPlan: PaydayPlan = { ...plan, id: Date.now() };
        return newPlan;
    });
     mockedDb.saveSetting.mockResolvedValue();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <WellnessProvider>{children}</WellnessProvider>
  );

  it('should load all data on initial render', async () => {
    const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });

    expect(result.current.isLoading).toBe(true);
    await waitForNextUpdate();

    expect(result.current.isLoading).toBe(false);
    expect(result.current.moodEntries).toEqual(mockMoodCheckins);
    expect(result.current.paydayPlans).toEqual(mockPaydayPlans);
    expect(result.current.billRemindersEnabled).toBe(true);
    expect(result.current.lastCheckinDate).toBe('2023-10-26');
    expect(mockedDb.getMoodCheckins).toHaveBeenCalledTimes(1);
    expect(mockedDb.getPaydayPlans).toHaveBeenCalledTimes(1);
    expect(mockedDb.getSetting).toHaveBeenCalledWith('billRemindersEnabled');
    expect(mockedDb.getSetting).toHaveBeenCalledWith('lastMoodCheckinDate');
  });

  it('should handle errors during initial data load', async () => {
    const error = new Error('Database connection failed');
    mockedDb.getMoodCheckins.mockRejectedValue(error);
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });

    expect(result.current.isLoading).toBe(true);
    await waitForNextUpdate();

    expect(result.current.isLoading).toBe(false);
    expect(result.current.moodEntries).toEqual([]); // State should be empty on error
    expect(consoleErrorSpy).toHaveBeenCalledWith('Failed to load wellness data from database:', error);
    
    consoleErrorSpy.mockRestore();
  });


  it('should add a mood entry and update state', async () => {
    const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
    await waitForNextUpdate(); // Wait for initial load

    const newMood = 5;
    const newNote = 'Feeling fantastic!';

    await act(async () => {
      await result.current.addMoodEntry(newMood, newNote);
    });

    expect(mockedDb.addMoodCheckin).toHaveBeenCalledWith(newMood, newNote);
    expect(result.current.moodEntries.length).toBe(mockMoodCheckins.length + 1);
    expect(result.current.moodEntries[0].mood).toBe(newMood);
    
    const today = new Date().toISOString().split('T')[0];
    expect(mockedDb.saveSetting).toHaveBeenCalledWith('lastMoodCheckinDate', today);
    expect(result.current.lastCheckinDate).toBe(today);
  });

  it('should save a payday plan and update state', async () => {
    const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
    await waitForNextUpdate(); 

    const newPlanData = {
      incomeAmount: 3000,
      priorities: [{ name: 'Savings', amount: 500, type: 'savings' as const }],
    };

    await act(async () => {
      await result.current.savePaydayPlan(newPlanData.incomeAmount, newPlanData.priorities);
    });

    expect(mockedDb.addPaydayPlan).toHaveBeenCalledWith(expect.objectContaining({
      incomeAmount: newPlanData.incomeAmount,
      priorities: newPlanData.priorities,
    }));

    expect(result.current.paydayPlans.length).toBe(mockPaydayPlans.length + 1);
    expect(result.current.paydayPlans[0].incomeAmount).toBe(newPlanData.incomeAmount);
    
    const today = new Date().toISOString().split('T')[0];
    expect(mockedDb.saveSetting).toHaveBeenCalledWith('paydayPromptShownDate', today);
  });


  it('should toggle bill reminders', async () => {
    const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
    await waitForNextUpdate(); 

    expect(result.current.billRemindersEnabled).toBe(true);

    await act(async () => {
      await result.current.toggleBillReminders(false);
    });
    
    expect(mockedDb.saveSetting).toHaveBeenCalledWith('billRemindersEnabled', 'false');
    expect(result.current.billRemindersEnabled).toBe(false);
  });
  
  it('should calculate mood trend correctly', async () => {
    const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
    await waitForNextUpdate();

    const trend = result.current.getMoodTrend;
    expect(trend?.average).toBe(3); // (4+2)/2
    expect(trend?.count).toBe(2);
  });

  it('should return null for mood trend if there are no entries', async () => {
    mockedDb.getMoodCheckins.mockResolvedValue([]);
    const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
    await waitForNextUpdate();

    expect(result.current.moodEntries).toEqual([]);
    expect(result.current.getMoodTrend).toBeNull();
  });

  describe('shouldShowCheckin', () => {
    it('should return false while loading', () => {
      const { result } = renderHook(() => useWellness(), { wrapper });
      expect(result.current.shouldShowCheckin()).toBe(false);
    });

    it('should return true if check-in has never happened', async () => {
      mockedDb.getSetting.mockImplementation(async (key) => {
        if (key === 'lastMoodCheckinDate') return null;
        return 'default';
      });
      const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
      await waitForNextUpdate();
      expect(result.current.shouldShowCheckin()).toBe(true);
    });

    it('should return true if last check-in was on a previous day', async () => {
      mockedDb.getSetting.mockImplementation(async (key) => {
        if (key === 'lastMoodCheckinDate') return '2023-01-01';
        return 'default';
      });
      const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
      await waitForNextUpdate();
      expect(result.current.shouldShowCheckin()).toBe(true);
    });

    it('should return false if last check-in was today', async () => {
      const today = new Date().toISOString().split('T')[0];
      mockedDb.getSetting.mockImplementation(async (key) => {
        if (key === 'lastMoodCheckinDate') return today;
        return 'default';
      });
      const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
      await waitForNextUpdate();
      expect(result.current.shouldShowCheckin()).toBe(false);
    });
  });

  describe('shouldShowPaydayPrompt', () => {
    it('should return false when loading', async () => {
      const { result } = renderHook(() => useWellness(), { wrapper });
      expect(result.current.isLoading).toBe(true);
      expect(result.current.shouldShowPaydayPrompt(true)).toBe(false);
    });

    it('should return false when hasRecentIncome is false', async () => {
      const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
      await waitForNextUpdate();
      expect(result.current.shouldShowPaydayPrompt(false)).toBe(false);
    });

    it('should return true when hasRecentIncome is true and prompt has never been shown', async () => {
      mockedDb.getSetting.mockImplementation(async (key) => {
        if (key === 'paydayPromptShownDate') return null;
        return 'default';
      });
      const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
      await waitForNextUpdate();
      expect(result.current.shouldShowPaydayPrompt(true)).toBe(true);
    });

    it('should return true when hasRecentIncome is true and prompt was shown on a previous day', async () => {
       mockedDb.getSetting.mockImplementation(async (key) => {
        if (key === 'paydayPromptShownDate') return '2023-01-01';
        return 'default';
      });
      const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
      await waitForNextUpdate();
      expect(result.current.shouldShowPaydayPrompt(true)).toBe(true);
    });

    it('should return false when hasRecentIncome is true but prompt was already shown today', async () => {
      const today = new Date().toISOString().split('T')[0];
      mockedDb.getSetting.mockImplementation(async (key) => {
        if (key === 'paydayPromptShownDate') return today;
        return 'default';
      });
      const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
      await waitForNextUpdate();
      expect(result.current.shouldShowPaydayPrompt(true)).toBe(false);
    });
  });
});
