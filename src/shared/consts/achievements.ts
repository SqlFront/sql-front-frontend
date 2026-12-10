import { AchievementStatusFilter } from "../types/achievements-types";

export const achievementStatusFilters: { value: AchievementStatusFilter; label: string }[] = [
  { value: "all", label: "Все" },
  { value: "earned", label: "Полученные" },
  { value: "locked", label: "Неполученные" },
];

export const ALL_CATEGORIES = "all";

export const romanNumerals = ["I", "II", "III", "IV", "V"];

export const tierLabel = (level: number, maxLevel: number) =>
  `${romanNumerals[maxLevel - level] ?? level} степень`;
