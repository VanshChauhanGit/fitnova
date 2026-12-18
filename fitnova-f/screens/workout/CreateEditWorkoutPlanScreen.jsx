import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  ScrollView,
  Alert,
  Switch,
  Modal,
  Animated,
  PanResponder,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import exerciseAPI from '../../api/exerciseApi';
import useWorkoutPlanStore, { PRESET_SPLITS } from '../../store/workoutPlanStore';
import RestDayCard from '../../components/workout/RestDayCard';
import { useAppTheme } from '../../store/themeStore';

const MUSCLE_GROUPS = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Quads',
  'Hamstrings',
  'Calves',
  'Glutes',
  'Abs',
  'Forearms',
  'Cardio',
];

const SPLIT_OPTIONS = [
  { label: '4 Days', value: 4 },
  { label: '6 Days', value: 6 },
  { label: '7 Days', value: 7 },
];

const GOALS = ['Build Muscle', 'Gain Strength', 'Fat Loss'];
const REPS_PRESETS = ['6-8', '8-10', '10-12', '12-15', '15-20'];

const EXERCISE_SUGGESTIONS = {
  Chest: ['Barbell Bench Press', 'Incline Dumbbell Press', 'Cable Chest Flyes', 'Dips'],
  Back: ['Lat Pulldown', 'Barbell Bent Over Row', 'Seated Cable Row', 'Pull-Ups'],
  Shoulders: ['Overhead Dumbbell Press', 'Lateral Raises', 'Face Pulls', 'Rear Delt Flyes'],
  Biceps: ['Barbell Bicep Curl', 'Incline Dumbbell Curl', 'Hammer Curls', 'Preacher Curl'],
  Triceps: ['Triceps Rope Pushdown', 'Skull Crushers', 'Overhead Cable Extension', 'Close-Grip Bench'],
  Quads: ['Barbell Back Squat', 'Leg Press', 'Bulgarian Split Squat', 'Leg Extension'],
  Hamstrings: ['Romanian Deadlift', 'Lying Leg Curl', 'Seated Leg Curl', 'Stiff-Leg Deadlift'],
  Calves: ['Standing Calf Raise', 'Seated Calf Raise', 'Donkey Calf Raise'],
  Glutes: ['Hip Thrust', 'Walking Lunges', 'Cable Kickback', 'Sumo Squat'],
  Abs: ['Hanging Leg Raise', 'Cable Crunch', 'Ab Wheel Rollout', 'Plank'],
  Forearms: ['Wrist Curl', 'Reverse Barbell Curl', 'Farmer Carry'],
  Cardio: ['Incline Treadmill Walk', 'Rowing Machine', 'Assault Bike', 'Stairmaster'],
};

const MUSCLE_API_KEYWORDS = {
  Chest: ['chest', 'pectorals'],
  Back: ['back', 'lats', 'upper back', 'traps'],
  Shoulders: ['shoulders', 'delts'],
  Biceps: ['biceps', 'upper arms'],
  Triceps: ['triceps', 'upper arms'],
  Quads: ['quads', 'upper legs'],
  Hamstrings: ['hamstrings', 'upper legs'],
  Calves: ['calves', 'lower legs'],
  Glutes: ['glutes', 'upper legs'],
  Abs: ['abs', 'waist'],
  Forearms: ['forearms', 'lower arms'],
  Cardio: ['cardio', 'cardiovascular'],
};

