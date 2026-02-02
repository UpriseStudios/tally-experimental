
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
    mockedDb.getMoodCheckins.mockResolvedValue(mockMoodCheckins);
    mockedDb.getPaydayPlans.mockResolvedValue(mockPaydayPlans);
    mockedDb.getSetting.mockImplementation(async (key) => {
      if (key === 'billRemindersEnabled') return 'true';
      if (key === 'lastMoodCheckinDate') return '2023-10-26';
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

  it('should toggle bill reminders', async () => {
    const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
    await waitForNextUpdate(); // Wait for initial load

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

  it('should correctly determine if check-in should be shown', async () => {
    const { result, waitForNextUpdate } = renderHook(() => useWellness(), { wrapper });
    
    // Initially loading, should be false
    expect(result.current.shouldShowCheckin()).toBe(false);
    
    await waitForNextUpdate();
    
    // lastCheckinDate is not today, so should be true
    mockedDb.getSetting.mockResolvedValueOnce('2023-01-01'); // for lastMoodCheckinDate
    
    act(() => {
        result.current.reload();
    });
    await waitForNextUpdate();
    
    expect(result.current.shouldShowCheckin()).toBe(true);
    
    // lastCheckinDate is today, so should be false
    const today = new Date().toISOString().split('T')[0];
    mockedDb.getSetting.mockResolvedValueOnce(today); // for lastMoodCheckinDate
    
    act(() => {
        result.current.reload();
    });
    await waitForNextUpdate();

    expect(result.current.shouldShowCheckin()).toBe(false);
  });

});
