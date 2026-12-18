import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { useAppTheme } from '../../store/themeStore';

const ITEM_WIDTH = 56;

const AgeItem = memo(function AgeItem({ ageVal, isSelected, distance, isSet, colors, onPress }) {
  const opacity = isSelected ? 1 : distance === 1 ? 0.55 : distance === 2 ? 0.28 : 0.14;
  const fontSize = isSelected ? 28 : distance === 1 ? 20 : 16;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress(ageVal)}
      style={{
        width: ITEM_WIDTH,
        height: 80,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text
        style={{
          fontSize,
          opacity,
          fontWeight: isSelected ? '800' : '600',
          color: isSelected ? (isSet ? colors.primary : colors.text) : colors.textMuted,
        }}>
        {ageVal}
      </Text>
    </TouchableOpacity>
  );
});

const PremiumAgePicker = memo(function PremiumAgePicker({
  min = 13,
  max = 100,
  defaultValue = 21,
  value,
  onChange,
}) {
  const { colors } = useAppTheme();
  const listRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const isProgrammatic = useRef(false);

  const ages = useMemo(() => {
    const list = [];
    for (let a = min; a <= max; a += 1) {
      list.push(a);
    }
    return list;
  }, [min, max]);

  const activeAge = value ?? defaultValue;
  const isSet = value !== null && value !== undefined;
  const initialIndex = Math.max(0, Math.min(ages.length - 1, activeAge - min));

  const scrollToAge = useCallback(
    (targetAge, animated = true) => {
      const clamped = Math.max(min, Math.min(max, targetAge));
      const offset = (clamped - min) * ITEM_WIDTH;
      isProgrammatic.current = true;
      listRef.current?.scrollToOffset({ offset, animated });
      setTimeout(() => {
        isProgrammatic.current = false;
      }, 220);
    },
    [min, max]
  );

  const handleScrollEnd = useCallback(
    (e) => {
      if (isProgrammatic.current) return;
      const x = e.nativeEvent.contentOffset.x;
      const index = Math.round(x / ITEM_WIDTH);
      const nextAge = Math.max(min, Math.min(max, min + index));
      if (nextAge !== value) {
        onChange(nextAge);
      }
    },
    [min, max, value, onChange]
  );

  const handleTapAge = useCallback(
    (ageVal) => {
      onChange(ageVal);
      scrollToAge(ageVal, true);
    },
    [onChange, scrollToAge]
  );

  const getItemLayout = useCallback(
    (_, index) => ({
      length: ITEM_WIDTH,
      offset: ITEM_WIDTH * index,
      index,
    }),
    []
  );

  const renderItem = useCallback(
    ({ item }) => (
      <AgeItem
        ageVal={item}
        isSelected={item === activeAge}
        distance={Math.abs(item - activeAge)}
        isSet={isSet}
        colors={colors}
        onPress={handleTapAge}
      />
    ),
    [activeAge, isSet, colors, handleTapAge]
  );

  const sidePadding = containerWidth > 0 ? Math.max(0, containerWidth / 2 - ITEM_WIDTH / 2) : 120;

  return (
    <View>
      <View className="mb-3 flex-row items-baseline justify-between">
        <Text
          className="text-xs font-semibold uppercase tracking-widest"
          style={{ color: colors.textMuted }}>
          Age
        </Text>
        <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
          {isSet ? (
            <Text className="text-sm font-bold" style={{ color: colors.text }}>
              {value} yrs
            </Text>
          ) : (
            'Swipe to select'
          )}
        </Text>
      </View>

      <View
        className="relative h-20 justify-center overflow-hidden rounded-2xl border"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
        onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}>
        {containerWidth > 0 && (
          <>
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: containerWidth / 2 - ITEM_WIDTH / 2,
                width: ITEM_WIDTH,
                top: 10,
                bottom: 10,
                borderRadius: 14,
                backgroundColor: isSet ? colors.primarySoft : colors.surfaceSubtle,
                borderWidth: 1,
                borderColor: isSet ? colors.primaryBorder : colors.border,
              }}
            />

            <FlatList
              ref={listRef}
              data={ages}
              keyExtractor={(item) => String(item)}
              renderItem={renderItem}
              getItemLayout={getItemLayout}
              initialScrollIndex={initialIndex}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={ITEM_WIDTH}
              decelerationRate="fast"
              bounces={false}
              initialNumToRender={9}
              maxToRenderPerBatch={9}
              windowSize={5}
              onMomentumScrollEnd={handleScrollEnd}
              onScrollEndDrag={handleScrollEnd}
              contentContainerStyle={{
                paddingHorizontal: sidePadding,
                alignItems: 'center',
              }}
            />
          </>
        )}
      </View>
    </View>
  );
});

export default PremiumAgePicker;
