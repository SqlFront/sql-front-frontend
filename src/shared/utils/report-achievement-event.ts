import api from "../config/axios";
import strings from "../consts/strings";
import { AchievementEventType, AchievementSubmitType } from "../types/achievements-types";
import { showAchievementToast } from "./show-achievement-toast";

export const reportAchievementEvent = (eventType: AchievementEventType, key: string) => {
  api
    .post<{ awarded_achievements: AchievementSubmitType[] }>(strings.api.achievementEvents, {
      event_type: eventType,
      key,
    })
    .then(({ data }) => showAchievementToast(data.awarded_achievements))
    .catch(() => undefined);
};
