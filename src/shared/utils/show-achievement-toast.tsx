import Router from "next/router";
import { toast } from "react-hot-toast";

import { AchievementSubmitType } from "../types/achievements-types";
import { AchievementToast } from "../ui/achievement-toast/achievement-toast";

export const showAchievementToast = (awards?: AchievementSubmitType[] | null) => {
  if (!awards || awards.length === 0) {
    return;
  }

  const query = awards.length === 1 ? { open: String(awards[0].achievement_id) } : {};

  toast.custom(
    (current) => (
      <AchievementToast
        awards={awards}
        onOpen={() => {
          toast.dismiss(current.id);
          Router.push({ pathname: "/achievements", query });
        }}
      />
    ),
    { duration: 6000 }
  );
};
