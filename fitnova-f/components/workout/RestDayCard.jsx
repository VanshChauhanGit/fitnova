import { useEffect, useState } from 'react';
import { Animated, Easing, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../store/themeStore';

const REST_MEMES = [
  'Muscles grow while you aggressively nap, not while you overtrain.',
  'Rest day rule #1: Walking to the fridge counts as active recovery.',
  'Me on rest day: "Pretty sure I lost all my gains in the last 4 hours."',
  'Trying not to "just do a quick arm pump" on rest day is the real PR.',
  'Rest day calories? That’s just glycogen replenishment, bro.',
  'Today’s heavy lift: Lifting the blanket and staying hydrated.',
];

export default function RestDayCard({ dayNumber = 1 }) {
  const { colors } = useAppTheme();
  const [memeOffset, setMemeOffset] = useState(0);
  const [breath] = useState(() => new Animated.Value(0));
  const [zzz1] = useState(() => new Animated.Value(0));
  const [zzz2] = useState(() => new Animated.Value(0));

  const memeIndex = Math.max(0, dayNumber - 1 + memeOffset) % REST_MEMES.length;

  useEffect(() => {
    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const makeZLoop = (anim, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 2400,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );

    const z1Loop = makeZLoop(zzz1, 0);
    const z2Loop = makeZLoop(zzz2, 1100);

    breathLoop.start();
    z1Loop.start();
    z2Loop.start();

    return () => {
      breathLoop.stop();
      z1Loop.stop();
      z2Loop.stop();
    };
  }, [breath, zzz1, zzz2]);

  const auraScale = breath.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.16],
  });

  const auraOpacity = breath.interpolate({
    inputRange: [0, 1],
    outputRange: [0.18, 0.42],
  });

  const z1Style = {
    opacity: zzz1.interpolate({
      inputRange: [0, 0.25, 0.8, 1],
      outputRange: [0, 1, 0.7, 0],
    }),
    transform: [
      {
        translateY: zzz1.interpolate({
          inputRange: [0, 1],
          outputRange: [4, -26],
        }),
      },
      {
        translateX: zzz1.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 8],
        }),
      },
    ],
  };

  const z2Style = {
    opacity: zzz2.interpolate({
      inputRange: [0, 0.25, 0.8, 1],
      outputRange: [0, 0.9, 0.6, 0],
    }),
    transform: [
      {
        translateY: zzz2.interpolate({
          inputRange: [0, 1],
          outputRange: [2, -30],
        }),
      },
      {
        translateX: zzz2.interpolate({
          inputRange: [0, 1],
          outputRange: [2, -6],
        }),
      },
    ],
  };

  return (
    <View className="items-center py-6">
      {/* BREATHING MOON + FLOATING ZZZ */}
      <View className="relative h-24 w-24 items-center justify-center">
        <Animated.View
          style={{
            position: 'absolute',
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: '#2D9CDB',
            opacity: auraOpacity,
            transform: [{ scale: auraScale }],
          }}
        />
        <View
          className="h-16 w-16 items-center justify-center rounded-full border"
          style={{ backgroundColor: colors.bg, borderColor: colors.primaryBorder }}>
          <Ionicons name="moon" size={28} color={colors.primary} />
        </View>

        <Animated.Text
          style={[
            {
              position: 'absolute',
              top: 12,
              right: 12,
              fontSize: 13,
              fontWeight: '900',
              color: '#F2C94C',
            },
            z1Style,
          ]}>
          Z
        </Animated.Text>

        <Animated.Text
          style={[
            {
              position: 'absolute',
              top: 18,
              right: 22,
              fontSize: 10,
              fontWeight: '800',
              color: '#2D9CDB',
            },
            z2Style,
          ]}>
          z
        </Animated.Text>
      </View>

      <Text className="mt-2 text-base font-black" style={{ color: colors.text }}>
        Rest & Recovery Day
      </Text>
      <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
        No exercises scheduled — let your body rebuild.
      </Text>

      {/* GYM REST MEME CARD (TAP FOR NEXT) */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setMemeOffset((prev) => prev + 1)}
        className="mt-4 w-full rounded-xl border px-4 py-3"
        style={{ backgroundColor: colors.bg, borderColor: colors.border }}>
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-[10px] font-bold uppercase tracking-widest text-[#F2C94C]">
            Rest Day Mood
          </Text>
          <Text className="text-[10px] font-medium" style={{ color: colors.textSubtle }}>
            Tap for another
          </Text>
        </View>
        <Text className="text-xs font-semibold leading-5" style={{ color: colors.text }}>
          {REST_MEMES[memeIndex]}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
