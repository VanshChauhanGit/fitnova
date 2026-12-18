import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  TextInput,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { useEffect, useState, useMemo, useCallback, memo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import exerciseAPI from '../../api/exerciseApi';
import { useAppTheme } from '../../store/themeStore';

const bodyParts = [
  'all',
  'chest',
  'back',
  'shoulders',
  'upper arms',
  'lower arms',
  'upper legs',
  'lower legs',
  'waist',
  'cardio',
];

// Memoized Exercise Item to prevent unnecessary re-renders on scroll
const ExerciseCard = memo(({ item, onPress, colors }) => (
  <TouchableOpacity
    activeOpacity={0.8}
    onPress={() => onPress(item)}
    className="mb-4 flex-row items-center rounded-3xl border p-3.5 shadow-sm"
    style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
    {/* GIF THUMBNAIL */}
    <Image
      source={{ uri: item.gifUrl }}
      className="h-24 w-24 rounded-2xl"
      style={{ backgroundColor: colors.surfaceAlt }}
      resizeMode="cover"
    />

    {/* DETAILS */}
    <View className="ml-4 flex-1 justify-center">
      <Text className="text-base font-bold capitalize" style={{ color: colors.text }} numberOfLines={1}>
        {item.name}
      </Text>

      {/* BODY PART & TARGET PILLS */}
      <View className="mt-2 flex-row flex-wrap">
        <View className="mr-2 rounded-lg bg-[#2D9CDB]/15 px-2.5 py-0.5 border border-[#2D9CDB]/30">
          <Text className="text-[10px] font-bold capitalize" style={{ color: colors.primary }}>
            {item.bodyPart}
          </Text>
        </View>

        <View
          className="rounded-lg px-2.5 py-0.5 border"
          style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
          <Text className="text-[10px] font-bold capitalize" style={{ color: colors.text }}>
            {item.target}
          </Text>
        </View>
      </View>

      <Text className="mt-2 text-xs font-medium capitalize" style={{ color: colors.textMuted }}>
        {item.difficulty || 'Intermediate'} • {item.category || 'Strength'}
      </Text>
    </View>

    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} className="mr-2" />
  </TouchableOpacity>
));

export default function WorkoutScreen({ navigation }) {
  const { colors } = useAppTheme();
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedBodyPart, setSelectedBodyPart] = useState('all');

  const fetchExercises = async () => {
    try {
      const res = await exerciseAPI.get('/exercises?limit=500');
      setExercises(res.data || []);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExercises();
  }, []);

  const handleSelectExercise = useCallback(
    (exercise) => {
      navigation?.navigate('ExerciseDetail', { exercise });
    },
    [navigation]
  );

  const filteredExercises = useMemo(() => {
    const searchLower = search.toLowerCase().trim();
    if (!Array.isArray(exercises)) return [];
    return exercises.filter((exercise) => {
      if (!exercise) return false;
      const matchesSearch =
        !searchLower || (exercise.name && exercise.name.toLowerCase().includes(searchLower));
      const itemBodyPart = (exercise.bodyPart || '').toLowerCase();
      const matchesBodyPart =
        selectedBodyPart === 'all'
          ? true
          : itemBodyPart === selectedBodyPart.toLowerCase();
      return matchesSearch && matchesBodyPart;
    });
  }, [exercises, search, selectedBodyPart]);

  const renderItem = useCallback(
    ({ item }) => <ExerciseCard item={item} onPress={handleSelectExercise} colors={colors} />,
    [handleSelectExercise, colors]
  );

  const keyExtractor = useCallback((item) => String(item.id || item._id || item.name), []);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center" style={{ backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ backgroundColor: colors.bg }}>
      <FlatList
        data={filteredExercises}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 64, paddingBottom: 110 }}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        ListHeaderComponent={
          <View className="mb-5">
            {/* TITLE & HEADER */}
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-3xl font-black" style={{ color: colors.text }}>
                  Exercise Library
                </Text>
                <Text className="mt-1 text-xs font-semibold" style={{ color: colors.textMuted }}>
                  {filteredExercises.length} exercises found
                </Text>
              </View>
              <View className="rounded-2xl bg-[#F2C94C]/15 px-3.5 py-1.5 border border-[#F2C94C]/30">
                <Text className="text-xs font-bold uppercase" style={{ color: colors.gold }}>
                  PRO
                </Text>
              </View>
            </View>

            {/* SEARCH BAR */}
            <View
              className="mt-6 flex-row items-center rounded-2xl border px-4 py-1 shadow-sm"
              style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
              <Ionicons name="search-outline" size={20} color={colors.textMuted} />
              <TextInput
                placeholder="Search exercise by name..."
                placeholderTextColor={colors.textMuted}
                value={search}
                onChangeText={setSearch}
                className="flex-1 py-3 text-md ml-3"
                style={{ color: colors.text }}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {/* BODY PART FILTER */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              className="mt-5 flex-row">
              {bodyParts.map((part) => {
                const selected = selectedBodyPart === part;
                return (
                  <TouchableOpacity
                    key={part}
                    activeOpacity={0.8}
                    onPress={() => setSelectedBodyPart(part)}
                    className={`mr-2.5 rounded-2xl px-5 py-2.5 border ${
                      selected ? 'border-[#2D9CDB] bg-[#2D9CDB]' : 'shadow-sm'
                    }`}
                    style={
                      !selected
                        ? { backgroundColor: colors.surface, borderColor: colors.borderStrong }
                        : undefined
                    }>
                    <Text
                      className={`text-xs font-bold capitalize ${
                        selected ? 'text-[#121417] font-black' : ''
                      }`}
                      style={!selected ? { color: colors.text } : undefined}>
                      {part}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <View className="mt-16 items-center">
            <Ionicons name="search-outline" size={48} color={colors.textMuted} />
            <Text className="mt-4 text-base font-semibold" style={{ color: colors.text }}>
              No exercises found
            </Text>
            <Text className="mt-1 text-xs" style={{ color: colors.textMuted }}>
              Try searching for a different term
            </Text>
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
}
