import 'react-native-gesture-handler';
import { useEffect } from 'react';
import { Appearance, LogBox } from 'react-native';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colorScheme } from 'nativewind';
import RootNavigator from './navigation/RootNavigator';
import useThemeStore, { useAppTheme } from './store/themeStore';
import './global.css';

LogBox.ignoreLogs(['ImageBackground is deprecated']);

export default function App() {
  const setSystemScheme = useThemeStore((state) => state.setSystemScheme);
  const { themeMode, isDark, colors } = useAppTheme();

  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme: nextScheme }) => {
      setSystemScheme(nextScheme || 'dark');
    });
    return () => subscription.remove();
  }, [setSystemScheme]);

  useEffect(() => {
    try {
      colorScheme.set(themeMode);
    } catch {
      // Ignore if colorScheme setter is unavailable on web/platform
    }
  }, [themeMode]);

  const navTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: colors.bg,
          card: colors.surface,
          text: colors.text,
          border: colors.borderStrong,
          primary: colors.primary,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.bg,
          card: colors.surface,
          text: colors.text,
          border: colors.borderStrong,
          primary: colors.primary,
        },
      };

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={navTheme}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <RootNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
