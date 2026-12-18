import { View, Text, TouchableOpacity, Image, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useAuthStore from '../../store/authStore';
import { useAppTheme } from '../../store/themeStore';

const THEME_OPTIONS = [
  { key: 'system', label: 'System', icon: 'phone-portrait-outline' },
  { key: 'dark', label: 'Dark', icon: 'moon-outline' },
  { key: 'light', label: 'Light', icon: 'sunny-outline' },
];

export default function ProfileScreen({ navigation }) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { themeMode, setThemeMode, colors } = useAppTheme();

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out of FitNova?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <ScrollView
      className="flex-1 px-6 pt-16"
      style={{ backgroundColor: colors.bg }}
      showsVerticalScrollIndicator={false}>
      {/* PROFILE HEADER */}
      <View className="items-center">
        <View className="relative">
          <Image
            source={{
              uri:
                user?.profileImage ||
                (user?.gender === 'male'
                  ? 'https://plus.unsplash.com/premium_photo-1739786996060-2769f1ded135?q=80&w=580&auto=format&fit=crop'
                  : 'https://images.unsplash.com/photo-1740252117027-4275d3f84385?w=500&auto=format&fit=crop'),
            }}
            className="h-28 w-28 rounded-full border-4"
            style={{ borderColor: colors.primary }}
          />
          <View
            className="absolute bottom-1 right-1 rounded-full p-1.5 border-2"
            style={{ backgroundColor: colors.primary, borderColor: colors.bg }}>
            <Ionicons name="checkmark-sharp" size={14} color="#121417" />
          </View>
        </View>

        <Text className="mt-4 text-2xl font-black" style={{ color: colors.text }}>
          {user?.name || 'Athlete'}
        </Text>
        <Text className="mt-1 text-sm font-semibold" style={{ color: colors.textMuted }}>
          @{user?.username || 'user'}
        </Text>

        {user?.activityLevel && (
          <View
            className="mt-3 rounded-full px-4 py-1 border"
            style={{ backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }}>
            <Text className="text-xs font-bold uppercase" style={{ color: colors.primary }}>
              {user.activityLevel} Athlete
            </Text>
          </View>
        )}
      </View>

      {/* STATS ROW */}
      <View className="mt-8 flex-row justify-between">
        <View
          className="w-[31%] items-center rounded-2xl border p-4"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <Text className="text-2xl font-black" style={{ color: colors.primary }}>
            {user?.age || '--'}
          </Text>
          <Text className="mt-1 text-xs font-semibold" style={{ color: colors.textMuted }}>
            Age
          </Text>
        </View>

        <View
          className="w-[31%] items-center rounded-2xl border p-4"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <Text className="text-2xl font-black" style={{ color: colors.primary }}>
            {user?.height || '--'} <Text className="text-xs">cm</Text>
          </Text>
          <Text className="mt-1 text-xs font-semibold" style={{ color: colors.textMuted }}>
            Height
          </Text>
        </View>

        <View
          className="w-[31%] items-center rounded-2xl border p-4"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <Text className="text-2xl font-black" style={{ color: colors.gold }}>
            {user?.weight || '--'} <Text className="text-xs">kg</Text>
          </Text>
          <Text className="mt-1 text-xs font-semibold" style={{ color: colors.textMuted }}>
            Weight
          </Text>
        </View>
      </View>

      {/* APPEARANCE / THEME SELECTOR */}
      <View className="mt-8">
        <Text
          className="mb-2.5 text-xs font-semibold uppercase tracking-widest"
          style={{ color: colors.textMuted }}>
          Appearance
        </Text>
        <View
          className="flex-row rounded-2xl border p-1"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          {THEME_OPTIONS.map((opt) => {
            const active = themeMode === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                activeOpacity={0.8}
                onPress={() => setThemeMode(opt.key)}
                className="flex-1 flex-row items-center justify-center rounded-xl py-2.5"
                style={
                  active
                    ? {
                        backgroundColor: colors.primarySoft,
                        borderWidth: 1,
                        borderColor: colors.primaryBorder,
                      }
                    : undefined
                }>
                <Ionicons
                  name={opt.icon}
                  size={14}
                  color={active ? colors.primary : colors.textMuted}
                />
                <Text
                  className="ml-1.5 text-xs font-bold"
                  style={{ color: active ? colors.text : colors.textMuted }}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ACCOUNT & SETTINGS ACTIONS */}
      <View className="mt-7">
        <Text
          className="mb-3 text-xs font-semibold uppercase tracking-widest"
          style={{ color: colors.textMuted }}>
          Account Settings
        </Text>

        {/* Edit Profile */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.navigate('EditProfile')}
          className="mb-3.5 flex-row items-center justify-between rounded-2xl border p-4"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <View className="flex-row items-center flex-1 mr-2">
            <View
              className="h-10 w-10 items-center justify-center rounded-xl border mr-3.5"
              style={{ backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }}>
              <Ionicons name="create-outline" size={20} color={colors.primary} />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold" style={{ color: colors.text }}>
                Edit Profile
              </Text>
              <Text className="text-xs font-medium mt-0.5" style={{ color: colors.textMuted }}>
                Update stats, goals & photo
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleLogout}
          className="mb-3.5 flex-row items-center justify-between rounded-2xl border p-4"
          style={{ backgroundColor: colors.surface, borderColor: 'rgba(239, 68, 68, 0.25)' }}>
          <View className="flex-row items-center flex-1 mr-2">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 border border-red-500/20 mr-3.5">
              <Ionicons name="log-out-outline" size={20} color={colors.danger} />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold" style={{ color: colors.danger }}>
                Log Out
              </Text>
              <Text className="text-xs font-medium mt-0.5" style={{ color: colors.textMuted }}>
                Sign out of your session
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.danger} />
        </TouchableOpacity>
      </View>

      {/* BRAND FOOTER */}
      <View className="items-center justify-center my-6 flex-row gap-2">
        <Image
          source={require('../../assets/logo-icon.png')}
          className="h-6 w-6 rounded-md"
          resizeMode="contain"
        />
        <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
          FitNova • Train Smarter
        </Text>
      </View>

      <View className="h-24" />
    </ScrollView>
  );
}
