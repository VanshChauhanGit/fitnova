import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Dimensions,
  ScrollView,
  TouchableOpacity,
  Alert,
  LayoutAnimation,
  Platform,
  UIManager,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import useWorkoutStore from '../../store/workoutStore';
import useAuthStore from '../../store/authStore';
import { useAppTheme } from '../../store/themeStore';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const screenWidth = Dimensions.get('window').width;

export default function ProgressScreen({ navigation }) {
  const { colors, isDark } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const {
    workoutHistory,
    analytics,
    fetchWorkoutHistory,
    fetchAnalytics,
    deleteWorkoutFromHistory,
  } = useWorkoutStore();

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'exercise' | 'history'
  const [timeFrame, setTimeFrame] = useState('all'); // '7d' | '30d' | 'all'
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'push' | 'pull' | 'legs' | 'quick'
  const [expandedMap, setExpandedMap] = useState({});
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [exerciseSearch, setExerciseSearch] = useState('');

  useEffect(() => {
    fetchWorkoutHistory();
    fetchAnalytics();
  }, []);

  const toggleExpand = (id) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const formatSeconds = (totalSec) => {
    if (!totalSec || isNaN(totalSec)) return '0m';
    const mins = Math.floor(totalSec / 60);
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    if (hrs > 0) {
      return `${hrs}h ${remMins}m`;
    }
    return `${mins}m ${totalSec % 60}s`;
  };

  const formatDate = (isoStr) => {
    if (!isoStr) return 'Recent';
    try {
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return 'Recent';

      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();

      const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (isToday) {
        return `Today at ${timeStr}`;
      }

      const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      return `${dateStr} • ${timeStr}`;
    } catch (_e) {
      return 'Recent';
    }
  };

  const historyList = useMemo(() => (Array.isArray(workoutHistory) ? workoutHistory : []), [workoutHistory]);

  // Filter history by time frame
  const filteredTimeHistory = useMemo(() => {
    if (timeFrame === 'all') return historyList;
    const now = new Date();
    const daysLimit = timeFrame === '7d' ? 7 : 30;
    return historyList.filter((w) => {
      const date = new Date(w.createdAt || Date.now());
      const diffMs = now.getTime() - date.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      return diffDays <= daysLimit;
    });
  }, [historyList, timeFrame]);

  // Calculate overall metrics
  const { totalVolumeKg, totalTimeSec, totalWorkoutsCount, muscleDist, prHallOfFame, allExercises } = useMemo(() => {
    let volume = 0;
    let timeSec = 0;
    const muscleMap = {};
    const exercisePRs = {};

    filteredTimeHistory.forEach((w) => {
      timeSec += w.duration || 0;
      (w.exercises || []).forEach((ex) => {
        const bodyPart = ex.bodyPart || 'General';
        muscleMap[bodyPart] = (muscleMap[bodyPart] || 0) + (ex.sets ? ex.sets.length : 1);

        (ex.sets || []).forEach((s) => {
          if (s.completed || s.completed === undefined) {
            const weight = parseFloat(s.weight) || 0;
            const reps = parseInt(s.reps, 10) || 0;
            volume += weight * reps;

            if (ex.name && weight > 0) {
              if (!exercisePRs[ex.name] || weight > exercisePRs[ex.name].maxWeight) {
                exercisePRs[ex.name] = {
                  exerciseName: ex.name,
                  bodyPart,
                  maxWeight: weight,
                  reps,
                  date: w.createdAt,
                };
              }
            }
          }
        });
      });
    });

    const prList = Object.values(exercisePRs).sort((a, b) => b.maxWeight - a.maxWeight);

    // Get unique list of exercise names
    const exerciseNamesList = Array.from(
      new Set(historyList.flatMap((w) => (w.exercises || []).map((ex) => ex.name)).filter(Boolean))
    );

    return {
      totalVolumeKg: volume,
      totalTimeSec: timeSec,
      totalWorkoutsCount: filteredTimeHistory.length,
      muscleDist: muscleMap,
      prHallOfFame: prList.slice(0, 4),
      allExercises: exerciseNamesList.length > 0 ? exerciseNamesList : ['Barbell Bench Press', 'Barbell Back Squat', 'Conventional Deadlift', 'Incline Dumbbell Press', 'Lat Pulldowns', 'Bicep Curls'],
    };
  }, [filteredTimeHistory, historyList]);

  // Auto-select first exercise if none selected
  useEffect(() => {
    if (!selectedExercise && allExercises.length > 0) {
      setSelectedExercise(allExercises[0]);
    }
  }, [allExercises, selectedExercise]);

  // EXERCISE-SPECIFIC PROGRESS CALCULATION
  const exerciseProgressData = useMemo(() => {
    if (!selectedExercise) return null;

    // Filter workout logs containing selected exercise sorted chronologically
    const chronologicalHistory = [...historyList].reverse();
    const exerciseLogs = [];

    chronologicalHistory.forEach((w) => {
      const matchEx = (w.exercises || []).find((e) => e.name?.toLowerCase() === selectedExercise?.toLowerCase());
      if (matchEx) {
        const completedSets = (matchEx.sets || []).filter((s) => s.completed || s.completed === undefined);
        let maxW = 0;
        let sessionVol = 0;
        let bestSet = null;

        completedSets.forEach((s) => {
          const wgt = parseFloat(s.weight) || 0;
          const rps = parseInt(s.reps, 10) || 0;
          sessionVol += wgt * rps;
          if (wgt >= maxW) {
            maxW = wgt;
            bestSet = { weight: wgt, reps: rps };
          }
        });

        const est1RM = bestSet ? Math.round(bestSet.weight * (1 + bestSet.reps / 30)) : 0;

        exerciseLogs.push({
          date: w.createdAt,
          workoutTitle: w.title || w.name || 'Workout Session',
          maxWeight: maxW,
          totalVolume: sessionVol,
          est1RM,
          bestSet,
          sets: completedSets,
          bodyPart: matchEx.bodyPart || 'General',
        });
      }
    });

    if (exerciseLogs.length === 0) return null;

    const maxWeightEver = Math.max(...exerciseLogs.map((l) => l.maxWeight));
    const max1RMEver = Math.max(...exerciseLogs.map((l) => l.est1RM));
    const totalExerciseSets = exerciseLogs.reduce((acc, l) => acc + l.sets.length, 0);

    const firstWeight = exerciseLogs[0].maxWeight || 1;
    const lastWeight = exerciseLogs[exerciseLogs.length - 1].maxWeight || 1;
    const growthPercent = Math.round(((lastWeight - firstWeight) / firstWeight) * 100);

    // Chart labels and points
    const labels = exerciseLogs.slice(-6).map((l) => {
      const d = new Date(l.date || Date.now());
      return `${d.getMonth() + 1}/${d.getDate()}`;
    });

    const weightPoints = exerciseLogs.slice(-6).map((l) => l.maxWeight);

    return {
      name: selectedExercise,
      logs: exerciseLogs,
      maxWeightEver,
      max1RMEver,
      totalExerciseSets,
      growthPercent,
      chartLabels: labels.length > 0 ? labels : ['Day 1'],
      chartPoints: weightPoints.length > 0 ? weightPoints : [0],
    };
  }, [selectedExercise, historyList]);

  // Overall volume chart data setup
  const chartWorkouts = useMemo(() => [...filteredTimeHistory].reverse().slice(-7), [filteredTimeHistory]);

  const chartLabels = useMemo(() => {
    if (chartWorkouts.length === 0) return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return chartWorkouts.map((w, idx) => {
      const d = new Date(w.createdAt || Date.now());
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return chartWorkouts.length <= 5 ? days[d.getDay()] : `S${idx + 1}`;
    });
  }, [chartWorkouts]);

  const chartDataPoints = useMemo(() => {
    if (chartWorkouts.length === 0) return [0, 0, 0, 0, 0, 0, 0];
    return chartWorkouts.map((w) => {
      let vol = 0;
      (w.exercises || []).forEach((ex) => {
        (ex.sets || []).forEach((s) => {
          if (s.completed || s.completed === undefined) {
            vol += (parseFloat(s.weight) || 0) * (parseInt(s.reps, 10) || 0);
          }
        });
      });
      return Math.round(vol);
    });
  }, [chartWorkouts]);

  // Filter history list for History Tab
  const filteredHistoryFeed = useMemo(() => {
    return filteredTimeHistory.filter((w) => {
      if (activeFilter === 'all') return true;
      const title = (w.title || '').toLowerCase();
      if (activeFilter === 'push') return title.includes('push');
      if (activeFilter === 'pull') return title.includes('pull');
      if (activeFilter === 'legs') return title.includes('leg');
      if (activeFilter === 'quick') return title.includes('quick') || title.includes('freestyle');
      return true;
    });
  }, [filteredTimeHistory, activeFilter]);

  const handleDeleteWorkout = (workout) => {
    const workoutId = workout.id || workout._id;
    Alert.alert(
      'Delete Workout Entry',
      `Are you sure you want to delete "${workout.title || 'Workout Session'}" from your history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const res = await deleteWorkoutFromHistory(workoutId);
            if (res.success) {
              Alert.alert('Deleted', 'Workout session removed from history.');
            }
          },
        },
      ]
    );
  };

  const filteredExerciseList = allExercises.filter((ex) =>
    ex.toLowerCase().includes(exerciseSearch.toLowerCase())
  );

  const chartConfig = useMemo(
    () => ({
      backgroundGradientFrom: colors.surface,
      backgroundGradientTo: colors.surface,
      decimalPlaces: 0,
      color: (opacity = 1) =>
        isDark ? `rgba(45, 156, 219, ${opacity})` : `rgba(2, 132, 199, ${opacity})`,
      labelColor: () => colors.textMuted,
      propsForBackgroundLines: {
        stroke: colors.border,
      },
      style: {
        borderRadius: 16,
      },
      propsForDots: {
        r: '5',
        strokeWidth: '2.5',
        stroke: colors.primary,
        fill: colors.bg,
      },
    }),
    [colors, isDark]
  );

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ backgroundColor: colors.bg }}>
      <ScrollView
        className="flex-1 px-4 pt-14"
        style={{ backgroundColor: colors.bg }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
      {/* HEADER BAR */}
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-3xl font-black" style={{ color: colors.text }}>
            Analytics & Progress
          </Text>
          <Text className="mt-0.5 text-xs font-bold" style={{ color: colors.textMuted }}>
            Performance metrics & exercise progression
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation?.navigate && navigation.navigate('Tabs', { screen: 'Dashboard' })}
          className="rounded-2xl bg-[#2D9CDB] px-3.5 py-2 shadow-sm border border-[#2D9CDB] flex-row items-center">
          <Ionicons name="play" size={14} color="#121417" style={{ marginRight: 4 }} />
          <Text className="text-xs font-black text-[#121417] uppercase">Start</Text>
        </TouchableOpacity>
      </View>

      {/* NAVIGATION MODE TABS */}
      <View
        className="mt-5 flex-row rounded-2xl p-1 border shadow-xs"
        style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
        {[
          { key: 'overview', label: '📊 Overview' },
          { key: 'exercise', label: '🏋️ Exercise Stats' },
          { key: 'history', label: '📜 Log History' },
        ].map((tab) => {
          const isActiveTab = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              className={`flex-1 py-2.5 rounded-xl items-center justify-center ${
                isActiveTab ? 'bg-[#2D9CDB] shadow-sm' : 'bg-transparent'
              }`}>
              <Text
                className={`text-xs font-extrabold ${isActiveTab ? 'text-[#121417]' : ''}`}
                style={!isActiveTab ? { color: colors.textMuted } : undefined}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* TIMEFRAME SELECTOR */}
      <View className="mt-4 flex-row items-center justify-between">
        <Text className="text-xs font-black uppercase tracking-wider" style={{ color: colors.textMuted }}>
          Time Period:
        </Text>
        <View
          className="flex-row rounded-xl p-1 border"
          style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
          {[
            { key: '7d', label: '7 Days' },
            { key: '30d', label: '30 Days' },
            { key: 'all', label: 'All Time' },
          ].map((tf) => (
            <TouchableOpacity
              key={tf.key}
              onPress={() => setTimeFrame(tf.key)}
              className={`px-3 py-1 rounded-lg ${
                timeFrame === tf.key ? 'bg-[#2D9CDB]/15 border border-[#2D9CDB]/30' : ''
              }`}>
              <Text
                className="text-[11px] font-extrabold"
                style={{ color: timeFrame === tf.key ? colors.primary : colors.textMuted }}>
                {tf.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <View className="mt-4">
          {/* STAT CARDS GRID */}
          <View className="flex-row flex-wrap justify-between">
            {/* Workouts Logged */}
            <View
              className="mb-3.5 w-[48%] rounded-3xl border p-4 shadow-sm"
              style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-extrabold" style={{ color: colors.textMuted }}>
                  Workouts Logged
                </Text>
                <View className="rounded-xl bg-[#2D9CDB]/15 p-2 border border-[#2D9CDB]/20">
                  <MaterialCommunityIcons name="dumbbell" size={18} color={colors.primary} />
                </View>
              </View>
              <Text className="mt-2 text-3xl font-black" style={{ color: colors.text }}>
                {totalWorkoutsCount}
              </Text>
              <Text className="mt-0.5 text-[11px] font-bold" style={{ color: colors.primary }}>
                Completed sessions
              </Text>
            </View>

            {/* Total Volume */}
            <View
              className="mb-3.5 w-[48%] rounded-3xl border p-4 shadow-sm"
              style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-extrabold" style={{ color: colors.textMuted }}>
                  Total Volume
                </Text>
                <View className="rounded-xl bg-[#F2C94C]/15 p-2 border border-[#F2C94C]/25">
                  <MaterialCommunityIcons name="weight-kilogram" size={18} color={colors.gold} />
                </View>
              </View>
              <Text className="mt-2 text-3xl font-black" style={{ color: colors.text }}>
                {totalVolumeKg >= 1000 ? `${(totalVolumeKg / 1000).toFixed(1)}t` : `${Math.round(totalVolumeKg)}kg`}
              </Text>
              <Text className="mt-0.5 text-[11px] font-bold" style={{ color: colors.gold }}>
                Weight lifted total
              </Text>
            </View>

            {/* Active Time */}
            <View
              className="mb-3.5 w-[48%] rounded-3xl border p-4 shadow-sm"
              style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-extrabold" style={{ color: colors.textMuted }}>
                  Active Time
                </Text>
                <View className="rounded-xl bg-[#2D9CDB]/15 p-2 border border-[#2D9CDB]/20">
                  <Ionicons name="timer-outline" size={18} color={colors.primary} />
                </View>
              </View>
              <Text className="mt-2 text-3xl font-black" style={{ color: colors.text }}>
                {formatSeconds(totalTimeSec)}
              </Text>
              <Text className="mt-0.5 text-[11px] font-bold" style={{ color: colors.primary }}>
                Time in gym
              </Text>
            </View>

            {/* Streak */}
            <View
              className="mb-3.5 w-[48%] rounded-3xl border p-4 shadow-sm"
              style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-extrabold" style={{ color: colors.textMuted }}>
                  Streak
                </Text>
                <View className="rounded-xl bg-[#F2C94C]/15 p-2 border border-[#F2C94C]/25">
                  <Ionicons name="flame" size={18} color={colors.gold} />
                </View>
              </View>
              <Text className="mt-2 text-3xl font-black" style={{ color: colors.text }}>
                {analytics?.streak || (totalWorkoutsCount > 0 ? 1 : 0)}{' '}
                <Text className="text-base font-bold">Days</Text>
              </Text>
              <Text className="mt-0.5 text-[11px] font-bold" style={{ color: colors.gold }}>
                Consistency 🔥
              </Text>
            </View>
          </View>

          {/* MAIN VOLUME PROGRESSION GRAPH CARD */}
          <View
            className="mt-1 rounded-3xl border p-5 shadow-md"
            style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
            <View className="flex-row items-center justify-between mb-3">
              <View>
                <Text className="text-lg font-black" style={{ color: colors.text }}>
                  Volume Lifted Trend
                </Text>
                <Text className="text-xs font-bold" style={{ color: colors.textMuted }}>
                  Cumulative kg per workout session
                </Text>
              </View>
              <View className="flex-row items-center rounded-xl bg-[#2D9CDB]/15 px-3 py-1 border border-[#2D9CDB]/25">
                <Ionicons name="trending-up" size={15} color={colors.primary} />
                <Text className="ml-1 text-xs font-black" style={{ color: colors.primary }}>
                  kg Volume
                </Text>
              </View>
            </View>

            <LineChart
              data={{
                labels: chartLabels,
                datasets: [
                  {
                    data: chartDataPoints.length > 0 ? chartDataPoints : [0, 0, 0, 0, 0],
                  },
                ],
              }}
              width={screenWidth - 64}
              height={200}
              yAxisSuffix="kg"
              chartConfig={chartConfig}
              bezier
              style={{
                borderRadius: 16,
                marginVertical: 8,
              }}
            />
          </View>

          {/* PR HALL OF FAME / TOP RECORDS */}
          {prHallOfFame.length > 0 && (
            <View
              className="mt-5 rounded-3xl border border-[#F2C94C]/25 p-5 shadow-xs"
              style={{ backgroundColor: colors.surface }}>
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center">
                  <View className="rounded-xl bg-[#F2C94C]/20 p-2 mr-2.5 border border-[#F2C94C]/30">
                    <Ionicons name="trophy" size={20} color={colors.gold} />
                  </View>
                  <View>
                    <Text className="text-base font-black" style={{ color: colors.text }}>
                      Personal Records (PRs)
                    </Text>
                    <Text className="text-xs font-bold" style={{ color: colors.gold }}>
                      Your heaviest peak lifts logged
                    </Text>
                  </View>
                </View>
              </View>

              <View className="space-y-2">
                {prHallOfFame.map((pr, idx) => (
                  <View
                    key={idx}
                    className="flex-row items-center justify-between rounded-2xl p-3 border shadow-xs mb-2"
                    style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
                    <View className="flex-row items-center">
                      <Text className="text-xs font-black mr-2.5" style={{ color: colors.gold }}>
                        #{idx + 1}
                      </Text>
                      <View>
                        <Text className="text-sm font-black" style={{ color: colors.text }}>
                          {pr.exerciseName}
                        </Text>
                        <Text className="text-[11px] font-bold" style={{ color: colors.textMuted }}>
                          {pr.bodyPart} • Best: {pr.maxWeight}kg × {pr.reps} reps
                        </Text>
                      </View>
                    </View>
                    <View className="rounded-xl bg-[#F2C94C]/15 px-3 py-1.5 border border-[#F2C94C]/25">
                      <Text className="text-xs font-black" style={{ color: colors.gold }}>
                        {pr.maxWeight} kg
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* MUSCLE GROUP DISTRIBUTION */}
          {Object.keys(muscleDist).length > 0 && (
            <View
              className="mt-5 rounded-3xl border p-5 shadow-xs mb-8"
              style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
              <Text className="text-base font-black" style={{ color: colors.text }}>
                Muscle Group Focus
              </Text>
              <Text className="text-xs font-bold mb-3.5" style={{ color: colors.textMuted }}>
                Distribution of completed sets
              </Text>

              {Object.entries(muscleDist).map(([muscle, count]) => {
                const totalSets = Object.values(muscleDist).reduce((a, b) => a + b, 0);
                const percent = Math.round((count / (totalSets || 1)) * 100);

                return (
                  <View key={muscle} className="mb-3">
                    <View className="flex-row items-center justify-between mb-1">
                      <Text className="text-xs font-extrabold" style={{ color: colors.text }}>
                        {muscle}
                      </Text>
                      <Text className="text-xs font-black" style={{ color: colors.primary }}>
                        {count} sets ({percent}%)
                      </Text>
                    </View>
                    <View
                      className="h-2.5 w-full rounded-full overflow-hidden border"
                      style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
                      <View
                        className="h-full rounded-full bg-[#2D9CDB]"
                        style={{ width: `${percent}%` }}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* TAB 2: EXERCISE-SPECIFIC PROGRESS */}
      {activeTab === 'exercise' && (
        <View className="mt-4 mb-10">
          <Text className="text-base font-black mb-1" style={{ color: colors.text }}>
            Select Exercise to Analyze
          </Text>
          <Text className="text-xs font-bold mb-3" style={{ color: colors.textMuted }}>
            Track individual exercise progression, 1RM estimates & historical sets
          </Text>

          {/* SEARCH & HORIZONTAL EXERCISE SELECTOR CHIPS */}
          <View
            className="mb-3 rounded-2xl p-2.5 border flex-row items-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
            <Ionicons name="search" size={18} color={colors.primary} style={{ marginRight: 8 }} />
            <TextInput
              value={exerciseSearch}
              onChangeText={setExerciseSearch}
              placeholder="Search exercise (e.g., Bench Press, Squat)..."
              placeholderTextColor={colors.textMuted}
              className="flex-1 text-xs font-bold"
              style={{ color: colors.text }}
            />
            {exerciseSearch.length > 0 && (
              <TouchableOpacity onPress={() => setExerciseSearch('')}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row mb-4">
            {filteredExerciseList.map((exName) => {
              const isSelected = selectedExercise?.toLowerCase() === exName.toLowerCase();
              return (
                <TouchableOpacity
                  key={exName}
                  onPress={() => setSelectedExercise(exName)}
                  className={`mr-2 rounded-xl border px-3.5 py-2 ${
                    isSelected ? 'border-[#2D9CDB] bg-[#2D9CDB]' : 'shadow-xs'
                  }`}
                  style={
                    !isSelected
                      ? { backgroundColor: colors.surface, borderColor: colors.borderStrong }
                      : undefined
                  }>
                  <Text
                    className={`text-xs font-extrabold ${isSelected ? 'text-[#121417]' : ''}`}
                    style={!isSelected ? { color: colors.textMuted } : undefined}>
                    {exName}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* SELECTED EXERCISE DETAILED PROGRESS CARD */}
          {exerciseProgressData ? (
            <View>
              {/* EXERCISE TITLE HEADER */}
              <View
                className="rounded-3xl border p-5 shadow-md mb-4"
                style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
                <View
                  className="flex-row items-center justify-between pb-3 border-b"
                  style={{ borderColor: colors.borderStrong }}>
                  <View className="flex-1">
                    <Text className="text-xl font-black" style={{ color: colors.text }}>
                      {exerciseProgressData.name}
                    </Text>
                    <Text className="text-xs font-bold mt-0.5" style={{ color: colors.primary }}>
                      Target Body Part: {exerciseProgressData.logs[0]?.bodyPart || 'General'}
                    </Text>
                  </View>
                  <View className="rounded-2xl bg-[#2D9CDB]/15 px-3 py-1.5 border border-[#2D9CDB]/25">
                    <Text className="text-xs font-black" style={{ color: colors.primary }}>
                      {exerciseProgressData.growthPercent >= 0
                        ? `+${exerciseProgressData.growthPercent}%`
                        : `${exerciseProgressData.growthPercent}%`}{' '}
                      Strength
                    </Text>
                  </View>
                </View>

                {/* EXERCISE METRIC BADGES */}
                <View className="mt-4 flex-row flex-wrap justify-between">
                  {/* Max Weight Ever */}
                  <View
                    className="mb-3 w-[48%] rounded-2xl p-3.5 border"
                    style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
                    <Text className="text-[11px] font-extrabold" style={{ color: colors.textMuted }}>
                      Peak Weight Lifted
                    </Text>
                    <Text className="mt-1 text-2xl font-black" style={{ color: colors.text }}>
                      {exerciseProgressData.maxWeightEver} <Text className="text-xs font-bold">kg</Text>
                    </Text>
                    <Text className="text-[10px] font-bold mt-0.5" style={{ color: colors.primary }}>
                      Personal Record (PR)
                    </Text>
                  </View>

                  {/* Estimated 1RM */}
                  <View
                    className="mb-3 w-[48%] rounded-2xl p-3.5 border"
                    style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
                    <Text className="text-[11px] font-extrabold" style={{ color: colors.textMuted }}>
                      Est. 1RM (One Rep Max)
                    </Text>
                    <Text className="mt-1 text-2xl font-black" style={{ color: colors.text }}>
                      {exerciseProgressData.max1RMEver} <Text className="text-xs font-bold">kg</Text>
                    </Text>
                    <Text className="text-[10px] font-bold mt-0.5" style={{ color: colors.primary }}>
                      Calculated Max Strength
                    </Text>
                  </View>

                  {/* Total Sets */}
                  <View
                    className="w-[48%] rounded-2xl p-3.5 border"
                    style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
                    <Text className="text-[11px] font-extrabold" style={{ color: colors.textMuted }}>
                      Total Sets Done
                    </Text>
                    <Text className="mt-1 text-2xl font-black" style={{ color: colors.text }}>
                      {exerciseProgressData.totalExerciseSets} <Text className="text-xs font-bold">sets</Text>
                    </Text>
                    <Text className="text-[10px] font-bold mt-0.5" style={{ color: colors.primary }}>
                      Completed in history
                    </Text>
                  </View>

                  {/* Total Sessions */}
                  <View
                    className="w-[48%] rounded-2xl p-3.5 border"
                    style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
                    <Text className="text-[11px] font-extrabold" style={{ color: colors.textMuted }}>
                      Logged Sessions
                    </Text>
                    <Text className="mt-1 text-2xl font-black" style={{ color: colors.text }}>
                      {exerciseProgressData.logs.length} <Text className="text-xs font-bold">workouts</Text>
                    </Text>
                    <Text className="text-[10px] font-bold mt-0.5" style={{ color: colors.primary }}>
                      Occurrences
                    </Text>
                  </View>
                </View>
              </View>

              {/* EXERCISE PROGRESSION LINE CHART */}
              <View
                className="rounded-3xl border p-5 shadow-md mb-5"
                style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-base font-black" style={{ color: colors.text }}>
                    Peak Weight Progression Graph
                  </Text>
                  <View className="rounded-lg bg-[#2D9CDB]/15 px-2.5 py-1">
                    <Text className="text-[10px] font-black" style={{ color: colors.primary }}>
                      kg Lifted
                    </Text>
                  </View>
                </View>
                <Text className="text-xs font-bold mb-3" style={{ color: colors.textMuted }}>
                  Max weight lifted per session over time
                </Text>

                <LineChart
                  data={{
                    labels: exerciseProgressData.chartLabels,
                    datasets: [{ data: exerciseProgressData.chartPoints }],
                  }}
                  width={screenWidth - 64}
                  height={190}
                  yAxisSuffix="kg"
                  chartConfig={chartConfig}
                  bezier
                  style={{ borderRadius: 16, marginVertical: 4 }}
                />
              </View>

              {/* EXERCISE HISTORY LOG TABLE */}
              <View
                className="rounded-3xl border p-5 shadow-sm"
                style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
                <Text className="text-base font-black mb-3" style={{ color: colors.text }}>
                  {selectedExercise} History Log
                </Text>

                {exerciseProgressData.logs.map((logItem, logIdx) => (
                  <View
                    key={logIdx}
                    className="mb-3 rounded-2xl border p-3.5"
                    style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
                    <View
                      className="flex-row items-center justify-between pb-2 border-b"
                      style={{ borderColor: colors.borderStrong }}>
                      <View>
                        <Text className="text-xs font-black" style={{ color: colors.text }}>
                          {logItem.workoutTitle}
                        </Text>
                        <Text className="text-[10px] font-bold" style={{ color: colors.textMuted }}>
                          {formatDate(logItem.date)}
                        </Text>
                      </View>
                      <View className="rounded-xl bg-[#2D9CDB] px-2.5 py-1">
                        <Text className="text-[10px] font-black text-[#121417]">
                          Max: {logItem.maxWeight}kg
                        </Text>
                      </View>
                    </View>

                    <View className="mt-2.5 flex-row flex-wrap gap-1.5">
                      {logItem.sets.map((s, sIdx) => (
                        <View
                          key={sIdx}
                          className="rounded-xl border px-2.5 py-1 flex-row items-center shadow-xs"
                          style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
                          <Text className="text-[10px] font-bold mr-1" style={{ color: colors.primary }}>
                            Set {sIdx + 1}:
                          </Text>
                          <Text className="text-[11px] font-extrabold" style={{ color: colors.text }}>
                            {s.weight || 0}kg × {s.reps || 0} reps
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View
              className="rounded-3xl border border-dashed p-8 items-center mt-2 shadow-xs"
              style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
              <MaterialCommunityIcons name="dumbbell" size={40} color={colors.primary} />
              <Text className="text-base font-black mt-3" style={{ color: colors.text }}>
                No Exercise Logs Found
              </Text>
              <Text className="text-xs text-center mt-1" style={{ color: colors.textMuted }}>
                Select an exercise from the list above or log a workout session containing this exercise to view full analytics!
              </Text>
            </View>
          )}
        </View>
      )}

      {/* TAB 3: WORKOUT HISTORY LOG */}
      {activeTab === 'history' && (
        <View className="mt-4 mb-10">
          {/* FILTER CHIPS */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row mb-4">
            {[
              { key: 'all', label: 'All Sessions' },
              { key: 'push', label: 'Push Routine' },
              { key: 'pull', label: 'Pull Routine' },
              { key: 'legs', label: 'Legs Routine' },
              { key: 'quick', label: 'Quick / Freestyle' },
            ].map((chip) => {
              const isSelected = activeFilter === chip.key;
              return (
                <TouchableOpacity
                  key={chip.key}
                  onPress={() => setActiveFilter(chip.key)}
                  className={`mr-2 rounded-xl border px-3.5 py-2 ${
                    isSelected ? 'border-[#2D9CDB] bg-[#2D9CDB]' : 'shadow-xs'
                  }`}
                  style={
                    !isSelected
                      ? { backgroundColor: colors.surface, borderColor: colors.borderStrong }
                      : undefined
                  }>
                  <Text
                    className={`text-xs font-extrabold ${isSelected ? 'text-[#121417]' : ''}`}
                    style={!isSelected ? { color: colors.textMuted } : undefined}>
                    {chip.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* HISTORY FEED LIST */}
          {filteredHistoryFeed.length === 0 ? (
            <View
              className="rounded-3xl border border-dashed p-8 items-center shadow-xs"
              style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
              <MaterialCommunityIcons name="clipboard-text-outline" size={44} color={colors.primary} />
              <Text className="text-base font-black mt-2" style={{ color: colors.text }}>
                No History Log Found
              </Text>
              <Text className="text-xs text-center mt-1 mb-4" style={{ color: colors.textMuted }}>
                Complete a workout session to log exercise sets, reps, duration, and progressive volume!
              </Text>
            </View>
          ) : (
            filteredHistoryFeed.map((workout, idx) => {
              const workoutId = workout.id || workout._id || `w-${idx}`;
              const isExpanded = !!expandedMap[workoutId];

              let workoutVol = 0;
              let totalSetsCount = 0;
              const exercisesList = workout.exercises || [];

              exercisesList.forEach((ex) => {
                (ex.sets || []).forEach((s) => {
                  if (s.completed || s.completed === undefined) {
                    workoutVol += (parseFloat(s.weight) || 0) * (parseInt(s.reps, 10) || 0);
                    totalSetsCount += 1;
                  }
                });
              });

              return (
                <View
                  key={workoutId}
                  className="mb-4 overflow-hidden rounded-3xl border shadow-sm"
                  style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
                  {/* MAIN CARD ACCORDION BAR */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => toggleExpand(workoutId)}
                    className="p-4 flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1 mr-2">
                      <View className="rounded-2xl bg-[#2D9CDB]/15 p-3 border border-[#2D9CDB]/25 mr-3">
                        <MaterialCommunityIcons name="arm-flex" size={22} color={colors.primary} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-base font-black" style={{ color: colors.text }} numberOfLines={1}>
                          {workout.title || workout.name || 'Workout Session'}
                        </Text>
                        <Text className="text-xs font-medium mt-0.5" style={{ color: colors.textMuted }}>
                          {formatDate(workout.createdAt)}
                        </Text>
                      </View>
                    </View>

                    <View className="items-end">
                      <View
                        className="rounded-full px-2.5 py-1 border flex-row items-center mb-1"
                        style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
                        <Ionicons name="timer-outline" size={13} color={colors.primary} style={{ marginRight: 3 }} />
                        <Text className="text-[11px] font-extrabold" style={{ color: colors.primary }}>
                          {formatSeconds(workout.duration)}
                        </Text>
                      </View>
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={colors.textMuted}
                      />
                    </View>
                  </TouchableOpacity>

                  {/* QUICK STATS SUB-BAR */}
                  <View
                    className="px-4 pb-3 flex-row items-center justify-between border-b"
                    style={{ borderColor: colors.borderStrong }}>
                    <View className="flex-row items-center space-x-2">
                      <Text className="text-xs font-bold" style={{ color: colors.text }}>
                        📊 {exercisesList.length} Exercise{exercisesList.length !== 1 ? 's' : ''}
                      </Text>
                      <Text className="text-xs" style={{ color: colors.textMuted }}>•</Text>
                      <Text className="text-xs font-bold" style={{ color: colors.text }}>
                        {totalSetsCount} Set{totalSetsCount !== 1 ? 's' : ''}
                      </Text>
                    </View>

                    <Text className="text-xs font-extrabold" style={{ color: colors.primary }}>
                      {Math.round(workoutVol)} kg Volume
                    </Text>
                  </View>

                  {/* EXPANDABLE EXERCISE SET BREAKDOWN */}
                  {isExpanded && (
                    <View
                      className="p-4 border-t"
                      style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
                      <Text
                        className="text-[11px] font-extrabold uppercase tracking-wider mb-2.5"
                        style={{ color: colors.textMuted }}>
                        Exercise Details Breakdown
                      </Text>

                      {exercisesList.map((ex, exIdx) => {
                        const completedSets = (ex.sets || []).filter(
                          (s) => s.completed || s.completed === undefined
                        );

                        return (
                          <View
                            key={ex.exerciseId || exIdx}
                            className="mb-3 rounded-2xl border p-3"
                            style={{ backgroundColor: colors.surface, borderColor: colors.borderStrong }}>
                            <View
                              className="flex-row items-center justify-between pb-2 border-b"
                              style={{ borderColor: colors.borderStrong }}>
                              <Text className="text-xs font-extrabold" style={{ color: colors.text }}>
                                {exIdx + 1}. {ex.name}
                              </Text>
                              <View className="rounded-md bg-[#2D9CDB]/15 px-2 py-0.5">
                                <Text className="text-[10px] font-bold uppercase" style={{ color: colors.primary }}>
                                  {ex.bodyPart || 'General'}
                                </Text>
                              </View>
                            </View>

                            <View className="mt-2 flex-row flex-wrap gap-1.5">
                              {completedSets.length === 0 ? (
                                <Text className="text-[11px] italic" style={{ color: colors.textMuted }}>
                                  No sets recorded.
                                </Text>
                              ) : (
                                completedSets.map((s, sIdx) => (
                                  <View
                                    key={sIdx}
                                    className="rounded-xl border px-2.5 py-1 flex-row items-center"
                                    style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.borderStrong }}>
                                    <Text className="text-[10px] font-bold mr-1" style={{ color: colors.primary }}>
                                      S{sIdx + 1}:
                                    </Text>
                                    <Text className="text-[11px] font-extrabold" style={{ color: colors.text }}>
                                      {s.weight || 0}kg × {s.reps || 0}
                                    </Text>
                                  </View>
                                ))
                              )}
                            </View>
                          </View>
                        );
                      })}

                      {/* DELETE ENTRY BUTTON */}
                      <TouchableOpacity
                        onPress={() => handleDeleteWorkout(workout)}
                        className="mt-2 self-end flex-row items-center rounded-xl bg-red-500/10 px-3 py-1.5 border border-red-500/20">
                        <Ionicons name="trash-outline" size={14} color={colors.danger} style={{ marginRight: 4 }} />
                        <Text className="text-xs font-bold text-red-500">Delete Entry</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>
      )}

      <View className="h-32" />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
