import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../store/themeStore';

export default function XpToast({ event, onHide }) {
  const { colors } = useAppTheme();
  const [translateY] = useState(() => new Animated.Value(-24));
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!event) return undefined;

    translateY.setValue(-24);
    opacity.setValue(0);

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 90,
        friction: 10,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: -20,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onHide?.();
      });
    }, 1800);

    return () => clearTimeout(timer);
  }, [event, opacity, translateY, onHide]);

  if (!event) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 52,
        left: 20,
        right: 20,
        zIndex: 50,
        alignItems: 'center',
        opacity,
        transform: [{ translateY }],
      }}>
      <View
        className="flex-row items-center rounded-full border border-[#F2C94C]/50 px-4 py-2 shadow-lg"
        style={{ backgroundColor: colors.surfaceAlt }}>
        <View className="h-6 w-6 items-center justify-center rounded-full bg-[#F2C94C]/20">
          <Ionicons
            name={event.isBadge ? 'trophy' : 'sparkles'}
            size={14}
            color="#F2C94C"
          />
        </View>
        <Text className="ml-2 text-xs font-black text-[#F2C94C]">
          +{event.amount} XP
        </Text>
        {event.reason ? (
          <Text className="ml-1.5 text-xs font-semibold" style={{ color: colors.text }}>
            • {event.reason}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  );
}
