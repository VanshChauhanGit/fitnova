import { View, Text, ScrollView } from 'react-native';
import { useEffect } from 'react';

import useWorkoutStore from '../../store/workoutStore';
import { useAppTheme } from '../../store/themeStore';

export default function WorkoutHistoryScreen() {
  const { colors } = useAppTheme();
  const history = useWorkoutStore((state) => state.workoutHistory);

  console.log(history);

  const fetchWorkoutHistory = useWorkoutStore((state) => state.fetchWorkoutHistory);

  useEffect(() => {
    fetchWorkoutHistory();
  }, []);

  return (
    <ScrollView className="flex-1 px-5 pt-16" style={{ backgroundColor: colors.bg }}>
      <Text className="text-3xl font-black" style={{ color: colors.text }}>Workout History</Text>
      <Text className="text-xs mt-1 mb-4" style={{ color: colors.textMuted }}>
        Past logged workout sessions
      </Text>

      {history.map((workout) => (
        <View
          key={workout._id || workout.id}
          className="mt-3.5 rounded-3xl border p-5 shadow-sm"
          style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
          <Text className="text-lg font-black" style={{ color: colors.text }}>
            {new Date(workout.date || workout.createdAt).toDateString()}
          </Text>

          <Text className="mt-1 text-xs font-semibold" style={{ color: colors.primary }}>
            {workout.exercises?.length || 0} Exercises Logged
          </Text>
        </View>
      ))}

      <View className="h-32" />
    </ScrollView>
  );
}
