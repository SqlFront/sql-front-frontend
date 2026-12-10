import { useMemo } from "react";

import { useAchievementsData } from "@/entities/achievements/use-achievements-data";
import { AchievementType } from "@/shared/types/achievements-types";

const RECENT_LIMIT = 6;

const latestAwardDate = ({ awarded_at, tier }: AchievementType) =>
  [awarded_at, ...(tier?.dates ?? [])].reduce<string>(
    (latest, value) => (value && value > latest ? value : latest),
    ""
  );

export const useProfileAchievementsData = (enabled: boolean) => {
  const { data, isLoading, error } = useAchievementsData(enabled);

  const recent = useMemo(
    () =>
      (data?.categories ?? [])
        .flatMap(({ achievements }) => achievements)
        .filter(({ is_earned }) => is_earned)
        .map((item) => ({ ...item, latestDate: latestAwardDate(item) }))
        .sort((a, b) => b.latestDate.localeCompare(a.latestDate))
        .slice(0, RECENT_LIMIT),
    [data]
  );

  return {
    earned: data?.earned ?? 0,
    total: data?.total ?? 0,
    recent,
    hasData: !!data,
    isLoading,
    error,
  };
};
