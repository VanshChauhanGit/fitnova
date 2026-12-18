import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const DARK_COLORS = {
  bg: '#121417',
  surface: '#181B20',
  surfaceAlt: '#1F2328',
  surfaceSubtle: 'rgba(255, 255, 255, 0.04)',
  border: 'rgba(255, 255, 255, 0.07)',
  borderStrong: '#2D333B',
  text: '#F4F6F8',
  textMuted: '#8B949E',
  textSubtle: '#6B7280',
  primary: '#2D9CDB',
  primarySoft: 'rgba(45, 156, 219, 0.14)',
  primaryBorder: 'rgba(45, 156, 219, 0.4)',
  gold: '#F2C94C',
  success: '#10B981',
  danger: '#EF4444',
  tabBarBg: '#181B20',
};

export const LIGHT_COLORS = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  surfaceSubtle: 'rgba(15, 23, 42, 0.04)',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  text: '#0F172A',
  textMuted: '#64748B',
  textSubtle: '#94A3B8',
  primary: '#2D9CDB',
  primarySoft: 'rgba(45, 156, 219, 0.12)',
  primaryBorder: 'rgba(45, 156, 219, 0.4)',
  gold: '#D97706',
  success: '#059669',
  danger: '#DC2626',
  tabBarBg: '#FFFFFF',
};

export function resolveThemeMode(themeMode, systemScheme) {
  if (themeMode === 'light' || themeMode === 'dark') {
    return themeMode;
  }
  return systemScheme === 'light' ? 'light' : 'dark';
}

const useThemeStore = create(
  persist(
    (set) => ({
      themeMode: 'system', // 'system' | 'dark' | 'light'
      systemScheme: Appearance.getColorScheme() || 'dark',

      setThemeMode: (mode) => set({ themeMode: mode }),
      setSystemScheme: (scheme) => set({ systemScheme: scheme || 'dark' }),
    }),
    {
      name: 'fitnova-theme',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        themeMode: state.themeMode,
      }),
    }
  )
);

export function useAppTheme() {
  const themeMode = useThemeStore((state) => state.themeMode);
  const systemScheme = useThemeStore((state) => state.systemScheme);
  const setThemeMode = useThemeStore((state) => state.setThemeMode);

  const resolvedTheme = resolveThemeMode(themeMode, systemScheme);
  const isDark = resolvedTheme === 'dark';
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  return {
    themeMode,
    resolvedTheme,
    isDark,
    colors,
    setThemeMode,
  };
}

export default useThemeStore;
