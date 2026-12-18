import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const BADGE_CATALOG = {
  profile_pioneer: {
    id: 'profile_pioneer',
    title: 'Profile Pioneer',
    description: 'Completed your athlete profile setup',
    icon: 'trophy',
    xpBonus: 50,
  },
  first_workout: {
    id: 'first_workout',
    title: 'First Rep',
    description: 'Completed your first workout session',
    icon: 'barbell',
    xpBonus: 100,
  },
  streak_7: {
    id: 'streak_7',
    title: '7-Day Streak',
    description: 'Trained consistently for 7 days',
    icon: 'flame',
    xpBonus: 200,
  },
  routine_master: {
    id: 'routine_master',
    title: 'Routine Finisher',
    description: 'Completed a full workout routine week',
    icon: 'ribbon',
    xpBonus: 150,
  },
};

export const LEVEL_TITLES = [
  'Rookie',
  'Challenger',
  'Contender',
  'Athlete',
  'Titan',
  'Apex',
];

export function getLevelInfo(totalXp = 0) {
  // 150 XP per level for early momentum, scaling smoothly
  const xpPerLevel = 150;
  const level = Math.floor(totalXp / xpPerLevel) + 1;
  const currentLevelXp = totalXp % xpPerLevel;
  const progressPct = Math.round((currentLevelXp / xpPerLevel) * 100);
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  return {
    level,
    title,
    currentLevelXp,
    nextLevelXp: xpPerLevel,
    progressPct,
  };
}

const useGamificationStore = create(
  persist(
    (set, get) => ({
      totalXp: 0,
      unlockedBadges: [],
      recentXpEvent: null,

      awardXp: (amount, reason) => {
        if (!amount || amount <= 0) return;
        set((state) => ({
          totalXp: state.totalXp + amount,
          recentXpEvent: {
            id: Date.now(),
            amount,
            reason,
          },
        }));
      },

      unlockBadge: (badgeId) => {
        const badge = BADGE_CATALOG[badgeId];
        if (!badge) return false;

        const { unlockedBadges } = get();
        if (unlockedBadges.includes(badgeId)) return false;

        set((state) => ({
          unlockedBadges: [...state.unlockedBadges, badgeId],
          totalXp: state.totalXp + badge.xpBonus,
          recentXpEvent: {
            id: Date.now(),
            amount: badge.xpBonus,
            reason: `Badge Unlocked: ${badge.title}`,
            isBadge: true,
          },
        }));
        return true;
      },

      clearRecentXpEvent: () => set({ recentXpEvent: null }),
    }),
    {
      name: 'fitnova-gamification',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        totalXp: state.totalXp,
        unlockedBadges: state.unlockedBadges,
      }),
    }
  )
);

export default useGamificationStore;
