import { tierLabel } from "@/shared/consts/achievements";
import { AchievementSubmitType } from "@/shared/types/achievements-types";

import { AchievementIcon } from "../achievement/achievement-icon/achievement-icon";
import styles from "./achievement-toast.module.scss";

const awardTitle = ({ name, level, max_level }: AchievementSubmitType) =>
  level && max_level ? `${name} — ${tierLabel(level, max_level)}` : name;

type AchievementToastProps = {
  awards: AchievementSubmitType[];
  onOpen: () => void;
};

export const AchievementToast = ({ awards, onOpen }: AchievementToastProps) => {
  const [first] = awards;
  const isSingle = awards.length === 1;
  const reason = isSingle ? first.reason : null;

  return (
    <button
      type="button"
      className={styles.toastContainer}
      onClick={onOpen}
      aria-label={isSingle ? `Открыть награду «${first.name}»` : "Открыть достижения"}
    >
      <AchievementIcon id={first.achievement_id} size="3.2vw" isStamped />
      <span className={styles.toastTextContainer}>
        <span className={styles.caption}>
          {isSingle ? "Новая награда" : `Новые награды · ${awards.length}`}
        </span>
        {isSingle ? (
          <span className={styles.name}>{awardTitle(first)}</span>
        ) : (
          <span className={styles.list}>
            {awards.map((award) => (
              <span key={`${award.achievement_id}:${award.level ?? 1}`} className={styles.listItem}>
                {awardTitle(award)}
              </span>
            ))}
          </span>
        )}
        {reason && <span className={styles.reason}>{reason}</span>}
      </span>
    </button>
  );
};
