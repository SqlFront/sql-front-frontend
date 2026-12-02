import { tierLabel } from "@/shared/consts/achievements";
import { AchievementSubmitType } from "@/shared/types/achievements-types";

import { AchievementIcon } from "../achievement/achievement-icon/achievement-icon";
import styles from "./achievement-toast.module.scss";

const awardTitle = ({ name, level, max_level }: AchievementSubmitType) =>
  level && max_level ? `${name} — ${tierLabel(level, max_level)}` : name;

export const AchievementToast = ({ awards }: { awards: AchievementSubmitType[] }) => {
  const [first] = awards;
  const reason = awards.find((award) => award.reason)?.reason;
  const isSingle = awards.length === 1;

  return (
    <div className={styles.toastContainer} role="status">
      <AchievementIcon id={first.achievement_id} size="3.2vw" isStamped />
      <div className={styles.toastTextContainer}>
        <span className={styles.caption}>
          {isSingle ? "Новая награда" : `Новые награды · ${awards.length}`}
        </span>
        {isSingle ? (
          <span className={styles.name}>{awardTitle(first)}</span>
        ) : (
          <ul className={styles.list}>
            {awards.map((award) => (
              <li key={`${award.achievement_id}:${award.level ?? 1}`}>{awardTitle(award)}</li>
            ))}
          </ul>
        )}
        {reason && <span className={styles.reason}>{reason}</span>}
      </div>
    </div>
  );
};
