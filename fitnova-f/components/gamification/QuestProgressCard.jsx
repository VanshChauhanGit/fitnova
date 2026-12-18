import { useEffect, useMemo, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function QuestProgressCard({
  label = 'Quest Progress',
  earnedXp,
  totalXp,
  progressPct,
  rankTitle,
  rankColor = '#2D9CDB',
}) {
  const [progressAnim] = useState(() => new Animated.Value(progressPct));

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progressPct,
      duration: 320,
      useNativeDriver: false,
    }).start();
  }, [progressPct, progressAnim]);

  const animatedWidth = useMemo(
    () =>
      progressAnim.interpolate({
        inputRange: [0, 100],
        outputRange: ['0%', '100%'],
      }),
    [progressAnim]
  );

  const isComplete = progressPct >= 100;
  const barColor = isComplete ? '#10B981' : '#2D9CDB';

  return (
    <View className="rounded-2xl border border-[#2D333B] bg-[#1F2328] p-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#F2C94C]/15 border border-[#F2C94C]/30">
            <Ionicons name="flash" size={18} color="#F2C94C" />
          </View>
          <View className="ml-3">
            <Text className="text-[11px] font-semibold uppercase tracking-wider text-[#9AA0A6]">
              {label}
            </Text>
            <Text className="text-base font-black text-[#E8EAED]">
              {earnedXp}{' '}
              <Text className="text-xs font-bold text-[#9AA0A6]">/ {totalXp} XP</Text>
            </Text>
          </View>
        </View>

        <View className="items-end">
          <Text className="text-lg font-black" style={{ color: barColor }}>
            {progressPct}%
          </Text>
          {rankTitle ? (
            <Text className="text-[11px] font-bold" style={{ color: rankColor }}>
              {rankTitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-[#121417] border border-[#2D333B]">
        <Animated.View
          style={{
            width: animatedWidth,
            height: '100%',
            backgroundColor: barColor,
            borderRadius: 999,
          }}
        />
      </View>
    </View>
  );
}
