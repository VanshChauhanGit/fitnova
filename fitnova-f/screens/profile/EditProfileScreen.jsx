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
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import useAuthStore from '../../store/authStore';

const goalsData = ['Lose Weight', 'Build Muscle', 'Stay Fit', 'Gain Strength'];
const levels = ['Beginner', 'Intermediate', 'Advanced'];

export default function EditProfileScreen({ navigation }) {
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
    <ScrollView className="flex-1 bg-[#121417] px-6 pt-16">
      {/* HEADER */}
      <View className="flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="rounded-2xl border border-[#2D333B] bg-[#1F2328] p-3 shadow-sm">
          <Ionicons name="arrow-back" size={20} color="#E8EAED" />
        </TouchableOpacity>
        <Text className="text-2xl font-black text-[#E8EAED]">Edit Profile</Text>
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
          <View className="absolute bottom-0 right-0 rounded-full bg-[#2D9CDB] p-2 border-2 border-[#121417]">
            {isPickingImage ? (
              <ActivityIndicator size="small" color="#121417" />
            ) : (
              <Ionicons name="camera" size={16} color="#121417" />
            )}
          </View>
        </View>
        <Text className="mt-3 text-xs font-bold uppercase tracking-wider text-[#2D9CDB]">
          {isPickingImage ? 'Loading...' : 'Change Photo'}
        </Text>
      </TouchableOpacity>

      {/* FORM INPUTS */}
      <View className="mt-8 space-y-4">
        <View className="mb-4">
          <Text className="mb-2 text-xs font-semibold text-[#9AA0A6]">Full Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Name"
            placeholderTextColor="#9AA0A6"
            className="rounded-2xl border border-[#2D333B] bg-[#1F2328] p-4 text-[#E8EAED] shadow-sm font-bold"
          />
        </View>

        <View className="mb-4">
          <Text className="mb-2 text-xs font-semibold text-[#9AA0A6]">Username</Text>
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="Username"
            placeholderTextColor="#9AA0A6"
            className="rounded-2xl border border-[#2D333B] bg-[#1F2328] p-4 text-[#E8EAED] shadow-sm font-bold"
          />
        </View>

        <View className="mb-4 flex-row justify-between">
          <View className="w-[31%]">
            <Text className="mb-2 text-xs font-semibold text-[#9AA0A6]">Age</Text>
            <TextInput
              keyboardType="number-pad"
              value={age}
              onChangeText={setAge}
              placeholder="Age"
              placeholderTextColor="#9AA0A6"
              className="rounded-2xl border border-[#2D333B] bg-[#1F2328] p-4 text-[#E8EAED] text-center shadow-sm font-bold"
            />
          </View>

          <View className="w-[31%]">
            <Text className="mb-2 text-xs font-semibold text-[#9AA0A6]">Height (cm)</Text>
            <TextInput
              keyboardType="number-pad"
              value={height}
              onChangeText={setHeight}
              placeholder="cm"
              placeholderTextColor="#9AA0A6"
              className="rounded-2xl border border-[#2D333B] bg-[#1F2328] p-4 text-[#E8EAED] text-center shadow-sm font-bold"
            />
          </View>

          <View className="w-[31%]">
            <Text className="mb-2 text-xs font-semibold text-[#9AA0A6]">Weight (kg)</Text>
            <TextInput
              keyboardType="number-pad"
              value={weight}
              onChangeText={setWeight}
              placeholder="kg"
              placeholderTextColor="#9AA0A6"
              className="rounded-2xl border border-[#2D333B] bg-[#1F2328] p-4 text-[#E8EAED] text-center shadow-sm font-bold"
            />
          </View>
        </View>
      </View>

      {/* GOALS */}
      <View className="mt-4">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-sm font-bold text-[#E8EAED]">Fitness Goals</Text>
          <Text className="text-xs font-bold text-[#2D9CDB]">{goals.length}/2 selected</Text>
        </View>

        <View className="flex-row flex-wrap justify-between">
          {goalsData.map((goal) => {
            const selected = goals.includes(goal);
            return (
              <TouchableOpacity
                key={goal}
                activeOpacity={0.8}
                onPress={() => toggleGoal(goal)}
                className={`mb-3 w-[48%] rounded-2xl border p-4 ${selected
                  ? 'border-[#2D9CDB] bg-[#2D9CDB]'
                  : 'border-[#2D333B] bg-[#1F2328] shadow-sm'
                  }`}>
                <Text
                  className={`text-center text-xs font-black ${selected ? 'text-[#121417]' : 'text-[#9AA0A6]'
                    }`}>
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
  );
}
