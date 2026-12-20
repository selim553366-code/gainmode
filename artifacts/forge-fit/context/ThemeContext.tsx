import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { useColorScheme } from 'react-native';
import { setWinterEnabled } from '@/lib/season';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

type ThemeContextValue = {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
  /** The winter look (snow, lights, Santa's gift) can be turned off in Settings. */
  winterMode: boolean;
  setWinterMode: (enabled: boolean) => void;
};

const STORAGE_KEY = 'gainmode-theme-preference';
const WINTER_KEY = 'gainmode-winter-mode';
const ThemeContext = React.createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = React.useState<ThemePreference>('system');
  const [winterMode, setWinterModeState] = React.useState(true);

  React.useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored === 'system' || stored === 'light' || stored === 'dark') setPreferenceState(stored);
      })
      .catch(() => undefined);
    AsyncStorage.getItem(WINTER_KEY)
      .then((stored) => { if (stored === 'off') setWinterModeState(false); })
      .catch(() => undefined);
  }, []);

  const setPreference = React.useCallback((nextPreference: ThemePreference) => {
    setPreferenceState(nextPreference);
    AsyncStorage.setItem(STORAGE_KEY, nextPreference).catch(() => undefined);
  }, []);

  const setWinterMode = React.useCallback((enabled: boolean) => {
    setWinterModeState(enabled);
    AsyncStorage.setItem(WINTER_KEY, enabled ? 'on' : 'off').catch(() => undefined);
  }, []);
  // Set before the children render, so every screen reads the same choice.
  setWinterEnabled(winterMode);

  const resolvedTheme: ResolvedTheme = preference === 'system'
    ? (systemScheme === 'dark' ? 'dark' : 'light')
    : preference;

  const value = React.useMemo(
    () => ({ preference, resolvedTheme, setPreference, winterMode, setWinterMode }),
    [preference, resolvedTheme, setPreference, winterMode, setWinterMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = React.useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}