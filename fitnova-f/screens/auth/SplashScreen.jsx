import { View, Text, ActivityIndicator, Image } from 'react-native';
import { useAppTheme } from '../../store/themeStore';

export default function SplashScreen() {
  const { colors } = useAppTheme();

  return (
    <View
      className="flex-1 items-center justify-center px-6"
      style={{ backgroundColor: colors.bg }}>
      {/* BRAND LOGO IMAGE */}
      <View
        className="h-36 w-36 items-center justify-center rounded-2xl border shadow-2xl overflow-hidden"
        style={{ borderColor: colors.borderStrong }}>
        <Image
          source={require('../../assets/logo-icon.png')}
          className="h-full w-full rounded-2xl"
          resizeMode="contain"
        />
      </View>

      {/* APP TITLE */}
      <Text className="mt-6 text-5xl font-black tracking-tight" style={{ color: colors.text }}>
        Fit<Text style={{ color: colors.primary }}>Nova</Text>
      </Text>

      {/* TAGLINE */}
      <View
        className="mt-3 rounded-full border border-[#F2C94C]/30 px-4 py-1.5 shadow-sm"
        style={{ backgroundColor: colors.surfaceAlt }}>
        <Text className="text-xs font-bold uppercase tracking-widest text-[#F2C94C]">
          Train Smarter • Live Better
        </Text>
      </View>

      {/* LOADING INDICATOR */}
      <ActivityIndicator size="large" color={colors.primary} className="mt-14" />
    </View>
  );
}