function generateInitialDays(count) {
  const list = [];
  for (let i = 1; i <= count; i++) {
    let isRest = false;
    let title = `Day ${i} Workout`;
    let muscles = ['Chest', 'Triceps'];

    if (count === 6) {
      if (i === 1) { title = 'Push A (Chest Focus)'; muscles = ['Chest', 'Shoulders', 'Triceps']; }
      else if (i === 2) { title = 'Pull A (Back Focus)'; muscles = ['Back', 'Biceps']; }
      else if (i === 3) { title = 'Legs A (Quads & Calves)'; muscles = ['Quads', 'Calves']; }
      else if (i === 4) { title = 'Push B (Shoulder Focus)'; muscles = ['Shoulders', 'Chest', 'Triceps']; }
      else if (i === 5) { title = 'Pull B (Lat Width & Biceps)'; muscles = ['Back', 'Biceps']; }
      else if (i === 6) { title = 'Legs B (Hamstrings & Abs)'; muscles = ['Hamstrings', 'Abs']; }
    } else if (count === 4) {
      if (i === 1) { title = 'Upper Body A'; muscles = ['Chest', 'Back', 'Arms']; }
      else if (i === 2) { title = 'Lower Body A'; muscles = ['Quads', 'Hamstrings']; }
      else if (i === 3) { title = 'Upper Body B'; muscles = ['Shoulders', 'Back', 'Triceps']; }
      else if (i === 4) { title = 'Lower Body B'; muscles = ['Hamstrings', 'Glutes', 'Abs']; }
    } else if (count === 7) {
      if (i === 7) { title = 'Rest & Recovery Day'; isRest = true; muscles = ['Rest']; }
    }

    list.push({
      dayNumber: i,
      title,
      isRestDay: isRest,
      targetMuscles: muscles,
      exercises: [],
    });
  }
  return list;
}

