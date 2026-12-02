import { toast } from "react-hot-toast";

import { AchievementSubmitType } from "../types/achievements-types";
import { AchievementToast } from "../ui/achievement-toast/achievement-toast";

export const showAchievementToast = (awards?: AchievementSubmitType[] | null) => {
  if (!awards || awards.length === 0) {
    return;
  }

  toast.custom(<AchievementToast awards={awards} />, { duration: 6000 });
};
