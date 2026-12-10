import { useEffect } from "react";

import { useAppDispatch, useAppSelector } from "@/shared/hooks/redux";
import { getAchievements } from "@/store/reducers/actions/achievements-action";

export const useAchievementsData = (enabled = true) => {
  const dispatch = useAppDispatch();
  const { achievements, isLoading, error } = useAppSelector((state) => state.achievements);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    dispatch(getAchievements());
  }, [dispatch, enabled]);

  return { data: achievements, isLoading, error };
};
