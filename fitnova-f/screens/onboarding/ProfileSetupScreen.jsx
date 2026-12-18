import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { validateAge, validateHeight, validateWeight } from '../../utils/validation';
import useAuthStore from '../../store/authStore';
import useGamificationStore from '../../store/gamificationStore';
import { useAppTheme } from '../../store/themeStore';
import XpToast from '../../components/gamification/XpToast';
import PremiumAgePicker from '../../components/onboarding/PremiumAgePicker';
import ScrubSliderPicker from '../../components/onboarding/ScrubSliderPicker';

const goalsData = [
  { label: 'Lose Weight', icon: 'flame-outline', subtitle: 'Burn fat & lean out' },
  { label: 'Build Muscle', icon: 'barbell-outline', subtitle: 'Hypertrophy & size' },
  { label: 'Stay Fit', icon: 'heart-outline', subtitle: 'Energy & longevity' },
  { label: 'Gain Strength', icon: 'flash-outline', subtitle: 'Power & PRs' },
];

const activityLevels = [
  { label: 'Beginner', icon: 'leaf-outline', hint: '0–2x / wk', desc: 'New to structured training' },
  { label: 'Intermediate', icon: 'fitness-outline', hint: '3–4x / wk', desc: 'Consistent weekly routine' },
  { label: 'Advanced', icon: 'trophy-outline', hint: '5+x / wk', desc: 'High volume & intensity' },
];

const STEP_META = {
  1: {
    title: 'Tell us about you',
    subtitle: 'Calibrate your baseline for tailored targets.',
  },
  2: {
    title: 'Your fitness focus',
    subtitle: 'Select up to 2 goals that matter most.',
  },
  3: {
    title: 'Training rhythm',
    subtitle: 'Match your plan to your weekly pace.',
  },
};

const XP_REWARDS = {
  gender: 20,
  age: 25,
  height: 25,
  weight: 25,
  goals: 30,
  activityLevel: 25,
};

const TOTAL_XP = Object.values(XP_REWARDS).reduce((sum, val) => sum + val, 0);

