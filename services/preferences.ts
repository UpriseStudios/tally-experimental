import AsyncStorage from '@react-native-async-storage/async-storage';

// Lightweight, local-only user preferences.
// (Deliberately NOT SecureStore: these are not secrets.)

export type BreathingSpaceMode = 'all' | 'essential';

export interface UserPreferences {
  breathingSpaceMode: BreathingSpaceMode;
  /** Pro preference: monthly savings target in user's currency (e.g., GBP). 0 = not set. */
  monthlySavingsTarget?: number;
}

const KEY = 'tally:userPreferences:v1';

const DEFAULTS: UserPreferences = {
  breathingSpaceMode: 'all',
  monthlySavingsTarget: 0,
};

export async function getPreferences(): Promise<UserPreferences> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULTS,
      ...parsed,
    };
  } catch {
    return DEFAULTS;
  }
}

export async function setPreferences(next: Partial<UserPreferences>): Promise<UserPreferences> {
  const current = await getPreferences();
  const merged = { ...current, ...next };
  await AsyncStorage.setItem(KEY, JSON.stringify(merged));
  return merged;
}

export async function setBreathingSpaceMode(mode: BreathingSpaceMode) {
  return setPreferences({ breathingSpaceMode: mode });
}

export async function setMonthlySavingsTarget(amount: number) {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
  return setPreferences({ monthlySavingsTarget: safe });
}
