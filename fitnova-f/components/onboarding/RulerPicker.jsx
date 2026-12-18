import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const TICK_WIDTH = 10;

export default function RulerPicker({
  label,
  unit,
  min,
  max,
  defaultValue,
  value,
  onChange,
  majorStep = 5,
}) {
  const scrollRef = useRef(null);
  const [rulerWidth, setRulerWidth] = useState(280);
  const isProgrammaticScroll = useRef(false);

  const ticks = useMemo(() => {
    const arr = [];
    for (let v = min; v <= max; v += 1) {
      arr.push(v);
    }
    return arr;
  }, [min, max]);

  const activeValue = value ?? defaultValue;
  const isSet = value !== null && value !== undefined;

  const scrollToValue = (targetVal, animated = true) => {
    const clamped = Math.max(min, Math.min(max, targetVal));
    const offset = (clamped - min) * TICK_WIDTH;
    isProgrammaticScroll.current = true;
    scrollRef.current?.scrollTo({ x: offset, animated });
    setTimeout(() => {
      isProgrammaticScroll.current = false;
    }, 240);
  };

  useEffect(() => {
    if (rulerWidth > 0) {
      scrollToValue(activeValue, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rulerWidth]);

  const handleScrollEnd = (e) => {
    if (isProgrammaticScroll.current) return;
    const x = e.nativeEvent.contentOffset.x;
    const index = Math.round(x / TICK_WIDTH);
    const nextVal = Math.max(min, Math.min(max, min + index));
    if (nextVal !== value) {
      onChange(nextVal);
    }
  };

  const handleStep = (delta) => {
    const base = isSet ? value : defaultValue;
    const nextVal = Math.max(min, Math.min(max, base + delta));
    onChange(nextVal);
    scrollToValue(nextVal, true);
  };

  const horizontalPadding = Math.max(0, rulerWidth / 2 - TICK_WIDTH / 2);

  return (
    <View>
      {/* MINIMALIST HEADER + READOUT */}
      <View className="mb-2.5 flex-row items-center justify-between">
        <Text className="text-xs font-semibold uppercase tracking-widest text-[#8B949E]">
          {label}
        </Text>

        <View className="flex-row items-center">
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => handleStep(-1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="h-7 w-7 items-center justify-center rounded-full bg-white/[0.05]">
            <Ionicons name="remove" size={14} color="#8B949E" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => !isSet && handleStep(0)}
            className="mx-3 min-w-[68px] items-center">
            <Text className="text-base font-extrabold text-[#F4F6F8]">
              {activeValue}{' '}
              <Text className="text-xs font-semibold text-[#8B949E]">{unit}</Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => handleStep(1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="h-7 w-7 items-center justify-center rounded-full bg-white/[0.05]">
            <Ionicons name="add" size={14} color="#8B949E" />
          </TouchableOpacity>
        </View>
      </View>

      {/* SLEEK HAIRLINE RULER */}
      <View
        className={`relative h-14 overflow-hidden rounded-2xl border bg-[#181B20] ${
          isSet ? 'border-[#2D9CDB]/35' : 'border-white/[0.07]'
        }`}
        onLayout={(e) => setRulerWidth(e.nativeEvent.layout.width)}>
        {/* CENTER NEEDLE */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: rulerWidth / 2 - 1,
            top: 6,
            bottom: 0,
            width: 2,
            backgroundColor: isSet ? '#2D9CDB' : '#F4F6F8',
            borderRadius: 2,
            zIndex: 10,
          }}
        />

        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={TICK_WIDTH}
          decelerationRate="fast"
          bounces={false}
          onMomentumScrollEnd={handleScrollEnd}
          onScrollEndDrag={handleScrollEnd}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            alignItems: 'flex-end',
          }}>
          {ticks.map((tickVal) => {
            const isMajor = tickVal % majorStep === 0;
            const isLabel = tickVal % (majorStep * 2) === 0;
            return (
              <View
                key={tickVal}
                style={{
                  width: TICK_WIDTH,
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  height: 54,
                }}>
                {isLabel ? (
                  <Text className="mb-1.5 text-[9px] font-medium text-[#6B7280]" numberOfLines={1}>
                    {tickVal}
                  </Text>
                ) : null}
                <View
                  style={{
                    width: isMajor ? 1.5 : 1,
                    height: isMajor ? 16 : 9,
                    backgroundColor: isMajor ? '#6B7280' : '#2D333B',
                    borderRadius: 1,
                  }}
                />
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}
