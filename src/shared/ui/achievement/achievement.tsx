import cn from "classnames";

import { tierLabel } from "@/shared/consts/achievements";
import { AchievementEmblemState, AchievementType } from "@/shared/types/achievements-types";
import { formatAchievementDate } from "@/shared/utils/format-achievement-date";

import { AchievementIcon } from "./achievement-icon/achievement-icon";
import styles from "./achievement.module.scss";

type AchievementProps = {
  achievement: AchievementType;
  isNew?: boolean;
  onOpen?: (_: AchievementType) => void;
};

export const emblemState = ({ is_earned, is_secret }: AchievementType): AchievementEmblemState => {
  if (is_earned) {
    return "earned";
  }
  return is_secret ? "secret" : "locked";
};

export const TierPips = ({ level, maxLevel }: { level: number; maxLevel: number }) => (
  <span className={styles.pips} aria-hidden="true">
    {Array.from({ length: maxLevel }, (_, index) => (
      <span key={index} className={cn(styles.pip, { [styles.pipFilled]: index < level })} />
    ))}
  </span>
);

export const AchievementProgressLine = ({ fraction }: { fraction: number }) => (
  <span className={styles.bar}>
    <span className={styles.barFill} style={{ width: `${Math.round(Math.min(Math.max(fraction, 0), 1) * 100)}%` }} />
  </span>
);

const AchievementStatus = ({ achievement }: { achievement: AchievementType }) => {
  const { tier, progress, is_earned, is_secret, awarded_at } = achievement;

  if (tier) {
    return (
      <span className={styles.status}>
        <TierPips level={tier.level} maxLevel={tier.max_level} />
        <span className={cn(styles.statusText, { [styles.statusEarned]: tier.level > 0 })}>
          {tier.level > 0 ? tierLabel(tier.level, tier.max_level) : "Степень ещё не получена"}
        </span>
        {tier.next_fraction !== null && <AchievementProgressLine fraction={tier.next_fraction} />}
      </span>
    );
  }

  if (is_earned) {
    const date = formatAchievementDate(awarded_at);
    const label = is_secret ? "Рассекречено" : "Получено";
    return (
      <span className={cn(styles.statusText, styles.statusEarned)}>
        ✓ {date ? `${label} ${date}` : label}
      </span>
    );
  }

  if (progress) {
    return (
      <span className={styles.status}>
        <AchievementProgressLine fraction={progress.required > 0 ? progress.current / progress.required : 0} />
        <span className={styles.statusText}>
          {progress.current} из {progress.required}
        </span>
      </span>
    );
  }

  return null;
};

export const Achievement = ({ achievement, isNew = false, onOpen }: AchievementProps) => {
  const state = emblemState(achievement);
  const isHidden = state === "secret";

  return (
    <button
      type="button"
      className={cn(styles.card, styles[state])}
      onClick={() => onOpen?.(achievement)}
    >
      <span className={styles.top}>
        <AchievementIcon id={achievement.achievement_id} state={state} size="4.5vw" />
        {isNew && <span className={styles.newBadge}>Новое</span>}
      </span>
      <span className={styles.name}>{isHidden ? "Засекречено" : achievement.name}</span>
      <span className={styles.description}>
        {isHidden ? achievement.hint : achievement.description}
      </span>
      <AchievementStatus achievement={achievement} />
    </button>
  );
};
