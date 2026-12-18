import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useWorkoutPlanStore from '../../store/workoutPlanStore';
import useAuthStore from '../../store/authStore';
import { useAppTheme } from '../../store/themeStore';
import RestDayCard from '../../components/workout/RestDayCard';
import { exportPlanToPDF } from '../../utils/pdfExporter';

export default function WorkoutPlanDetailScreen({ route, navigation }) {
  const { colors } = useAppTheme();
  const planParam = route?.params?.plan;
  const user = useAuthStore((state) => state.user);
  const activePlan = useWorkoutPlanStore((state) => state.activePlan);
  const deletePlanStore = useWorkoutPlanStore((state) => state.deletePlan);
  const getTodayMappedSession = useWorkoutPlanStore((state) => state.getTodayMappedSession);

  const plan = planParam || activePlan;
  const isActive =
    activePlan?.id === plan?.id || activePlan?._id === plan?._id || plan?.isActive;
  const todaySession = isActive ? getTodayMappedSession() : null;

  const [selectedDayNum, setSelectedDayNum] = useState(1);

  const stats = useMemo(() => {
    const days = plan?.days || [];
    const trainingDays = days.filter((d) => !d.isRestDay).length;
    const totalExercises = days.reduce(
      (sum, d) => sum + (d.isRestDay ? 0 : d.exercises?.length || 0),
      0
    );
    const totalSets = days.reduce(
      (sum, d) =>
        sum +
        (d.isRestDay
          ? 0
          : (d.exercises || []).reduce((exSum, ex) => exSum + (Number(ex.sets) || 0), 0)),
      0
    );
    return { trainingDays, totalExercises, totalSets };
  }, [plan]);

  if (!plan) {
    return (
      <View
        className="flex-1 items-center justify-center p-6"
        style={{ backgroundColor: colors.bg }}>
        <Text className="text-base font-bold" style={{ color: colors.text }}>
          No Workout Plan selected.
        </Text>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.goBack()}
          className="mt-4 rounded-2xl px-5 py-3"
          style={{ backgroundColor: colors.primary }}>
          <Text className="text-sm font-black text-[#121417]">Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentDayObj =
    (plan.days || []).find((d) => d.dayNumber === selectedDayNum) || plan.days?.[0];

  const handleExportPDF = () => {
    exportPlanToPDF(plan, user?.name || 'Athlete');
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Workout Plan',
      `Are you sure you want to delete "${plan.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const planId = plan.id || plan._id;
            const res = await deletePlanStore(planId);
            if (res.success) {
              navigation.goBack();
            } else {
              Alert.alert('Error', res.message || 'Failed to delete plan.');
            }
          },
        },
      ]
    );
  };

  return (
    <View className="flex-1 pt-14" style={{ backgroundColor: colors.bg }}>
      {/* MINIMALIST HEADER */}
      <View className="flex-row items-center justify-between px-6 pb-4">
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => navigation.goBack()}
          className="h-9 w-9 items-center justify-center rounded-full border"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <Ionicons name="chevron-back" size={18} color={colors.text} />
        </TouchableOpacity>

        <Text
          className="mx-3 flex-1 text-center text-base font-black tracking-tight"
          style={{ color: colors.text }}
          numberOfLines={1}>
          {plan.name}
        </Text>

        <View className="flex-row items-center">
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleExportPDF}
            className="mr-2 h-9 w-9 items-center justify-center rounded-full border"
            style={{ backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }}>
            <Ionicons name="document-text-outline" size={17} color={colors.primary} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate('CreateEditWorkoutPlan', { plan })}
            className="h-9 w-9 items-center justify-center rounded-full border"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <Ionicons name="create-outline" size={17} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-6 pt-2"
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}>
        {/* CLEAN PLAN OVERVIEW CARD */}
        <View
          className="rounded-2xl border p-5"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textMuted }}>
              {plan.goal || 'Build Muscle'} • {plan.splitDays || plan.days?.length || 6}-Day Split
            </Text>

            {isActive && (
              <View
                className="flex-row items-center rounded-full border px-2.5 py-0.5"
                style={{ backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }}>
                <View
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: colors.primary }}
                />
                <Text
                  className="ml-1.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: colors.primary }}>
                  Active
                </Text>
              </View>
            )}
          </View>

          <Text className="mt-2.5 text-2xl font-black" style={{ color: colors.text }}>
            {plan.name}
          </Text>
          {plan.description ? (
            <Text className="mt-1 text-xs leading-5" style={{ color: colors.textMuted }}>
              {plan.description}
            </Text>
          ) : null}

          <View
            className="mt-4 flex-row justify-between border-t pt-4"
            style={{ borderColor: colors.border }}>
            <View>
              <Text className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: colors.textMuted }}>
                Training
              </Text>
              <Text className="mt-0.5 text-sm font-black" style={{ color: colors.text }}>
                {stats.trainingDays} Days
              </Text>
            </View>
            <View>
              <Text className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: colors.textMuted }}>
                Exercises
              </Text>
              <Text className="mt-0.5 text-sm font-black" style={{ color: colors.text }}>
                {stats.totalExercises} Total
              </Text>
            </View>
            <View>
              <Text className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: colors.textMuted }}>
                Volume
              </Text>
              <Text className="mt-0.5 text-sm font-black" style={{ color: colors.primary }}>
                {stats.totalSets} Sets
              </Text>
            </View>
          </View>
        </View>

        {/* DAY SELECTOR PILLS */}
        <Text
          className="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-widest"
          style={{ color: colors.textMuted }}>
          Routine Schedule
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
          {(plan.days || []).map((d) => {
            const isToday = isActive && todaySession && todaySession.dayNumber === d.dayNumber;
            const isTodaySkipped = isToday && todaySession?.isTodaySkipped;
            const isTodayCompleted = isToday && todaySession?.isTodayCompleted;
            const isSelected = selectedDayNum === d.dayNumber;

            return (
              <TouchableOpacity
                key={d.dayNumber}
                activeOpacity={0.8}
                onPress={() => setSelectedDayNum(d.dayNumber)}
                className="mr-2 flex-row items-center rounded-xl border px-3.5 py-2.5"
                style={{
                  backgroundColor: isSelected
                    ? colors.primarySoft
                    : isTodaySkipped
                      ? 'rgba(242, 201, 76, 0.12)'
                      : isTodayCompleted
                        ? 'rgba(16, 185, 129, 0.12)'
                        : colors.surface,
                  borderColor: isSelected
                    ? colors.primaryBorder
                    : isTodaySkipped
                      ? colors.gold
                      : isTodayCompleted
                        ? colors.success
                        : colors.border,
                }}>
                <Text
                  className="text-xs font-bold"
                  style={{
                    color: isSelected
                      ? colors.text
                      : isTodaySkipped
                        ? colors.gold
                        : isTodayCompleted
                          ? colors.success
                          : colors.textMuted,
                  }}>
                  Day {d.dayNumber}
                </Text>
                {d.isRestDay && (
                  <Text className="ml-1.5 text-[10px] font-semibold" style={{ color: colors.textSubtle }}>
                    • Rest
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* SELECTED DAY CARD */}
        {currentDayObj && (
          <View
            className="mt-4 rounded-2xl border p-5"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            {isActive &&
              todaySession &&
              todaySession.dayNumber === currentDayObj.dayNumber &&
              todaySession.isTodaySkipped && (
                <View
                  className="mb-4 flex-row items-center rounded-xl border px-3.5 py-2.5"
                  style={{
                    borderColor: 'rgba(242, 201, 76, 0.35)',
                    backgroundColor: 'rgba(242, 201, 76, 0.1)',
                  }}>
                  <Ionicons name="play-skip-forward-circle" size={18} color={colors.gold} />
                  <Text className="ml-2 flex-1 text-xs font-semibold" style={{ color: colors.gold }}>
                    Today{"'"}s session is rescheduled for tomorrow.
                  </Text>
                </View>
              )}

            <View
              className="flex-row items-center justify-between border-b pb-3.5"
              style={{ borderColor: colors.border }}>
              <View className="flex-1 pr-3">
                <Text
                  className="text-[11px] font-bold uppercase tracking-widest"
                  style={{ color: colors.primary }}>
                  Day {currentDayObj.dayNumber}
                </Text>
                <Text className="mt-0.5 text-lg font-black" style={{ color: colors.text }}>
                  {currentDayObj.title}
                </Text>
              </View>

              {currentDayObj.targetMuscles?.length > 0 && (
                <Text
                  className="max-w-[42%] text-right text-[11px] font-semibold"
                  style={{ color: colors.textMuted }}
                  numberOfLines={2}>
                  {currentDayObj.targetMuscles.join(' · ')}
                </Text>
              )}
            </View>

            {currentDayObj.isRestDay ? (
              <RestDayCard dayNumber={currentDayObj.dayNumber} />
            ) : (
              <View className="mt-2">
                {(currentDayObj.exercises || []).map((ex, idx) => {
                  const isLast = idx === (currentDayObj.exercises?.length || 0) - 1;
                  return (
                    <View
                      key={ex.exerciseId || idx}
                      className={`flex-row items-center justify-between py-3.5 ${
                        !isLast ? 'border-b' : ''
                      }`}
                      style={!isLast ? { borderColor: colors.border } : undefined}>
                      <View className="flex-1 pr-3">
                        <Text className="text-sm font-bold" style={{ color: colors.text }}>
                          {idx + 1}. {ex.name}
                        </Text>
                        <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
                          {ex.bodyPart}
                          {ex.notes ? ` • ${ex.notes}` : ''}
                        </Text>
                      </View>

                      <View className="items-end">
                        <Text className="text-xs font-black" style={{ color: colors.text }}>
                          {ex.sets} × {ex.reps}
                        </Text>
                        <Text className="mt-0.5 text-[11px] font-semibold" style={{ color: colors.textMuted }}>
                          {ex.restTime || 60}s rest
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* BOTTOM ACTIONS */}
        <View className="mt-6 flex-row items-center justify-between">
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleDelete}
            className="flex-row items-center rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3.5">
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
            <Text className="ml-1.5 text-xs font-bold" style={{ color: colors.danger }}>
              Delete Plan
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('CreateEditWorkoutPlan', { plan })}
            className="flex-row items-center rounded-2xl border px-5 py-3.5"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <Ionicons name="create-outline" size={16} color={colors.text} />
            <Text className="ml-1.5 text-xs font-bold" style={{ color: colors.text }}>
              Edit Program
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
