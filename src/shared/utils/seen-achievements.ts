import { AchievementType } from "../types/achievements-types";
import { tokenService } from "../config/token-service";

const STORAGE_KEY = "seenAchievements";

const currentLogin = (): string => {
  try {
    const payload = tokenService.get()?.split(".")[1];
    if (!payload) {
      return "";
    }
    const data = JSON.parse(window.atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof data.sub === "string" ? data.sub : "";
  } catch {
    return "";
  }
};

const storageKey = () => `${STORAGE_KEY}:${currentLogin()}`;

export const achievementSeenKey = ({ achievement_id, tier }: Pick<AchievementType, "achievement_id" | "tier">) =>
  `${achievement_id}:${tier?.level ?? 1}`;

export const readSeenAchievements = (): Set<string> => {
  try {
    const raw = window.localStorage.getItem(storageKey());
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
};

export const markAchievementSeen = (key: string): Set<string> => {
  const seen = readSeenAchievements();
  seen.add(key);
  try {
    window.localStorage.setItem(storageKey(), JSON.stringify(Array.from(seen)));
  } catch {
    return seen;
  }
  return seen;
};
