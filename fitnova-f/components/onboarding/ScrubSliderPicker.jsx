import { memo, useMemo, useRef, useState } from 'react';
import { PanResponder, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../store/themeStore';

const THUMB_SIZE = 22;

function roundToStep(val, step) {
  const decimals = step < 1 ? 1 : 0;
  const snapped = Math.round(val / step) * step;
  return Number(snapped.toFixed(decimals));
}

const ScrubSliderPicker = memo(function ScrubSliderPicker({
  label,
  unit,
  secondaryText,
  min,
  max,
  step = 1,
  defaultValue,
  value,
  onChange,
}) {
  const { colors } = useAppTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const trackWidthRef = useRef(0);
  const startXRef = useRef(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const activeValue = value ?? defaultValue;
  const isSet = value !== null && value !== undefined;

  const pct = useMemo(() => {
    if (max <= min) return 0;
    return Math.max(0, Math.min(1, (activeValue - min) / (max - min)));
  }, [activeValue, min, max]);

  const commitFromX = (x) => {
    const w = trackWidthRef.current;
    if (w <= 0) return;
    const ratio = Math.max(0, Math.min(1, x / w));
    const raw = min + ratio * (max - min);
    const nextVal = Math.max(min, Math.min(max, roundToStep(raw, step)));
    onChangeRef.current(nextVal);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const x = evt.nativeEvent.locationX;
        startXRef.current = x;
        commitFromX(x);
      },
      onPanResponderMove: (_, gestureState) => {
        commitFromX(startXRef.current + gestureState.dx);
      },
    })
  ).current;

  const handleStep = (delta) => {
    const base = isSet ? value : defaultValue;
    const nextVal = Math.max(min, Math.min(max, roundToStep(base + delta * step, step)));
    onChange(nextVal);
  };

  const formattedValue = step < 1 ? Number(activeValue).toFixed(1) : String(activeValue);

  const fillWidth = trackWidth * pct;
  const thumbLeft = Math.max(
    0,
    Math.min(trackWidth - THUMB_SIZE, fillWidth - THUMB_SIZE / 2)
  );

  return (
    <View
      className="rounded-2xl border p-4"
      style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
      {/* HEADER + READOUT */}
      <View className="flex-row items-center justify-between">
        <View>
          <Text
            className="text-xs font-semibold uppercase tracking-widest"
            style={{ color: colors.textMuted }}>
            {label}
          </Text>
          {secondaryText ? (
            <Text className="mt-0.5 text-[11px] font-medium" style={{ color: colors.textSubtle }}>
              {secondaryText}
            </Text>
          ) : null}
        </View>

        <View className="flex-row items-center">
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => handleStep(-1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="h-8 w-8 items-center justify-center rounded-full border"
            style={{ backgroundColor: colors.surfaceSubtle, borderColor: colors.border }}>
            <Ionicons name="remove" size={15} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => !isSet && handleStep(0)}
            className="mx-3 min-w-[78px] items-center">
            <Text className="text-xl font-black" style={{ color: colors.text }}>
              {formattedValue}{' '}
              <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
                {unit}
              </Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => handleStep(1)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="h-8 w-8 items-center justify-center rounded-full border"
            style={{ backgroundColor: colors.surfaceSubtle, borderColor: colors.border }}>
            <Ionicons name="add" size={15} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* INTERACTIVE SCRUB TRACK */}
      <View
        className="mt-4 h-9 justify-center"
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          trackWidthRef.current = w;
          setTrackWidth(w);
        }}
        {...panResponder.panHandlers}>
        <View
          pointerEvents="none"
          className="h-2 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: colors.surfaceSubtle }}>
          <View
            style={{
              width: `${pct * 100}%`,
              height: '100%',
              backgroundColor: isSet ? colors.primary : colors.textSubtle,
              borderRadius: 999,
            }}
          />
        </View>

        {trackWidth > 0 && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: thumbLeft,
              width: THUMB_SIZE,
              height: THUMB_SIZE,
              borderRadius: THUMB_SIZE / 2,
              backgroundColor: isSet ? colors.primary : colors.text,
              borderWidth: 3,
              borderColor: colors.bg,
              shadowColor: colors.primary,
              shadowOpacity: isSet ? 0.5 : 0,
              shadowRadius: 6,
            }}
          />
        )}
      </View>

      {/* MIN / MAX LABELS */}
      <View className="mt-0.5 flex-row justify-between">
        <Text className="text-[10px] font-medium" style={{ color: colors.textSubtle }}>
          {min} {unit}
        </Text>
        <Text className="text-[10px] font-medium" style={{ color: colors.textSubtle }}>
          {max} {unit}
        </Text>
      </View>
    </View>
  );
});

export default ScrubSliderPicker;
