import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useWorkoutStore from '../store/workoutStore';
import { useAppTheme } from '../store/themeStore';

export default function ActiveSessionFloatingBar({ navigation, bottomOffset = 72 }) {
  const { colors } = useAppTheme();
  const isSessionActive = useWorkoutStore((state) => state.isSessionActive);
  const activeSession = useWorkoutStore((state) => state.activeSession);
  const dismissRestAlarm = useWorkoutStore((state) => state.dismissRestAlarm);

  if (!isSessionActive || !activeSession) {
    return null;
  }

  const formatTime = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const title = activeSession.sessionInfo?.dayTitle || 'Active Workout';
  const elapsed = activeSession.elapsedSeconds || 0;
  const restActive = !!activeSession.restActive;
  const restSeconds = activeSession.restSeconds || 0;
  const restAlarmActive = !!activeSession.restAlarmActive;

  const handlePress = () => {
    if (navigation && typeof navigation.navigate === 'function') {
      navigation.navigate('WorkoutLoggingSession');
    }
  };

  return (
    <View style={{ position: 'absolute', bottom: bottomOffset, left: 16, right: 16, zIndex: 50 }}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={handlePress}
        className={`flex-row items-center justify-between rounded-2xl p-3.5 shadow-xl border ${
          restAlarmActive
            ? 'bg-rose-950/95 border-rose-500/80 shadow-rose-900/50'
            : 'shadow-lg'
        }`}
        style={
          !restAlarmActive
            ? {
                backgroundColor: colors.surfaceAlt,
                borderColor: restActive ? colors.gold : colors.primaryBorder,
              }
            : undefined
        }>
        <View className="flex-row items-center flex-1 mr-2">
          <View className={`rounded-xl p-2 mr-3 ${restAlarmActive ? 'bg-rose-600' : restActive ? 'bg-[#F2C94C]' : 'bg-[#2D9CDB]'}`}>
            <Ionicons name={restAlarmActive ? 'alarm' : 'timer'} size={20} color={restActive && !restAlarmActive ? '#121417' : '#FFFFFF'} />
          </View>

          <View className="flex-1">
            <View className="flex-row items-center">
              <View className={`h-2 w-2 rounded-full mr-1.5 ${restAlarmActive ? 'bg-rose-400' : restActive ? 'bg-[#F2C94C]' : 'bg-[#2D9CDB]'}`} />
              <Text className={`text-[10px] font-extrabold uppercase tracking-wider ${restAlarmActive ? 'text-rose-300' : restActive ? 'text-[#F2C94C]' : 'text-[#2D9CDB]'}`}>
                {restAlarmActive ? '🚨 Rest Time Over!' : restActive ? `Resting: ${formatTime(restSeconds)}` : 'Workout In Progress'}
              </Text>
            </View>
            <Text
              className="text-sm font-black"
              style={{ color: restAlarmActive ? '#FFFFFF' : colors.text }}
              numberOfLines={1}>
              {title}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center space-x-2">
          {restAlarmActive ? (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                dismissRestAlarm();
              }}
              className="rounded-xl bg-rose-600 px-3 py-2 border border-white/30 flex-row items-center shadow-sm">
              <Ionicons name="notifications-off" size={14} color="#FFFFFF" style={{ marginRight: 3 }} />
              <Text className="text-xs font-black text-white uppercase">Stop Alarm</Text>
            </TouchableOpacity>
          ) : (
            <View className="rounded-xl bg-[#2D9CDB]/20 px-2.5 py-1 border border-[#2D9CDB]/30">
              <Text className="text-xs font-mono font-bold" style={{ color: colors.text }}>
                {formatTime(elapsed)}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
}


