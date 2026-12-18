import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { useAppTheme } from '../../store/themeStore';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function WelcomeScreen({ navigation }) {
  const { colors, isDark } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Background Image explicitly sized to screen dimensions */}
      <Image
        source={{
          uri: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1200&auto=format&fit=crop',
        }}
        resizeMode="cover"
        style={styles.backgroundImage}
      />

      {/* Overlay with all content anchored at the bottom */}
      <View
        style={[
          styles.overlay,
          {
            backgroundColor: isDark
              ? 'rgba(18, 20, 23, 0.65)'
              : 'rgba(248, 250, 252, 0.78)',
          },
        ]}>
        <Text className="text-5xl font-black tracking-tight" style={{ color: colors.text }}>
          Fit<Text style={{ color: colors.primary }}>Nova</Text>
        </Text>

        <View className="my-2 inline-flex self-start rounded-full bg-[#F2C94C]/15 px-4 py-1.5 border border-[#F2C94C]/30">
          <Text className="text-xs font-bold uppercase tracking-wider text-[#F2C94C]">
            ⚡ Elevate Your Performance
          </Text>
        </View>

        <Text className="mt-3 text-base leading-relaxed" style={{ color: colors.textMuted }}>
          Track workouts, build strength, stay consistent, and transform your fitness goals into real progress.
        </Text>

        {/* LOGIN BUTTON */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Login')}
          className="mt-8 rounded-2xl bg-[#2D9CDB] py-4 shadow-lg shadow-[#2D9CDB]/30 border border-[#2D9CDB]/40">
          <Text className="text-center text-lg font-black tracking-wide text-[#121417]">
            Login
          </Text>
        </TouchableOpacity>

        {/* SIGNUP BUTTON */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Signup')}
          className="mt-4 rounded-2xl border py-4 shadow-sm"
          style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
          <Text
            className="text-center text-lg font-bold tracking-wide"
            style={{ color: colors.text }}>
            Create Account
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 48,
    paddingTop: 48,
  },
});
