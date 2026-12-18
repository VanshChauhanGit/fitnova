import { Text, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';

import { useState } from 'react';
import { useAppTheme } from '../../store/themeStore';

export default function CreateWorkoutScreen() {
  const { colors } = useAppTheme();
  const [name, setName] = useState('');

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ backgroundColor: colors.bg }}>
      <ScrollView
        className="flex-1 px-6 pt-16"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1 }}>
        <Text className="text-3xl font-black" style={{ color: colors.text }}>Create Workout</Text>
        <Text className="text-xs mt-1 mb-6" style={{ color: colors.textMuted }}>
          Create a custom routine template
        </Text>

        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Workout routine name"
          placeholderTextColor={colors.textMuted}
          className="rounded-2xl border p-5 font-bold"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            color: colors.text,
          }}
        />

        <TouchableOpacity className="mt-6 rounded-2xl bg-[#2D9CDB] py-4 shadow-md">
          <Text className="text-center font-black text-[#121417]">Create Routine</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
