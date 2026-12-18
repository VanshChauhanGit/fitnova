import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import useWorkoutPlanStore from '../../store/workoutPlanStore';
import useWorkoutStore from '../../store/workoutStore';
import useAuthStore from '../../store/authStore';
import useGamificationStore, { getLevelInfo } from '../../store/gamificationStore';
import { useAppTheme } from '../../store/themeStore';
import XpToast from '../../components/gamification/XpToast';
import { exportPlanToPDF } from '../../utils/pdfExporter';

function getPlanStats(plan) {
  const days = plan.days || [];
  const trainingDays = days.filter((d) => !d.isRestDay).length;
  const restDays = days.length - trainingDays;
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

  return { trainingDays, restDays, totalExercises, totalSets };
}

export default function WorkoutPlansScreen({ navigation }) {
  const user = useAuthStore((state) => state.user);
  const {
    plans,
    activePlan,
    loading,
    loadPlans,
    createPlan,
    deletePlan,
    getTodayMappedSession,
    getTomorrowSession,
  } = useWorkoutPlanStore();

  const totalXp = useGamificationStore((state) => state.totalXp);
  const recentXpEvent = useGamificationStore((state) => state.recentXpEvent);
  const clearRecentXpEvent = useGamificationStore((state) => state.clearRecentXpEvent);
  const levelInfo = getLevelInfo(totalXp);
  const { colors } = useAppTheme();

  const [activeTab, setActiveTab] = useState('my-plans'); // 'my-plans' | 'calendar'

  const orderedPlans = useMemo(() => {
    if (!Array.isArray(plans) || plans.length === 0) return [];
    const hasDates = plans.some((p) => p.createdAt || p.updatedAt);
    if (hasDates) {
      return [...plans].sort((a, b) => {
        const timeA = new Date(a.createdAt || a.updatedAt || 0).getTime();
        const timeB = new Date(b.createdAt || b.updatedAt || 0).getTime();
        return timeA - timeB;
      });
    }
    return plans;
  }, [plans]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const todaySession = getTodayMappedSession();
  const tomorrowSession = getTomorrowSession();

  const handleStartWorkoutSession = (sessionData) => {
    const { isSessionActive, activeSession, clearActiveSession, startSession } =
      useWorkoutStore.getState();

    if (isSessionActive && activeSession) {
      const currentTitle = activeSession.sessionInfo?.dayTitle || 'Active Workout';

      if (
        sessionData &&
        activeSession.sessionInfo?.dayNumber === sessionData.dayNumber &&
        activeSession.sessionInfo?.planId === sessionData.planId
      ) {
        navigation.navigate('WorkoutLoggingSession');
        return;
      }

      Alert.alert(
        'Session In Progress',
        `You already have an active workout ("${currentTitle}"). Resume it or discard to start a new one?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Resume',
            onPress: () => navigation.navigate('WorkoutLoggingSession'),
          },
          {
            text: 'Discard & Start',
            style: 'destructive',
            onPress: () => {
              clearActiveSession();
              if (sessionData) startSession(sessionData);
              navigation.navigate('WorkoutLoggingSession', { session: sessionData });
            },
          },
        ]
      );
    } else {
      if (sessionData) startSession(sessionData);
      navigation.navigate('WorkoutLoggingSession', { session: sessionData });
    }
  };

  const handleExportPDF = (plan) => {
    exportPlanToPDF(plan, user?.name || 'Athlete');
  };

  const handleDuplicate = async (plan) => {
    const clonedDays = (plan.days || []).map((d) => ({
      dayNumber: d.dayNumber,
      title: d.title,
      isRestDay: Boolean(d.isRestDay),
      targetMuscles: [...(d.targetMuscles || [])],
      exercises: (d.exercises || []).map((ex, idx) => ({
        exerciseId: `ex-${Date.now()}-${d.dayNumber}-${idx}`,
        name: ex.name,
        bodyPart: ex.bodyPart,
        sets: ex.sets,
        reps: ex.reps,
        restTime: ex.restTime,
        notes: ex.notes || '',
      })),
    }));

    const res = await createPlan({
      name: `${plan.name} (Copy)`,
      description: plan.description || '',
      goal: plan.goal || 'Build Muscle',
      isActive: false,
      days: clonedDays,
    });

    if (res.success) {
      Alert.alert('Plan Cloned', `"${plan.name} (Copy)" added to your plans.`);
    } else {
      Alert.alert('Error', res.message || 'Could not duplicate plan.');
    }
  };

  const handleDelete = (plan) => {
    const planId = plan.id || plan._id;
    Alert.alert('Delete Plan', `Delete "${plan.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const res = await deletePlan(planId);
          if (!res.success) {
            Alert.alert('Error', res.message || 'Failed to delete plan.');
          }
        },
      },
    ]);
  };

  return (
    <View className="flex-1 pt-14" style={{ backgroundColor: colors.bg }}>
      <XpToast event={recentXpEvent} onHide={clearRecentXpEvent} />

      {/* MINIMALIST HEADER */}
      <View className="flex-row items-center justify-between px-6 pb-4">
        <View>
          <Text className="text-2xl font-black tracking-tight" style={{ color: colors.text }}>
            Workout Plans
          </Text>
          <View className="mt-1 flex-row items-center">
            <Ionicons name="flash" size={12} color={colors.gold} />
            <Text className="ml-1 text-xs font-semibold" style={{ color: colors.textMuted }}>
              Lv.{levelInfo.level} {levelInfo.title} • {totalXp} XP
            </Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('CreateEditWorkoutPlan')}
          className="flex-row items-center rounded-full px-4 py-2.5"
          style={{ backgroundColor: colors.primary }}>
          <Ionicons name="add" size={16} color="#121417" />
          <Text className="ml-1 text-xs font-black text-[#121417]">New Plan</Text>
        </TouchableOpacity>
      </View>

      {/* SLEEK SEGMENTED CONTROL */}
      <View className="px-6 pb-2">
        <View
          className="flex-row rounded-2xl border p-1"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          {[
            { key: 'my-plans', label: 'My Plans' },
            { key: 'calendar', label: 'Calendar' },
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.8}
                onPress={() => setActiveTab(tab.key)}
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

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2D9CDB" />
        </View>
      ) : (
        <ScrollView
          className="flex-1 px-6 pt-3"
          contentContainerStyle={{ paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}>
          {/* TAB 1: MY PLANS */}
          {activeTab === 'my-plans' && (
            <View>
              {orderedPlans.length === 0 ? (
                <View className="mt-6 items-center rounded-2xl border border-dashed border-white/[0.1] bg-[#181B20] p-8">
                  <MaterialCommunityIcons name="clipboard-text-outline" size={40} color="#8B949E" />
                  <Text className="mt-3 text-base font-bold text-[#F4F6F8]">
                    No Workout Plans Yet
                  </Text>
                  <Text className="mt-1 px-4 text-center text-xs text-[#8B949E]">
                    Create a custom split or load a preset template in one tap.
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate('CreateEditWorkoutPlan')}
                    className="mt-5 flex-row items-center rounded-2xl bg-[#2D9CDB] px-5 py-3.5">
                    <Ionicons name="add" size={16} color="#121417" />
                    <Text className="ml-1.5 text-xs font-black text-[#121417]">
                      Create Workout Plan
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                orderedPlans.map((p) => {
                  const isPlanActive =
                    activePlan?.id === p.id || activePlan?._id === p._id || p.isActive;
                  const stats = getPlanStats(p);

                  return (
                    <TouchableOpacity
                      key={p.id || p._id}
                      activeOpacity={0.85}
                      onPress={() => navigation.navigate('WorkoutPlanDetail', { plan: p })}
                      className="mb-4 rounded-2xl border p-5"
                      style={{
                        backgroundColor: colors.surface,
                        borderColor: isPlanActive ? colors.primaryBorder : colors.border,
                      }}>
                      {/* DECLUTTERED TOP ROW */}
                      <View className="flex-row items-center justify-between">
                        <Text
                          className="text-[11px] font-semibold uppercase tracking-widest"
                          style={{ color: colors.textMuted }}>
                          {p.splitDays || p.days?.length || 6}-Day Split • {p.goal || 'Build Muscle'}
                        </Text>

                        {isPlanActive && (
                          <View
                            className="flex-row items-center rounded-full border px-2.5 py-0.5"
                            style={{
                              backgroundColor: colors.primarySoft,
                              borderColor: colors.primaryBorder,
                            }}>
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

                      <Text className="mt-2.5 text-xl font-black" style={{ color: colors.text }}>
                        {p.name}
                      </Text>
                      {p.description ? (
                        <Text
                          className="mt-1 text-xs"
                          style={{ color: colors.textMuted }}
                          numberOfLines={2}>
                          {p.description}
                        </Text>
                      ) : null}

                      {/* CONCISE STATS LINE */}
                      <Text className="mt-3 text-xs font-semibold" style={{ color: colors.primary }}>
                        {stats.trainingDays} Training • {stats.restDays} Rest •{' '}
                        {stats.totalExercises} Exercises • {stats.totalSets} Sets
                      </Text>

                      {/* COMPACT DAY PREVIEW STRIP */}
                      {Array.isArray(p.days) && p.days.length > 0 && (
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          className="mt-3.5 flex-row">
                          {p.days.map((d) => (
                            <View
                              key={d.dayNumber}
                              className="mr-2 rounded-lg border px-2.5 py-1"
                              style={{
                                borderColor: colors.border,
                                backgroundColor: d.isRestDay ? colors.surfaceSubtle : colors.bg,
                              }}>
                              <Text
                                className="text-[11px] font-semibold"
                                style={{
                                  color: d.isRestDay ? colors.textSubtle : colors.text,
                                }}>
                                D{d.dayNumber} {d.isRestDay ? 'Rest' : d.title?.split(' ')[0]}
                              </Text>
                            </View>
                          ))}
                        </ScrollView>
                      )}

                      {/* CLEAN ACTION ROW */}
                      <View
                        className="mt-4 flex-row items-center justify-between border-t pt-3.5"
                        style={{ borderColor: colors.border }}>
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() => handleExportPDF(p)}
                          className="flex-row items-center rounded-xl border px-3 py-1.5"
                          style={{
                            backgroundColor: colors.primarySoft,
                            borderColor: colors.primaryBorder,
                          }}>
                          <Ionicons name="document-text-outline" size={14} color={colors.primary} />
                          <Text className="ml-1.5 text-xs font-bold" style={{ color: colors.primary }}>
                            PDF
                          </Text>
                        </TouchableOpacity>

                        <View className="flex-row items-center">
                          <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => handleDuplicate(p)}
                            className="mr-2 rounded-xl border p-2"
                            style={{ backgroundColor: colors.bg, borderColor: colors.border }}>
                            <Ionicons name="copy-outline" size={15} color={colors.text} />
                          </TouchableOpacity>

                          <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() =>
                              navigation.navigate('CreateEditWorkoutPlan', { plan: p })
                            }
                            className="mr-2 rounded-xl border p-2"
                            style={{ backgroundColor: colors.bg, borderColor: colors.border }}>
                            <Ionicons name="create-outline" size={15} color={colors.text} />
                          </TouchableOpacity>

                          <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => handleDelete(p)}
                            className="rounded-xl border border-red-500/20 bg-red-500/10 p-2">
                            <Ionicons name="trash-outline" size={15} color={colors.danger} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          )}

          {/* TAB 2: CALENDAR SCHEDULE */}
          {activeTab === 'calendar' && (
            <View>
              {todaySession ? (
                <>
                  <View className="rounded-2xl border border-white/[0.07] bg-[#181B20] p-5">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[11px] font-bold uppercase tracking-widest text-[#2D9CDB]">
                        Day {todaySession.dayNumber} of {todaySession.splitDays}
                      </Text>
                      <Text className="text-xs font-medium text-[#8B949E]">
                        {todaySession.planName}
                      </Text>
                    </View>

                    <Text className="mt-2.5 text-xl font-black text-[#F4F6F8]">
                      {todaySession.dayTitle}
                    </Text>

                    <View
                      className={`mt-3.5 rounded-xl border px-3.5 py-2.5 ${
                        todaySession.isTodaySkipped
                          ? 'border-[#F2C94C]/35 bg-[#F2C94C]/10'
                          : todaySession.isTodayCompleted
                            ? 'border-[#10B981]/35 bg-[#10B981]/10'
                            : todaySession.isRolledOver
                              ? 'border-[#F2C94C]/35 bg-[#F2C94C]/10'
                              : 'border-[#2D9CDB]/30 bg-[#2D9CDB]/10'
                      }`}>
                      <Text
                        className={`text-xs font-bold ${
                          todaySession.isTodaySkipped
                            ? 'text-[#F2C94C]'
                            : todaySession.isTodayCompleted
                              ? 'text-[#10B981]'
                              : todaySession.isRolledOver
                                ? 'text-[#F2C94C]'
                                : 'text-[#2D9CDB]'
                        }`}>
                        {todaySession.statusLabel}
                      </Text>
                    </View>

                    <View className="mt-4 border-t border-white/[0.06] pt-3.5">
                      <Text className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-[#8B949E]">
                        Exercises ({Array.isArray(todaySession?.exercises) ? todaySession.exercises.length : 0})
                      </Text>
                      {todaySession.isRestDay ? (
                        <Text className="text-xs text-[#8B949E]">
                          Active recovery and rest day.
                        </Text>
                      ) : Array.isArray(todaySession?.exercises) &&
                        todaySession.exercises.length > 0 ? (
                        todaySession.exercises.map((ex, idx) => (
                          <View
                            key={ex?.exerciseId || ex?.id || idx}
                            className="flex-row items-center justify-between py-1.5">
                            <Text className="text-xs font-semibold text-[#F4F6F8]">
                              {idx + 1}. {ex?.name || 'Exercise'}
                            </Text>
                            <Text className="text-xs font-bold text-[#2D9CDB]">
                              {ex?.sets || 0} × {ex?.reps || 0}
                            </Text>
                          </View>
                        ))
                      ) : (
                        <Text className="text-xs text-[#8B949E]">
                          No exercises added for today.
                        </Text>
                      )}
                    </View>

                    <View className="mt-5 flex-row items-center">
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => handleStartWorkoutSession(todaySession)}
                        className="flex-1 flex-row items-center justify-center rounded-xl bg-[#2D9CDB] py-3.5">
                        <Ionicons name="play" size={15} color="#121417" />
                        <Text className="ml-1.5 text-sm font-black text-[#121417]">
                          Start Workout
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => {
                          Alert.alert(
                            'Skip Session',
                            `Skip "${todaySession.dayTitle}" today? It will move to tomorrow.`,
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Skip',
                                style: 'destructive',
                                onPress: async () => {
                                  const skipRes = await useWorkoutPlanStore
                                    .getState()
                                    .skipTodaySession();
                                  if (skipRes.success) {
                                    Alert.alert(
                                      'Rescheduled',
                                      `"${skipRes.skippedDayTitle}" moved to tomorrow.`
                                    );
                                  }
                                },
                              },
                            ]
                          );
                        }}
                        className="ml-2.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3.5">
                        <Text className="text-xs font-bold text-[#8B949E]">Skip</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {tomorrowSession && (
                    <View className="mt-4 rounded-2xl border border-white/[0.07] bg-[#181B20] p-4">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-[11px] font-semibold uppercase tracking-widest text-[#8B949E]">
                          Tomorrow • Day {tomorrowSession.dayNumber}
                        </Text>
                      </View>
                      <Text className="mt-1.5 text-base font-bold text-[#F4F6F8]">
                        {tomorrowSession.dayTitle}
                      </Text>
                      <Text className="mt-1 text-xs text-[#8B949E]">
                        {tomorrowSession.isRestDay
                          ? 'Active Recovery & Rest Day'
                          : `${
                              Array.isArray(tomorrowSession.targetMuscles) &&
                              tomorrowSession.targetMuscles.length > 0
                                ? tomorrowSession.targetMuscles.join(', ')
                                : 'Workout'
                            } • ${
                              Array.isArray(tomorrowSession.exercises)
                                ? tomorrowSession.exercises.length
                                : 0
                            } exercises`}
                      </Text>
                    </View>
                  )}
                </>
              ) : (
                <View className="items-center rounded-2xl border border-white/[0.07] bg-[#181B20] p-6">
                  <Text className="text-xs text-[#8B949E]">
                    No active plan set for calendar mapping.
                  </Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}
