import { AchievementType } from "../types/achievements-types";

const STORAGE_KEY = "seenAchievements";

export const achievementSeenKey = ({ achievement_id, tier }: Pick<AchievementType, "achievement_id" | "tier">) =>
  `${achievement_id}:${tier?.level ?? 1}`;

export const readSeenAchievements = (): Set<string> => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
};

export const markAchievementSeen = (key: string): Set<string> => {
  const seen = readSeenAchievements();
  seen.add(key);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(seen)));
  } catch {
    return seen;
  }
  return seen;
};
