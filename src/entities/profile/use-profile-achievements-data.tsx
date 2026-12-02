import { useMemo } from "react";

import { useAchievementsData } from "@/entities/achievements/use-achievements-data";

const RECENT_LIMIT = 6;

export const useProfileAchievementsData = (enabled: boolean) => {
  const { data, isLoading, error } = useAchievementsData(enabled);

  const recent = useMemo(
    () =>
      (data?.categories ?? [])
        .flatMap(({ achievements }) => achievements)
        .filter(({ is_earned }) => is_earned)
        .sort((a, b) => (b.awarded_at ?? "").localeCompare(a.awarded_at ?? ""))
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
