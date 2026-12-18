import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal } from 'react-native';
import useWorkoutStore from '../../store/workoutStore';
import useWorkoutPlanStore from '../../store/workoutPlanStore';
import useAuthStore from '../../store/authStore';
import { useAppTheme } from '../../store/themeStore';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { exportPlanToPDF } from '../../utils/pdfExporter';
import { sendInstantTestNotification } from '../../utils/notificationService';

export default function DashboardScreen({ navigation }) {
  const user = useAuthStore((state) => state.user);
  const { colors } = useAppTheme();
  const analytics = useWorkoutStore((state) => state.analytics);
  const fetchAnalytics = useWorkoutStore((state) => state.fetchAnalytics);

  const {
    activePlan,
    loadPlans,
    getTodayMappedSession,
    getTomorrowSession,
    reminderTime,
    setReminderTime,
  } = useWorkoutPlanStore();

  const [showTimeModal, setShowTimeModal] = useState(false);

  useEffect(() => {
    fetchAnalytics();
    loadPlans();
  }, [fetchAnalytics, loadPlans]);

  const todaySession = getTodayMappedSession();
  const tomorrowSession = getTomorrowSession();

  const handleExportPDF = () => {
    if (!activePlan) {
      Alert.alert('No Active Plan', 'Please create or select an active workout plan first.');
      return;
    }
    exportPlanToPDF(activePlan, user?.name || 'Athlete');
  };

  const handleTestNotification = async () => {
    const title = todaySession ? todaySession.dayTitle : "Today's Workout";
    const res = await sendInstantTestNotification(title);
    if (res.success) {
      Alert.alert('Notification Sent', `Test notification delivered for "${title}".`);
    } else {
      Alert.alert('Notification Warning', res.message || 'Permission requested.');
    }
  };

  const reminderOptions = [
    { label: '7:00 AM', value: '07:00' },
    { label: '9:00 AM', value: '09:00' },
    { label: '12:00 PM', value: '12:00' },
    { label: '5:00 PM', value: '17:00' },
    { label: '6:00 PM', value: '18:00' },
    { label: '8:00 PM', value: '20:00' },
    { label: '9:00 PM', value: '21:00' },
  ];

  const quickActions = [
    {
      label: 'Plans',
      icon: (color) => <MaterialCommunityIcons name="clipboard-list-outline" size={20} color={color} />,
      color: '#2D9CDB',
      route: 'WorkoutPlans',
    },
    {
      label: 'Exercises',
      icon: (color) => <MaterialCommunityIcons name="dumbbell" size={20} color={color} />,
      color: '#2D9CDB',
      route: 'Exercises',
    },
    {
      label: 'Export',
      icon: (color) => <Ionicons name="document-text-outline" size={20} color={color} />,
      color: '#F2C94C',
      action: handleExportPDF,
    },
    {
      label: 'Analytics',
      icon: (color) => <Ionicons name="analytics-outline" size={20} color={color} />,
      color: '#10B981',
      route: 'Progress',
    },
  ];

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

  const calories = analytics?.totalCalories ?? 0;
  const streak = analytics?.streak ?? 0;

  return (
    <ScrollView
      className="flex-1 px-6 pt-14"
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}>
      {/* MINIMALIST HEADER */}
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-xs font-semibold tracking-widest" style={{ color: colors.textMuted }}>
            Hey 👋🏻
          </Text>
          <Text className="mt-0.5 text-2xl font-bold tracking-tight" style={{ color: colors.text }}>
            {user?.name || 'Athlete'}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setShowTimeModal(true)}
          className="flex-row items-center rounded-full border px-3.5 py-2"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <Ionicons name="notifications-outline" size={16} color={colors.text} />
          <Text className="ml-1.5 text-xs font-bold" style={{ color: colors.textMuted }}>
            {reminderTime}
          </Text>
        </TouchableOpacity>
      </View>

      {/* COMPACT STATS STRIP */}
      <View className="mt-6 flex-row justify-between">
        <View
          className="w-[48.5%] rounded-2xl border p-4"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textMuted }}>
              Calories
            </Text>
            <MaterialCommunityIcons name="fire" size={16} color={colors.gold} />
          </View>
          <Text className="mt-2 text-2xl font-semibold" style={{ color: colors.text }}>
            {calories}{' '}
            <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
              kcal
            </Text>
          </Text>
        </View>

        <View
          className="w-[48.5%] rounded-2xl border p-4"
          style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <View className="flex-row items-center justify-between">
            <Text
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: colors.textMuted }}>
              Streak
            </Text>
            <Ionicons name="flash" size={15} color={colors.primary} />
          </View>
          <Text className="mt-2 text-2xl font-semibold" style={{ color: colors.text }}>
            {streak}{' '}
            <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
              {streak === 1 ? 'day' : 'days'}
            </Text>
          </Text>
        </View>
      </View>

      {/* TODAY'S SESSION HERO CARD */}
      <View
        className="mt-5 rounded-2xl border p-5"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <View
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: todaySession?.isTodaySkipped
                  ? colors.gold
                  : todaySession?.isTodayCompleted
                    ? colors.success
                    : colors.primary,
              }}
            />
            <Text
              className="ml-2 text-[11px] font-bold uppercase tracking-widest"
              style={{ color: colors.textMuted }}>
              {todaySession?.isTodaySkipped
                ? 'Skipped Today'
                : todaySession?.isTodayCompleted
                  ? 'Completed'
                  : todaySession
                    ? `Day ${todaySession.dayNumber} of ${todaySession.splitDays}`
                    : 'Freestyle'}
            </Text>
          </View>

          {todaySession?.isRolledOver && (
            <Text className="text-[11px] font-bold" style={{ color: colors.gold }}>
              Rolled Over
            </Text>
          )}
        </View>

        <Text className="mt-2 text-2xl font-bold" style={{ color: colors.text }}>
          {todaySession ? todaySession.dayTitle : 'Quick Workout Session'}
        </Text>

        <Text className="mt-1 text-xs font-medium" style={{ color: colors.textMuted }}>
          {todaySession && todaySession.exercises
            ? `${todaySession.exercises.length} exercises • ${
                todaySession.targetMuscles?.join(', ') || todaySession.planName
              }`
            : 'Start an open session and log exercises on the fly.'}
        </Text>

        {/* STATUS OR ACTION */}
        {todaySession?.isTodaySkipped ? (
          <View className="mt-4 rounded-xl border border-[#F2C94C]/25 bg-[#F2C94C]/10 px-3.5 py-3">
            <Text className="text-xs font-semibold text-[#F2C94C]">
              Rescheduled for tomorrow so your split stays on track.
            </Text>
          </View>
        ) : todaySession?.isTodayCompleted ? (
          <View className="mt-4 flex-row items-center rounded-xl border border-[#10B981]/25 bg-[#10B981]/10 px-3.5 py-3">
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text className="ml-2 text-xs font-semibold text-[#10B981]">
              Great work today. Recover for your next session.
            </Text>
          </View>
        ) : (
          <View className="mt-5 flex-row items-center">
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                if (todaySession) {
                  handleStartWorkoutSession(todaySession);
                } else {
                  handleStartWorkoutSession({
                    planId: 'custom-freestyle',
                    planName: 'Freestyle Workout',
                    dayNumber: 1,
                    dayTitle: 'Quick Workout Session',
                    isRestDay: false,
                    targetMuscles: ['Full Body'],
                    exercises: [],
                  });
                }
              }}
              className="flex-1 flex-row items-center justify-center rounded-xl bg-[#2D9CDB] py-3.5">
              <Ionicons name="play" size={15} color="#121417" />
              <Text className="ml-1.5 text-md font-bold text-[#121417]">
                {todaySession ? 'Start Workout' : 'Start Session'}
              </Text>
            </TouchableOpacity>

            {todaySession ? (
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
                          const res = await useWorkoutPlanStore.getState().skipTodaySession();
                          if (res.success) {
                            Alert.alert(
                              'Rescheduled',
                              `"${res.skippedDayTitle}" moved to tomorrow.`
                            );
                          }
                        },
                      },
                    ]
                  );
                }}
                className="ml-2.5 rounded-xl border px-4 py-3.5"
                style={{ backgroundColor: colors.surfaceSubtle, borderColor: colors.border }}>
                <Text className="text-xs font-bold" style={{ color: colors.textMuted }}>
                  Skip
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => navigation?.navigate('CreateEditWorkoutPlan')}
                className="ml-2.5 rounded-xl border px-4 py-3.5"
                style={{ backgroundColor: colors.surfaceSubtle, borderColor: colors.border }}>
                <Text className="text-xs font-bold" style={{ color: colors.text }}>
                  New Plan
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* COMPACT TOMORROW FOOTER */}
        {tomorrowSession && (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate('WorkoutPlans')}
            className="mt-4 flex-row items-center justify-between border-t pt-3.5"
            style={{ borderColor: colors.border }}>
            <Text className="text-xs font-medium" style={{ color: colors.textMuted }} numberOfLines={1}>
              Tomorrow:{' '}
              <Text className="font-bold" style={{ color: colors.text }}>
                {tomorrowSession.dayTitle}
              </Text>
            </Text>
            <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* ACTIVE ROUTINE */}
      <View className="mt-6 flex-row items-center justify-between">
        <Text
          className="text-xs font-semibold uppercase tracking-widest"
          style={{ color: colors.textMuted }}>
          Active Routine
        </Text>
        <TouchableOpacity onPress={() => navigation?.navigate('WorkoutPlans')}>
          <Text className="text-xs font-bold" style={{ color: colors.primary }}>
            View All
          </Text>
        </TouchableOpacity>
      </View>

      <View
        className="mt-2.5 rounded-2xl border p-4"
        style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        {activePlan ? (
          <>
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-base font-bold" style={{ color: colors.text }} numberOfLines={1}>
                  {activePlan.name}
                </Text>
                <Text className="mt-0.5 text-xs font-medium" style={{ color: colors.textMuted }}>
                  {activePlan.splitDays || 6}-Day Split • {activePlan.goal || 'Build Muscle'}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => navigation.navigate('WorkoutPlanDetail', { plan: activePlan })}
                className="rounded-xl border px-3 py-2"
                style={{ backgroundColor: colors.surfaceSubtle, borderColor: colors.border }}>
                <Text className="text-xs font-bold" style={{ color: colors.text }}>
                  Open
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mt-3.5 flex-row">
              {(activePlan.days || []).map((d) => {
                const isToday = todaySession && todaySession.dayNumber === d.dayNumber;
                const isTodaySkipped = isToday && todaySession?.isTodaySkipped;
                const isTodayCompleted = isToday && todaySession?.isTodayCompleted;

                return (
                  <TouchableOpacity
                    key={d.dayNumber}
                    onPress={() => navigation.navigate('WorkoutPlanDetail', { plan: activePlan })}
                    className="mr-2 rounded-lg border px-2.5 py-1.5"
                    style={{
                      borderColor: isTodaySkipped
                        ? colors.gold
                        : isTodayCompleted
                          ? colors.success
                          : isToday
                            ? colors.primaryBorder
                            : colors.border,
                      backgroundColor: isToday ? colors.primarySoft : colors.surfaceSubtle,
                    }}>
                    <Text
                      className="text-[11px] font-bold"
                      style={{
                        color: isTodaySkipped
                          ? colors.gold
                          : isTodayCompleted
                            ? colors.success
                            : isToday
                              ? colors.primary
                              : colors.textMuted,
                      }}>
                      D{d.dayNumber} • {d.isRestDay ? 'Rest' : d.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        ) : (
          <View className="flex-row items-center justify-between py-1">
            <View className="flex-1 pr-3">
              <Text className="text-sm font-bold" style={{ color: colors.text }}>
                No active routine
              </Text>
              <Text className="mt-0.5 text-xs" style={{ color: colors.textMuted }}>
                Create a custom split or load a preset.
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('CreateEditWorkoutPlan')}
              className="rounded-xl border px-3.5 py-2"
              style={{ backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }}>
              <Text className="text-xs font-bold" style={{ color: colors.primary }}>
                Create
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* MINIMALIST QUICK ACTIONS BAR */}
      <Text
        className="mt-6 text-xs font-semibold uppercase tracking-widest"
        style={{ color: colors.textMuted }}>
        Quick Actions
      </Text>

      <View className="mt-2.5 flex-row justify-between">
        {quickActions.map((item) => (
          <TouchableOpacity
            key={item.label}
            activeOpacity={0.75}
            onPress={() => {
              if (item.action) item.action();
              else if (item.route) navigation?.navigate(item.route);
            }}
            className="w-[23.5%] items-center rounded-2xl border py-3.5"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            {item.icon(item.color)}
            <Text className="mt-2 text-[11px] font-bold" style={{ color: colors.text }}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* REMINDER TIME PICKER MODAL */}
      <Modal visible={showTimeModal} transparent animationType="fade">
        <View className="flex-1 items-center justify-center bg-black/75 px-6">
          <View
            className="w-full rounded-3xl border p-6"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <View
              className="flex-row items-center justify-between pb-3 border-b"
              style={{ borderColor: colors.border }}>
              <Text className="text-base font-black" style={{ color: colors.text }}>
                Daily Reminder
              </Text>
              <TouchableOpacity onPress={() => setShowTimeModal(false)}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Text className="my-3 text-xs" style={{ color: colors.textMuted }}>
              Choose when to receive your daily workout reminder.
            </Text>

            {reminderOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                onPress={async () => {
                  await setReminderTime(opt.value);
                  setShowTimeModal(false);
                  Alert.alert('Reminder Updated', `Daily reminder set for ${opt.label}.`);
                }}
                className="my-1 flex-row items-center justify-between rounded-xl border px-3.5 py-3"
                style={{
                  borderColor: reminderTime === opt.value ? colors.primaryBorder : colors.border,
                  backgroundColor: reminderTime === opt.value ? colors.primarySoft : colors.bg,
                }}>
                <Text className="text-sm font-bold" style={{ color: colors.text }}>
                  {opt.label}
                </Text>
                {reminderTime === opt.value && (
                  <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              onPress={handleTestNotification}
              className="mt-3 items-center rounded-xl border py-3"
              style={{ backgroundColor: colors.surfaceSubtle, borderColor: colors.border }}>
              <Text className="text-xs font-bold" style={{ color: colors.primary }}>
                Send Test Notification
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
