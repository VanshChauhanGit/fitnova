import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import useAuthStore from '../../store/authStore';
import { useAppTheme } from '../../store/themeStore';

const goalsData = ['Lose Weight', 'Build Muscle', 'Stay Fit', 'Gain Strength'];
const levels = ['Beginner', 'Intermediate', 'Advanced'];

export default function EditProfileScreen({ navigation }) {
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const loading = useAuthStore((state) => state.loading);

  const [name, setName] = useState(user?.name);
  const [username, setUsername] = useState(user?.username);
  const [age, setAge] = useState(String(user?.age || ''));
  const [gender, setGender] = useState(user?.gender || 'male');
  const [height, setHeight] = useState(String(user?.height || ''));
  const [weight, setWeight] = useState(String(user?.weight || ''));
  const [goals, setGoals] = useState(user?.goals || []);
  const [activityLevel, setActivityLevel] = useState(user?.activityLevel || 'Intermediate');
  const [profileImage, setProfileImage] = useState(user?.profileImage);

  const [isPickingImage, setIsPickingImage] = useState(false);

  const openImagePicker = () => {
    if (isPickingImage) return;

    Alert.alert(
      'Update Profile Photo',
      'Select a photo source',
      [
        {
          text: 'Take Photo',
          onPress: async () => {
            setIsPickingImage(true);
            try {
              const perm = await ImagePicker.requestCameraPermissionsAsync();
              if (!perm.granted) {
                Alert.alert('Permission Denied', 'Camera permission is required to take a photo.');
                return;
              }
              const result = await ImagePicker.launchCameraAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.7,
              });

              if (!result.canceled && result.assets?.[0]?.uri) {
                setProfileImage(result.assets[0].uri);
              }
            } catch (err) {
              console.warn('Camera error:', err);
            } finally {
              setIsPickingImage(false);
            }
          },
        },
        {
          text: 'Choose from Library',
          onPress: async () => {
            setIsPickingImage(true);
            try {
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.7,
              });

              if (!result.canceled && result.assets?.[0]?.uri) {
                setProfileImage(result.assets[0].uri);
              }
            } catch (err) {
              console.warn('ImagePicker error:', err);
            } finally {
              setIsPickingImage(false);
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  const toggleGoal = (goal) => {
    if (goals.includes(goal)) {
      setGoals(goals.filter((g) => g !== goal));
      return;
    }

    if (goals.length >= 2) {
      return Alert.alert('Limit Reached', 'Maximum 2 goals allowed');
    }

    setGoals([...goals, goal]);
  };

  const handleUpdate = async () => {
    if (!name || !username || !age || !height || !weight) {
      return Alert.alert('Missing Fields', 'Please fill all fields');
    }

    const res = await updateProfile({
      name,
      username,
      age: Number(age),
      gender,
      height: Number(height),
      weight: Number(weight),
      goals,
      activityLevel,
      profileImage,
    });

    if (!res.success) {
      return Alert.alert('Update Failed', res.message);
    }

    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ backgroundColor: colors.bg }}>
      <ScrollView
        className="flex-1 px-6 pt-16"
        style={{ backgroundColor: colors.bg }}
        keyboardShouldPersistTaps="handled">
      {/* HEADER */}
      <View className="flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="rounded-2xl border p-3 shadow-sm"
          style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text className="text-2xl font-black" style={{ color: colors.text }}>Edit Profile</Text>
        <View className="w-10" />
      </View>

      {/* PROFILE IMAGE PICKER */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={openImagePicker}
        disabled={isPickingImage}
        className="mt-8 items-center">
        <View className="relative">
          <Image
            source={{
              uri:
                profileImage ||
                (gender === 'male'
                  ? 'https://plus.unsplash.com/premium_photo-1739786996060-2769f1ded135?q=80&w=580&auto=format&fit=crop'
                  : 'https://images.unsplash.com/photo-1740252117027-4275d3f84385?w=500&auto=format&fit=crop'),
            }}
            className="h-28 w-28 rounded-full border-4 border-[#2D9CDB]"
          />
          <View
            className="absolute bottom-0 right-0 rounded-full bg-[#2D9CDB] p-2 border-2"
            style={{ borderColor: colors.bg }}>
            {isPickingImage ? (
              <ActivityIndicator size="small" color="#121417" />
            ) : (
              <Ionicons name="camera" size={16} color="#121417" />
            )}
          </View>
        </View>
        <Text className="mt-3 text-xs font-bold uppercase tracking-wider" style={{ color: colors.primary }}>
          {isPickingImage ? 'Loading...' : 'Change Photo'}
        </Text>
      </TouchableOpacity>

      {/* FORM INPUTS */}
      <View className="mt-8 space-y-4">
        <View className="mb-4">
          <Text className="mb-2 text-xs font-semibold" style={{ color: colors.textMuted }}>Full Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Name"
            placeholderTextColor={colors.textMuted}
            className="rounded-2xl border p-4 shadow-sm font-bold"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
              color: colors.text,
            }}
          />
        </View>

        <View className="mb-4">
          <Text className="mb-2 text-xs font-semibold" style={{ color: colors.textMuted }}>Username</Text>
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="Username"
            placeholderTextColor={colors.textMuted}
            className="rounded-2xl border p-4 shadow-sm font-bold"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
              color: colors.text,
            }}
          />
        </View>

        <View className="mb-4 flex-row justify-between">
          <View className="w-[31%]">
            <Text className="mb-2 text-xs font-semibold" style={{ color: colors.textMuted }}>Age</Text>
            <TextInput
              keyboardType="number-pad"
              value={age}
              onChangeText={setAge}
              placeholder="Age"
              placeholderTextColor={colors.textMuted}
              className="rounded-2xl border p-4 text-center shadow-sm font-bold"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                color: colors.text,
              }}
            />
          </View>

          <View className="w-[31%]">
            <Text className="mb-2 text-xs font-semibold" style={{ color: colors.textMuted }}>Height (cm)</Text>
            <TextInput
              keyboardType="number-pad"
              value={height}
              onChangeText={setHeight}
              placeholder="cm"
              placeholderTextColor={colors.textMuted}
              className="rounded-2xl border p-4 text-center shadow-sm font-bold"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                color: colors.text,
              }}
            />
          </View>

          <View className="w-[31%]">
            <Text className="mb-2 text-xs font-semibold" style={{ color: colors.textMuted }}>Weight (kg)</Text>
            <TextInput
              keyboardType="number-pad"
              value={weight}
              onChangeText={setWeight}
              placeholder="kg"
              placeholderTextColor={colors.textMuted}
              className="rounded-2xl border p-4 text-center shadow-sm font-bold"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                color: colors.text,
              }}
            />
          </View>
        </View>
      </View>

      {/* GOALS */}
      <View className="mt-4">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-sm font-bold" style={{ color: colors.text }}>Fitness Goals</Text>
          <Text className="text-xs font-bold" style={{ color: colors.primary }}>{goals.length}/2 selected</Text>
        </View>

        <View className="flex-row flex-wrap justify-between">
          {goalsData.map((goal) => {
            const selected = goals.includes(goal);
            return (
              <TouchableOpacity
                key={goal}
                activeOpacity={0.8}
                onPress={() => toggleGoal(goal)}
                className={`mb-3 w-[48%] rounded-2xl border p-4 ${
                  selected ? 'border-[#2D9CDB] bg-[#2D9CDB]' : 'shadow-sm'
                }`}
                style={
                  !selected
                    ? { backgroundColor: colors.surface, borderColor: colors.borderStrong }
                    : undefined
                }>
                <Text
                  className={`text-center text-xs font-black ${selected ? 'text-[#121417]' : ''}`}
                  style={!selected ? { color: colors.textMuted } : undefined}>
                  {goal}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* SAVE BUTTON */}
      <TouchableOpacity
        activeOpacity={0.85}
        disabled={loading}
        onPress={handleUpdate}
        className="mb-24 mt-8 items-center rounded-2xl bg-[#2D9CDB] py-4 shadow-lg border border-[#2D9CDB]">
        {loading ? (
          <ActivityIndicator color="#121417" />
        ) : (
          <Text className="text-base font-black text-[#121417]">Save Changes</Text>
        )}
      </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