export default function CreateEditWorkoutPlanScreen({ route, navigation }) {
  const { colors } = useAppTheme();
  const editPlan = route?.params?.plan || null;
  const createPlanStore = useWorkoutPlanStore((state) => state.createPlan);
  const updatePlanStore = useWorkoutPlanStore((state) => state.updatePlan);

  const [section, setSection] = useState('setup'); // 'setup' | 'days'
  const [name, setName] = useState(editPlan?.name || '');
  const [description, setDescription] = useState(editPlan?.description || '');
  const [goal, setGoal] = useState(editPlan?.goal || 'Build Muscle');
  const [isActive, setIsActive] = useState(editPlan?.isActive ?? true);
  const [days, setDays] = useState(editPlan?.days || generateInitialDays(6));

  const [activeDayTab, setActiveDayTab] = useState(1);
  const [isExerciseModalOpen, setIsExerciseModalOpen] = useState(false);

  // New exercise form states
  const [exName, setExName] = useState('');
  const [exBodyPart, setExBodyPart] = useState('Chest');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('10-12');
  const [exRest, setExRest] = useState('60');
  const [exNotes, setExNotes] = useState('');

  const [apiExercises, setApiExercises] = useState([]);
  const [loadingApiExercises, setLoadingApiExercises] = useState(false);

  useEffect(() => {
    if (!isExerciseModalOpen || apiExercises.length > 0) return;

    let cancelled = false;
    const loadLibrary = async () => {
      setLoadingApiExercises(true);
      try {
        const res = await exerciseAPI.get('/exercises?limit=500');
        if (!cancelled && Array.isArray(res.data)) {
          setApiExercises(res.data);
        }
      } catch (err) {
        console.log('Exercise API fetch warning:', err?.message || err);
      } finally {
        if (!cancelled) setLoadingApiExercises(false);
      }
    };

    loadLibrary();
    return () => {
      cancelled = true;
    };
  }, [isExerciseModalOpen, apiExercises.length]);

  const liveSuggestions = useMemo(() => {
    const query = exName.trim().toLowerCase();

    if (apiExercises.length > 0) {
      const keywords = MUSCLE_API_KEYWORDS[exBodyPart] || [exBodyPart.toLowerCase()];
      const matches = apiExercises.filter((item) => {
        if (!item?.name) return false;
        const nameLower = item.name.toLowerCase();
        const bodyLower = (item.bodyPart || '').toLowerCase();
        const targetLower = (item.target || '').toLowerCase();

        if (query.length > 0) {
          return (
            nameLower.includes(query) ||
            targetLower.includes(query) ||
            bodyLower.includes(query)
          );
        }

        return keywords.some((kw) => targetLower.includes(kw) || bodyLower.includes(kw));
      });

      return matches.slice(0, 12).map((item) => ({
        id: item.id || item._id || item.name,
        name: item.name,
        meta: item.target || item.bodyPart || exBodyPart,
      }));
    }

    const fallback = EXERCISE_SUGGESTIONS[exBodyPart] || [];
    return fallback
      .filter((s) => !query || s.toLowerCase().includes(query))
      .map((s) => ({ id: s, name: s, meta: exBodyPart }));
  }, [apiExercises, exName, exBodyPart]);

  const [modalTranslateY] = useState(() => new Animated.Value(0));

  const openExerciseModal = () => {
    modalTranslateY.setValue(0);
    setIsExerciseModalOpen(true);
  };

  const closeExerciseModal = () => {
    setIsExerciseModalOpen(false);
  };

  const [sheetPanResponder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 4,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          modalTranslateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 80 || gestureState.vy > 0.6) {
          Animated.timing(modalTranslateY, {
            toValue: 600,
            duration: 160,
            useNativeDriver: true,
          }).start(() => {
            setIsExerciseModalOpen(false);
          });
        } else {
          Animated.spring(modalTranslateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  );

  const handleSplitCountChange = (count) => {
    if (days.length === count) return;
    if (days.length > count) {
      Alert.alert(
        'Change Split Length',
        `Trim to ${count} days? The last ${days.length - count} day(s) will be removed.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Trim',
            onPress: () => {
              setDays(days.slice(0, count));
              if (activeDayTab > count) setActiveDayTab(count);
            },
          },
        ]
      );
    } else {
      const newDays = [...days];
      for (let i = days.length + 1; i <= count; i++) {
        newDays.push({
          dayNumber: i,
          title: i === 7 ? 'Rest & Recovery' : `Day ${i} Workout`,
          isRestDay: i === 7,
          targetMuscles: ['General'],
          exercises: [],
        });
      }
      setDays(newDays);
    }
  };

  const loadPresetTemplate = (presetId) => {
    const preset = PRESET_SPLITS.find((p) => p.id === presetId);
    if (!preset) return;
    setName(preset.name);
    setDescription(preset.description);
    setGoal(preset.goal);
    setDays(JSON.parse(JSON.stringify(preset.days)));
    setActiveDayTab(1);
  };

  const currentDayObj = days.find((d) => d.dayNumber === activeDayTab) || days[0];

  const hasPlanTitle = name.trim().length > 0;
  const hasAtLeastOneExercise = days.some(
    (d) => !d.isRestDay && Array.isArray(d.exercises) && d.exercises.length > 0
  );
  const allDaysHaveTitles = days.every((d) => d.title && d.title.trim().length > 0);
  const canSave = hasPlanTitle && hasAtLeastOneExercise && allDaysHaveTitles;

  const updateCurrentDay = (updatedFields) => {
    setDays(days.map((d) => (d.dayNumber === activeDayTab ? { ...d, ...updatedFields } : d)));
  };

  const handleAddExercise = () => {
    if (!exName.trim()) {
      Alert.alert('Required', 'Please enter an exercise name.');
      return;
    }

    const newEx = {
      exerciseId: 'ex-' + Date.now(),
      name: exName.trim(),
      bodyPart: exBodyPart,
      sets: parseInt(exSets, 10) || 3,
      reps: exReps || '10-12',
      restTime: parseInt(exRest, 10) || 60,
      notes: exNotes,
    };

    updateCurrentDay({ exercises: [...(currentDayObj.exercises || []), newEx] });
    setExName('');
    setExNotes('');
    setIsExerciseModalOpen(false);
  };

  const handleDeleteExercise = (exId) => {
    const updated = currentDayObj.exercises.filter((ex) => ex.exerciseId !== exId);
    updateCurrentDay({ exercises: updated });
  };

  const handleSavePlan = async () => {
    if (!name.trim()) {
      setSection('setup');
      Alert.alert('Missing Title', 'Please give your workout plan a title.');
      return;
    }

    const planPayload = {
      name: name.trim(),
      description: description.trim(),
      goal,
      isActive,
      days,
    };

    const result = editPlan
      ? await updatePlanStore(editPlan.id || editPlan._id, planPayload)
      : await createPlanStore(planPayload);

    if (result.success) {
      Alert.alert('Saved', `"${name}" ${editPlan ? 'updated' : 'created'} successfully.`);
      navigation.goBack();
    } else {
      Alert.alert('Error', result.message || 'Failed to save workout plan.');
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 pt-14"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ backgroundColor: colors.bg }}>
      {/* MINIMALIST HEADER */}
      <View className="flex-row items-center justify-between px-6 pb-4">
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => navigation.goBack()}
          className="h-9 w-9 items-center justify-center rounded-full border"
          style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
          <Ionicons name="chevron-back" size={18} color={colors.text} />
        </TouchableOpacity>

        <Text className="text-md font-bold tracking-tight" style={{ color: colors.text }}>
          {editPlan ? 'Edit Plan' : 'New Workout Plan'}
        </Text>

        <TouchableOpacity
          activeOpacity={0.85}
          disabled={!canSave}
          onPress={handleSavePlan}
          className="rounded-full px-4 py-2"
          style={
            canSave
              ? { backgroundColor: colors.primary }
              : { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }
          }>
          <Text
            className="text-sm font-bold"
            style={{ color: canSave ? '#121417' : colors.textSubtle }}>
            Save
          </Text>
        </TouchableOpacity>
      </View>

      {/* CLEAN 2-TAB SEGMENTED SWITCHER */}
      <View className="px-6 pb-3">
        <View
          className="flex-row rounded-2xl border p-1"
          style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
          {[
            { key: 'setup', label: '1. Plan Setup' },
            { key: 'days', label: `2. Days (${days.length})` },
          ].map((tab) => {
            const active = section === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.8}
                onPress={() => setSection(tab.key)}
                className="flex-1 items-center rounded-xl py-2.5"
                style={
                  active
                    ? {
                        backgroundColor: colors.primarySoft,
                        borderWidth: 1,
                        borderColor: colors.primaryBorder,
                      }
                    : undefined
                }>
                <Text
                  className="text-xs font-bold"
                  style={{ color: active ? colors.text : colors.textMuted }}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        className="flex-1 px-6 pt-3"
        contentContainerStyle={{ paddingBottom: 110 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {section === 'setup' ? (
          <>
            {/* QUICK TEMPLATES */}
            {!editPlan && (
              <View className="mb-6">
                <Text
                  className="mb-2.5 text-xs font-semibold uppercase tracking-widest"
                  style={{ color: colors.textMuted }}>
                  Quick Templates
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {PRESET_SPLITS.map((p) => (
                    <TouchableOpacity
                      key={p.id}
                      activeOpacity={0.75}
                      onPress={() => loadPresetTemplate(p.id)}
                      className="mr-2.5 flex-row items-center rounded-full border px-3.5 py-2"
                      style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
                      <Ionicons name="flash" size={12} color={colors.gold} />
                      <Text className="ml-1.5 text-xs font-bold" style={{ color: colors.text }}>
                        {p.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* PLAN TITLE */}
            <Text
              className="mb-2 text-xs font-semibold uppercase tracking-widest"
              style={{ color: colors.textMuted }}>
              Plan Title
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. 6-Day Hypertrophy PPL"
              placeholderTextColor={colors.textSubtle}
              className="rounded-2xl border px-4 py-3.5 text-md font-semibold"
              style={{
                borderColor: colors.border,
                backgroundColor: colors.surface,
                color: colors.text,
              }}
            />

            {/* NOTES */}
            <Text
              className="mb-2 mt-5 text-xs font-semibold uppercase tracking-widest"
              style={{ color: colors.textMuted }}>
              Notes (Optional)
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Focus on progressive overload..."
              placeholderTextColor={colors.textSubtle}
              multiline
              numberOfLines={2}
              className="rounded-2xl border px-4 py-3.5 text-md font-medium"
              style={{
                borderColor: colors.border,
                backgroundColor: colors.surface,
                color: colors.text,
              }}
            />

            {/* PRIMARY GOAL */}
            <Text
              className="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-widest"
              style={{ color: colors.textMuted }}>
              Primary Goal
            </Text>
            <View
              className="flex-row rounded-2xl border p-1"
              style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
              {GOALS.map((g) => {
                const selected = goal === g;
                return (
                  <TouchableOpacity
                    key={g}
                    activeOpacity={0.8}
                    onPress={() => setGoal(g)}
                    className="flex-1 items-center rounded-xl py-2.5"
                    style={
                      selected
                        ? {
                            backgroundColor: colors.primarySoft,
                            borderWidth: 1,
                            borderColor: colors.primaryBorder,
                          }
                        : undefined
                    }>
                    <Text
                      className="text-xs font-bold"
                      style={{ color: selected ? colors.text : colors.textMuted }}>
                      {g}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* SPLIT LENGTH */}
            <Text
              className="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-widest"
              style={{ color: colors.textMuted }}>
              Split Length
            </Text>
            <View
              className="flex-row rounded-2xl border p-1"
              style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
              {SPLIT_OPTIONS.map((opt) => {
                const selected = days.length === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.8}
                    onPress={() => handleSplitCountChange(opt.value)}
                    className="flex-1 items-center rounded-xl py-2.5"
                    style={
                      selected
                        ? {
                            backgroundColor: colors.primarySoft,
                            borderWidth: 1,
                            borderColor: colors.primaryBorder,
                          }
                        : undefined
                    }>
                    <Text
                      className="text-xs font-bold"
                      style={{ color: selected ? colors.text : colors.textMuted }}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* ACTIVE TOGGLE ROW */}
            <View
              className="mt-6 flex-row items-center justify-between rounded-2xl border px-4 py-3.5"
              style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
              <View>
                <Text className="text-sm font-bold" style={{ color: colors.text }}>
                  Set as Active Routine
                </Text>
                <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
                  Show this plan on your Home dashboard
                </Text>
              </View>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            {/* NEXT STEP CTA */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setSection('days')}
              className="mt-7 flex-row items-center justify-center rounded-2xl py-4"
              style={{ backgroundColor: colors.primary }}>
              <Text className="text-md font-bold text-[#121417]">Configure Days & Exercises</Text>
              <Ionicons name="arrow-forward" size={16} color="#121417" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          </>
        ) : (
          <>
            {/* DAY SELECTOR PILLS */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-5">
              {days.map((d) => {
                const active = activeDayTab === d.dayNumber;
                const exCount = d.exercises?.length || 0;
                return (
                  <TouchableOpacity
                    key={d.dayNumber}
                    activeOpacity={0.8}
                    onPress={() => setActiveDayTab(d.dayNumber)}
                    className="mr-2 rounded-xl border px-3.5 py-2.5 flex-row items-center"
                    style={
                      active
                        ? { borderColor: colors.primaryBorder, backgroundColor: colors.primarySoft }
                        : { borderColor: colors.border, backgroundColor: colors.surface }
                    }>
                    <Text
                      className="text-xs font-bold"
                      style={{ color: active ? colors.text : colors.textMuted }}>
                      Day {d.dayNumber}
                    </Text>
                    <Text className="ml-1.5 text-[10px] font-bold" style={{ color: colors.primary }}>
                      {d.isRestDay ? '• Rest' : exCount > 0 ? `• ${exCount}` : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* ACTIVE DAY CARD */}
            {currentDayObj && (
              <View
                className="rounded-2xl border p-4"
                style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
                <View
                  className="flex-row items-center justify-between pb-3.5 border-b"
                  style={{ borderBottomColor: colors.border }}>
                  <Text
                    className="text-xs font-bold uppercase tracking-widest"
                    style={{ color: colors.primary }}>
                    Day {currentDayObj.dayNumber}
                  </Text>

                  <View className="flex-row items-center">
                    <Text className="mr-2 text-xs font-semibold" style={{ color: colors.textMuted }}>
                      Rest Day
                    </Text>
                    <Switch
                      value={currentDayObj.isRestDay}
                      onValueChange={(val) => updateCurrentDay({ isRestDay: val })}
                      trackColor={{ false: colors.borderStrong, true: colors.primary }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                </View>

                <Text
                  className="mb-2 mt-4 text-[11px] font-semibold uppercase tracking-widest"
                  style={{ color: colors.textMuted }}>
                  Day Title
                </Text>
                <TextInput
                  value={currentDayObj.title}
                  onChangeText={(txt) => updateCurrentDay({ title: txt })}
                  placeholder="e.g. Push A (Chest Focus)"
                  placeholderTextColor={colors.textSubtle}
                  className="rounded-xl border px-3.5 py-3 text-md font-semibold"
                  style={{
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                    color: colors.text,
                  }}
                />

                {currentDayObj.isRestDay ? (
                  <RestDayCard dayNumber={currentDayObj.dayNumber} />
                ) : (
                  <View className="mt-5">
                    <View className="mb-3 flex-row items-center justify-between">
                      <Text
                        className="text-xs font-semibold uppercase tracking-widest"
                        style={{ color: colors.textMuted }}>
                        Exercises ({currentDayObj.exercises?.length || 0})
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={openExerciseModal}
                        className="flex-row items-center rounded-full border px-3 py-1.5"
                        style={{
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.primaryBorder,
                        }}>
                        <Ionicons name="add" size={14} color={colors.primary} />
                        <Text className="ml-1 text-xs font-bold" style={{ color: colors.primary }}>
                          Add
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {!Array.isArray(currentDayObj?.exercises) ||
                    currentDayObj.exercises.length === 0 ? (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={openExerciseModal}
                        className="items-center rounded-xl border border-dashed py-6"
                        style={{ borderColor: colors.borderStrong, backgroundColor: colors.bg }}>
                        <Ionicons name="barbell-outline" size={26} color={colors.textMuted} />
                        <Text className="mt-2 text-xs font-semibold" style={{ color: colors.textMuted }}>
                          Tap to add your first exercise
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      currentDayObj.exercises.map((ex, idx) => (
                        <View
                          key={ex.exerciseId || idx}
                          className="mb-2.5 flex-row items-center justify-between rounded-xl border px-3.5 py-3"
                          style={{ borderColor: colors.border, backgroundColor: colors.bg }}>
                          <View className="flex-1 pr-3">
                            <Text className="text-sm font-bold" style={{ color: colors.text }}>
                              {idx + 1}. {ex.name}
                            </Text>
                            <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
                              {ex.sets} sets • {ex.reps} reps • {ex.restTime || 60}s • {ex.bodyPart}
                            </Text>
                            {ex.notes ? (
                              <Text className="mt-1 text-[11px]" style={{ color: colors.textSubtle }}>
                                {ex.notes}
                              </Text>
                            ) : null}
                          </View>
                          <TouchableOpacity
                            onPress={() => handleDeleteExercise(ex.exerciseId)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            className="p-1.5">
                            <Ionicons name="trash-outline" size={16} color={colors.danger} />
                          </TouchableOpacity>
                        </View>
                      ))
                    )}
                  </View>
                )}
              </View>
            )}

            {!canSave && (
              <Text className="mt-5 text-center text-xs font-medium" style={{ color: colors.textMuted }}>
                {!hasPlanTitle
                  ? 'Enter a plan title in Plan Setup to enable saving.'
                  : !allDaysHaveTitles
                    ? 'Every day needs a title before saving.'
                    : 'Add at least 1 exercise to any workout day to save.'}
              </Text>
            )}

            <TouchableOpacity
              activeOpacity={0.85}
              disabled={!canSave}
              onPress={handleSavePlan}
              className="mt-3 items-center rounded-2xl py-4"
              style={
                canSave
                  ? { backgroundColor: colors.primary }
                  : { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSubtle }
              }>
              <Text
                className="text-md font-bold"
                style={{ color: canSave ? '#121417' : colors.textSubtle }}>
                {editPlan ? 'Save Changes' : 'Save Workout Plan'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* ADD EXERCISE MODAL */}
      <Modal
        visible={isExerciseModalOpen}
        transparent
        animationType="slide"
        onRequestClose={closeExerciseModal}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end bg-black/75">
          <Pressable style={StyleSheet.absoluteFill} onPress={closeExerciseModal} />

          <Animated.View
            className="max-h-[90%] rounded-t-3xl border-t p-6"
            style={{
              borderTopColor: colors.border,
              backgroundColor: colors.surface,
              transform: [{ translateY: modalTranslateY }],
            }}>
            <View {...sheetPanResponder.panHandlers}>
              <View
                className="mb-4 h-1 w-12 self-center rounded-full"
                style={{ backgroundColor: colors.borderStrong }}
              />

              <View
                className="flex-row items-center justify-between pb-4 border-b"
                style={{ borderBottomColor: colors.border }}>
                <Text className="text-xl font-bold" style={{ color: colors.text }}>
                  Add to Day {activeDayTab}
                </Text>
                <TouchableOpacity onPress={closeExerciseModal}>
                  <Ionicons name="close" size={22} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView
              className="mt-4"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Text
                className="mb-2 text-xs font-semibold uppercase tracking-widest"
                style={{ color: colors.textMuted }}>
                Muscle Group
              </Text>
              <ScrollView
                horizontal
                keyboardShouldPersistTaps="handled"
                showsHorizontalScrollIndicator={false}
                className="mb-4">
                {MUSCLE_GROUPS.map((m) => {
                  const isSel = exBodyPart === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      onPress={() => setExBodyPart(m)}
                      className="mr-2 rounded-full border px-3.5 py-2"
                      style={
                        isSel
                          ? { borderColor: colors.primary, backgroundColor: colors.primarySoft }
                          : { borderColor: colors.border, backgroundColor: colors.bg }
                      }>
                      <Text
                        className="text-xs font-bold"
                        style={{ color: isSel ? colors.primary : colors.textMuted }}>
                        {m}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text
                className="mb-2 text-xs font-semibold uppercase tracking-widest"
                style={{ color: colors.textMuted }}>
                Exercise Name
              </Text>
              <TextInput
                value={exName}
                onChangeText={setExName}
                placeholder="Search or type exercise name..."
                placeholderTextColor={colors.textSubtle}
                className="mb-4 rounded-xl border px-4 py-3 text-md font-semibold"
                style={{
                  borderColor: colors.border,
                  backgroundColor: colors.bg,
                  color: colors.text,
                }}
              />

              {/* LIVE API EXERCISE SUGGESTIONS */}
              <View className="mb-4">
                <View className="mb-2 flex-row items-center justify-between">
                  <Text
                    className="text-[11px] font-semibold uppercase tracking-widest"
                    style={{ color: colors.textMuted }}>
                    {exName.trim()
                      ? `Search Results (${liveSuggestions.length})`
                      : `Suggested (${exBodyPart})`}
                  </Text>
                  {loadingApiExercises && (
                    <ActivityIndicator size="small" color={colors.primary} />
                  )}
                </View>

                {liveSuggestions.length > 0 ? (
                  <ScrollView
                    horizontal
                    keyboardShouldPersistTaps="handled"
                    showsHorizontalScrollIndicator={false}>
                    {liveSuggestions.map((item) => {
                      const picked = exName.trim().toLowerCase() === item.name.toLowerCase();
                      return (
                        <TouchableOpacity
                          key={item.id}
                          activeOpacity={0.8}
                          onPress={() => setExName(item.name)}
                          className="mr-2 rounded-xl border px-3 py-2"
                          style={
                            picked
                              ? { borderColor: colors.primary, backgroundColor: colors.primarySoft }
                              : { borderColor: colors.border, backgroundColor: colors.bg }
                          }>
                          <Text
                            className="text-xs font-semibold capitalize"
                            style={{ color: picked ? colors.primary : colors.text }}>
                            {item.name}
                          </Text>
                          <Text
                            className="mt-0.5 text-[10px] capitalize"
                            style={{ color: colors.textMuted }}>
                            {item.meta}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                ) : (
                  !loadingApiExercises && (
                    <Text className="text-xs" style={{ color: colors.textSubtle }}>
                      No matches in library — your custom name will be added.
                    </Text>
                  )
                )}
              </View>

              <View className="mb-4 flex-row justify-between">
                <View
                  className="w-[31%] items-center rounded-xl border p-3"
                  style={{ borderColor: colors.border, backgroundColor: colors.bg }}>
                  <Text
                    className="mb-1.5 text-[10px] font-semibold uppercase"
                    style={{ color: colors.textMuted }}>
                    Sets
                  </Text>
                  <View className="flex-row items-center">
                    <TouchableOpacity
                      onPress={() =>
                        setExSets(String(Math.max(1, (parseInt(exSets, 10) || 3) - 1)))
                      }
                      className="h-6 w-6 items-center justify-center rounded-md"
                      style={{ backgroundColor: colors.surfaceSubtle }}>
                      <Ionicons name="remove" size={13} color={colors.text} />
                    </TouchableOpacity>
                    <Text className="mx-2.5 text-sm font-black" style={{ color: colors.text }}>
                      {exSets || '3'}
                    </Text>
                    <TouchableOpacity
                      onPress={() => setExSets(String((parseInt(exSets, 10) || 3) + 1))}
                      className="h-6 w-6 items-center justify-center rounded-md"
                      style={{ backgroundColor: colors.surfaceSubtle }}>
                      <Ionicons name="add" size={13} color={colors.text} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View
                  className="w-[34%] items-center rounded-xl border p-3"
                  style={{ borderColor: colors.border, backgroundColor: colors.bg }}>
                  <Text
                    className="mb-1 text-[10px] font-semibold uppercase"
                    style={{ color: colors.textMuted }}>
                    Reps
                  </Text>
                  <TextInput
                    value={exReps}
                    onChangeText={setExReps}
                    placeholder="10-12"
                    placeholderTextColor={colors.textSubtle}
                    className="w-full text-center text-md font-bold"
                    style={{ color: colors.text }}
                  />
                </View>

                <View
                  className="w-[33%] items-center rounded-xl border p-3"
                  style={{ borderColor: colors.border, backgroundColor: colors.bg }}>
                  <Text
                    className="mb-1.5 text-[10px] font-semibold uppercase"
                    style={{ color: colors.textMuted }}>
                    Rest (s)
                  </Text>
                  <View className="flex-row items-center">
                    <TouchableOpacity
                      onPress={() =>
                        setExRest(String(Math.max(15, (parseInt(exRest, 10) || 60) - 15)))
                      }
                      className="h-6 w-6 items-center justify-center rounded-md"
                      style={{ backgroundColor: colors.surfaceSubtle }}>
                      <Ionicons name="remove" size={13} color={colors.text} />
                    </TouchableOpacity>
                    <Text className="mx-2 text-sm font-black" style={{ color: colors.text }}>
                      {exRest || '60'}
                    </Text>
                    <TouchableOpacity
                      onPress={() => setExRest(String((parseInt(exRest, 10) || 60) + 15))}
                      className="h-6 w-6 items-center justify-center rounded-md"
                      style={{ backgroundColor: colors.surfaceSubtle }}>
                      <Ionicons name="add" size={13} color={colors.text} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
                {REPS_PRESETS.map((rp) => (
                  <TouchableOpacity
                    key={rp}
                    onPress={() => setExReps(rp)}
                    className="mr-2 rounded-lg border px-3 py-1.5"
                    style={
                      exReps === rp
                        ? { borderColor: colors.primaryBorder, backgroundColor: colors.primarySoft }
                        : { borderColor: colors.border, backgroundColor: colors.bg }
                    }>
                    <Text
                      className="text-xs font-bold"
                      style={{ color: exReps === rp ? colors.primary : colors.textMuted }}>
                      {rp} reps
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text
                className="mb-2 text-xs font-semibold uppercase tracking-widest"
                style={{ color: colors.textMuted }}>
                Notes (Optional)
              </Text>
              <TextInput
                value={exNotes}
                onChangeText={setExNotes}
                placeholder="e.g. Control eccentric 3s"
                placeholderTextColor={colors.textSubtle}
                className="mb-6 rounded-xl border px-4 py-3 text-xs font-medium"
                style={{
                  borderColor: colors.border,
                  backgroundColor: colors.bg,
                  color: colors.text,
                }}
              />

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleAddExercise}
                className="mb-6 items-center rounded-2xl py-4"
                style={{ backgroundColor: colors.primary }}>
                <Text className="text-md font-bold text-[#121417]">
                  Add to Day {activeDayTab}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}