export default function ProfileSetupScreen({ navigation }) {
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const completeProfile = useAuthStore((state) => state.completeProfile);
  const loading = useAuthStore((state) => state.loading);

  const awardXp = useGamificationStore((state) => state.awardXp);
  const unlockBadge = useGamificationStore((state) => state.unlockBadge);
  const recentXpEvent = useGamificationStore((state) => state.recentXpEvent);
  const clearRecentXpEvent = useGamificationStore((state) => state.clearRecentXpEvent);

  const scrollRef = useRef(null);
  const [step, setStep] = useState(1);

  const [age, setAge] = useState(null);
  const [gender, setGender] = useState('Male');
  const [height, setHeight] = useState(null);
  const [weight, setWeight] = useState(null);
  const [goals, setGoals] = useState([]);
  const [goalLimitHint, setGoalLimitHint] = useState(false);
  const goalHintTimer = useRef(null);
  const [activityLevel, setActivityLevel] = useState('');

  const rewardedSteps = useRef({
    gender: true,
    age: false,
    height: false,
    weight: false,
    goals: false,
    activityLevel: false,
  });

  const grantStepXp = useCallback(
    (stepKey, reason) => {
      if (!rewardedSteps.current[stepKey]) {
        rewardedSteps.current[stepKey] = true;
        awardXp(XP_REWARDS[stepKey], reason);
      }
    },
    [awardXp]
  );

  const isAgeValid = age !== null && validateAge(age);
  const isHeightValid = height !== null && validateHeight(height);
  const isWeightValid = weight !== null && validateWeight(weight) && Number(weight) <= 200;
  const isGenderValid = Boolean(gender);
  const isGoalsValid = goals.length > 0;
  const isActivityValid = Boolean(activityLevel);

  const { earnedXp, progressPct } = useMemo(() => {
    const checks = [
      { ok: isGenderValid, xp: XP_REWARDS.gender },
      { ok: isAgeValid, xp: XP_REWARDS.age },
      { ok: isHeightValid, xp: XP_REWARDS.height },
      { ok: isWeightValid, xp: XP_REWARDS.weight },
      { ok: isGoalsValid, xp: XP_REWARDS.goals },
      { ok: isActivityValid, xp: XP_REWARDS.activityLevel },
    ];
    const xp = checks.reduce((sum, c) => (c.ok ? sum + c.xp : sum), 0);
    const pct = Math.round((xp / TOTAL_XP) * 100);
    return {
      earnedXp: xp,
      progressPct: pct,
    };
  }, [isAgeValid, isGenderValid, isHeightValid, isWeightValid, isGoalsValid, isActivityValid]);

  const [progressAnim] = useState(() => new Animated.Value(progressPct));

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progressPct,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [progressPct, progressAnim]);

  const animatedWidth = useMemo(
    () =>
      progressAnim.interpolate({
        inputRange: [0, 100],
        outputRange: ['0%', '100%'],
      }),
    [progressAnim]
  );

  const isProfileReady = progressPct === 100;

  const bmiResult = useMemo(() => {
    if (!isProfileReady || !isHeightValid || !isWeightValid) return null;
    const hMeters = Number(height) / 100;
    const bmi = Number(weight) / (hMeters * hMeters);
    if (!Number.isFinite(bmi)) return null;

    let category = 'Healthy';
    let color = '#10B981';
    if (bmi < 18.5) {
      category = 'Underweight';
      color = '#F2C94C';
    } else if (bmi >= 25 && bmi < 30) {
      category = 'Overweight';
      color = '#F2C94C';
    } else if (bmi >= 30) {
      category = 'Obese';
      color = '#EF4444';
    }

    return {
      value: bmi.toFixed(1),
      category,
      color,
    };
  }, [isProfileReady, height, weight, isHeightValid, isWeightValid]);

  const goToStep = (nextStep) => {
    setStep(nextStep);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleBack = () => {
    if (step > 1) {
      goToStep(step - 1);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (age === null || !validateAge(age)) {
        return Alert.alert('Set Your Age', 'Swipe the age wheel to select your age');
      }
      if (height === null || !validateHeight(height)) {
        return Alert.alert('Set Your Height', 'Slide the height ruler to set your height');
      }
      if (weight === null || !validateWeight(weight) || Number(weight) > 200) {
        return Alert.alert('Set Your Weight', 'Slide the weight bar to set a weight between 30kg and 200kg');
      }
      goToStep(2);
      return;
    }

    if (step === 2) {
      if (goals.length === 0) {
        return Alert.alert('Choose a Goal', 'Select at least 1 fitness goal to continue');
      }
      goToStep(3);
    }
  };

  const handleAgeChange = useCallback(
    (nextAge) => {
      setAge(nextAge);
      if (validateAge(nextAge)) {
        grantStepXp('age', 'Age Set');
      }
    },
    [grantStepXp]
  );

  const handleHeightChange = useCallback(
    (nextHeight) => {
      setHeight(nextHeight);
      if (validateHeight(nextHeight)) {
        grantStepXp('height', 'Height Set');
      }
    },
    [grantStepXp]
  );

  const handleWeightChange = useCallback(
    (nextWeight) => {
      setWeight(nextWeight);
      if (validateWeight(nextWeight) && Number(nextWeight) <= 200) {
        grantStepXp('weight', 'Weight Set');
      }
    },
    [grantStepXp]
  );

  const heightSecondary = useMemo(() => {
    const cm = height ?? 175;
    const totalInches = Math.round(cm / 2.54);
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return `${feet}'${inches}"`;
  }, [height]);

  const weightSecondary = useMemo(() => {
    const kg = weight ?? 70;
    return `${Math.round(kg * 2.20462)} lbs`;
  }, [weight]);

  const toggleGoal = (selectedGoal) => {
    if (goals.includes(selectedGoal)) {
      setGoals(goals.filter((goal) => goal !== selectedGoal));
      setGoalLimitHint(false);
      return;
    }

    if (goals.length >= 2) {
      setGoalLimitHint(true);
      if (goalHintTimer.current) clearTimeout(goalHintTimer.current);
      goalHintTimer.current = setTimeout(() => setGoalLimitHint(false), 2200);
      return;
    }

    const nextGoals = [...goals, selectedGoal];
    setGoals(nextGoals);
    setGoalLimitHint(false);
    if (nextGoals.length > 0) {
      grantStepXp('goals', 'Goals Chosen');
    }
  };

  const handleSelectActivity = (level) => {
    setActivityLevel(level);
    grantStepXp('activityLevel', 'Activity Level Set');
  };

  const handleContinue = async () => {
    if (age === null || height === null || weight === null || goals.length === 0 || !activityLevel) {
      return Alert.alert('Missing Fields', 'Please complete your profile');
    }

    if (!validateAge(age)) {
      return Alert.alert('Invalid Age', 'Age must be between 13 and 100');
    }

    if (!validateHeight(height)) {
      return Alert.alert('Invalid Height', 'Height must be between 100cm and 250cm');
    }

    if (!validateWeight(weight) || Number(weight) > 200) {
      return Alert.alert('Invalid Weight', 'Weight must be between 30kg and 200kg');
    }

    if (goals.length > 2) {
      return Alert.alert('Too Many Goals', 'You can select up to 2 goals only');
    }

    const profileData = {
      age: Number(age),
      gender,
      height: Number(height),
      weight: Number(weight),
      goals,
      activityLevel,
    };

    if (user?.name) profileData.name = user.name;
    if (user?.username) profileData.username = user.username;

    const res = await completeProfile(profileData);

    if (!res.success) {
      return Alert.alert('Error', res.message || 'Something went wrong');
    }

    unlockBadge('profile_pioneer');
    Alert.alert('Profile Pioneer Unlocked!', 'Profile completed • +50 Bonus XP');
  };

  return (
    <View className="flex-1" style={{ backgroundColor: colors.bg }}>
      <XpToast event={recentXpEvent} onHide={clearRecentXpEvent} />

      <ScrollView
        ref={scrollRef}
        className="flex-1 px-6 pt-14"
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}>
        {/* MINIMALIST TOP BAR */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            {step > 1 && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleBack}
                className="mr-3 h-8 w-8 items-center justify-center rounded-full"
                style={{ backgroundColor: colors.surfaceSubtle }}>
                <Ionicons name="chevron-back" size={16} color={colors.text} />
              </TouchableOpacity>
            )}
            <Text
              className="text-xs font-semibold uppercase tracking-widest"
              style={{ color: colors.textMuted }}>
              0{step} / 03
            </Text>
          </View>

          <View
            className="flex-row items-center rounded-full border px-3 py-1"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <Ionicons name="flash" size={12} color={colors.gold} />
            <Text className="ml-1.5 text-xs font-bold" style={{ color: colors.text }}>
              {earnedXp}
              <Text style={{ color: colors.textMuted }}> / {TOTAL_XP} XP</Text>
            </Text>
          </View>
        </View>

        {/* SLIM ANIMATED PROGRESS LINE */}
        <View
          className="mt-4 h-1 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: colors.surfaceSubtle }}>
          <Animated.View
            style={{
              width: animatedWidth,
              height: '100%',
              backgroundColor: isProfileReady ? colors.success : colors.primary,
              borderRadius: 999,
            }}
          />
        </View>

        {/* STEP TITLE */}
        <Text
          className="mt-7 text-3xl font-black tracking-tight"
          style={{ color: colors.text }}>
          {STEP_META[step].title}
        </Text>
        <Text className="mt-1.5 text-sm font-medium" style={{ color: colors.textMuted }}>
          {STEP_META[step].subtitle}
        </Text>

        {/* STEP 1: GENDER, AGE WHEEL, HEIGHT & WEIGHT RULERS */}
        {step === 1 && (
          <View className="mt-8">
            {/* SEGMENTED GENDER */}
            <Text
              className="mb-2.5 text-xs font-semibold uppercase tracking-widest"
              style={{ color: colors.textMuted }}>
              Gender
            </Text>
            <View
              className="flex-row rounded-2xl border p-1"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
              {[
                { label: 'Male', icon: 'male' },
                { label: 'Female', icon: 'female' },
              ].map((item) => {
                const selected = gender === item.label;
                return (
                  <TouchableOpacity
                    key={item.label}
                    activeOpacity={0.8}
                    onPress={() => setGender(item.label)}
                    className="flex-1 flex-row items-center justify-center rounded-xl py-3"
                    style={
                      selected
                        ? {
                            backgroundColor: colors.primarySoft,
                            borderColor: colors.primaryBorder,
                            borderWidth: 1,
                          }
                        : undefined
                    }>
                    <Ionicons
                      name={item.icon}
                      size={16}
                      color={selected ? colors.primary : colors.textMuted}
                    />
                    <Text
                      className="ml-2 text-sm font-bold"
                      style={{ color: selected ? colors.text : colors.textMuted }}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* PREMIUM AGE WHEEL */}
            <View className="mt-6">
              <PremiumAgePicker
                min={13}
                max={100}
                defaultValue={24}
                value={age}
                onChange={handleAgeChange}
              />
            </View>

            {/* HEIGHT SLIDER */}
            <View className="mt-5">
              <ScrubSliderPicker
                label="Height"
                unit="cm"
                secondaryText={heightSecondary}
                min={100}
                max={250}
                defaultValue={175}
                value={height}
                onChange={handleHeightChange}
              />
            </View>

            {/* WEIGHT SLIDER */}
            <View className="mt-4">
              <ScrubSliderPicker
                label="Weight"
                unit="kg"
                secondaryText={weightSecondary}
                min={30}
                max={200}
                step={0.1}
                defaultValue={70}
                value={weight}
                onChange={handleWeightChange}
              />
            </View>
          </View>
        )}

        {/* STEP 2: FITNESS GOALS */}
        {step === 2 && (
          <View className="mt-8">
            <View className="mb-3 flex-row items-center justify-between">
              <Text
                className="text-xs font-semibold uppercase tracking-widest"
                style={{ color: colors.textMuted }}>
                {goalLimitHint ? (
                  <Text style={{ color: colors.gold }}>Max 2 goals • Tap one to deselect</Text>
                ) : (
                  'Select Goals'
                )}
              </Text>
              <Text
                className="text-xs font-bold"
                style={{ color: goalLimitHint ? colors.gold : colors.primary }}>
                {goals.length} / 2
              </Text>
            </View>

            <View className="flex-row flex-wrap justify-between">
              {goalsData.map((item) => {
                const selected = goals.includes(item.label);
                const isMaxedOut = goals.length >= 2 && !selected;

                return (
                  <TouchableOpacity
                    key={item.label}
                    activeOpacity={isMaxedOut ? 0.6 : 0.8}
                    onPress={() => toggleGoal(item.label)}
                    className="mb-3.5 w-[48.5%] rounded-2xl border p-4"
                    style={{
                      backgroundColor: selected ? colors.primarySoft : colors.surface,
                      borderColor: selected ? colors.primaryBorder : colors.border,
                      opacity: isMaxedOut ? 0.45 : 1,
                    }}>
                    <View className="flex-row items-center justify-between">
                      <Ionicons
                        name={item.icon}
                        size={20}
                        color={selected ? colors.primary : colors.textMuted}
                      />
                      {selected && (
                        <View
                          className="h-5 w-5 items-center justify-center rounded-full"
                          style={{ backgroundColor: colors.primary }}>
                          <Ionicons name="checkmark" size={12} color="#121417" />
                        </View>
                      )}
                    </View>
                    <Text className="mt-4 text-base font-bold" style={{ color: colors.text }}>
                      {item.label}
                    </Text>
                    <Text className="mt-1 text-xs font-medium" style={{ color: colors.textMuted }}>
                      {item.subtitle}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* STEP 3: ACTIVITY LEVEL */}
        {step === 3 && (
          <View className="mt-8">
            {activityLevels.map((item) => {
              const selected = activityLevel === item.label;
              return (
                <TouchableOpacity
                  key={item.label}
                  activeOpacity={0.8}
                  onPress={() => handleSelectActivity(item.label)}
                  className="mb-3.5 flex-row items-center justify-between rounded-2xl border p-4"
                  style={{
                    backgroundColor: selected ? colors.primarySoft : colors.surface,
                    borderColor: selected ? colors.primaryBorder : colors.border,
                  }}>
                  <View className="flex-row items-center flex-1">
                    <View
                      className="h-11 w-11 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: selected ? colors.primarySoft : colors.surfaceSubtle,
                      }}>
                      <Ionicons
                        name={item.icon}
                        size={20}
                        color={selected ? colors.primary : colors.textMuted}
                      />
                    </View>
                    <View className="ml-3.5 flex-1">
                      <Text className="text-base font-bold" style={{ color: colors.text }}>
                        {item.label}
                      </Text>
                      <Text className="mt-0.5 text-xs font-medium" style={{ color: colors.textMuted }}>
                        {item.desc}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center">
                    <Text
                      className="text-xs font-bold mr-2.5"
                      style={{ color: selected ? colors.primary : colors.textMuted }}>
                      {item.hint}
                    </Text>
                    {selected && (
                      <View
                        className="h-5 w-5 items-center justify-center rounded-full"
                        style={{ backgroundColor: colors.primary }}>
                        <Ionicons name="checkmark" size={12} color="#121417" />
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}

            {/* MINIMALIST SUMMARY + BMI WHEN ALL FILLED */}
            <View
              className="mt-3 rounded-2xl border px-4 py-3.5"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
              <View className="flex-row items-center justify-between">
                <Text
                  className="text-[11px] font-semibold uppercase tracking-widest"
                  style={{ color: colors.textMuted }}>
                  Summary
                </Text>
                {bmiResult && (
                  <View className="flex-row items-center">
                    <Text className="text-xs font-semibold" style={{ color: colors.textMuted }}>
                      BMI{' '}
                    </Text>
                    <Text className="text-xs font-black" style={{ color: colors.text }}>
                      {bmiResult.value}
                    </Text>
                    <Text
                      className="ml-1.5 text-xs font-bold"
                      style={{ color: bmiResult.color }}>
                      • {bmiResult.category}
                    </Text>
                  </View>
                )}
              </View>
              <Text className="mt-1.5 text-sm font-semibold" style={{ color: colors.text }}>
                {gender} • {age} yrs • {height} cm • {Number(weight).toFixed(1)} kg
              </Text>
              <Text className="mt-1 text-xs font-medium" style={{ color: colors.primary }}>
                {goals.join(' • ')}
                {activityLevel ? ` • ${activityLevel}` : ''}
              </Text>
            </View>
          </View>
        )}

        {/* FOOTER CTA */}
        <View className="mt-8 flex-row items-center">
          {step > 1 && (
            <TouchableOpacity
              activeOpacity={0.75}
              disabled={loading}
              onPress={handleBack}
              className="mr-3 items-center justify-center rounded-2xl border px-5 py-4"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
              <Text className="text-sm font-bold" style={{ color: colors.text }}>
                Back
              </Text>
            </TouchableOpacity>
          )}

          {step < 3 ? (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleNext}
              className="flex-1 flex-row items-center justify-center rounded-2xl bg-[#2D9CDB] py-4">
              <Text className="text-base font-black text-[#121417]">Continue</Text>
              <Ionicons name="arrow-forward" size={17} color="#121417" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={loading}
              onPress={handleContinue}
              className={`flex-1 flex-row items-center justify-center rounded-2xl py-4 ${
                isProfileReady ? 'bg-[#10B981]' : 'bg-[#2D9CDB]'
              }`}>
              {loading ? (
                <ActivityIndicator color="#121417" />
              ) : (
                <Text className="text-base font-black text-[#121417]">Save Profile</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
