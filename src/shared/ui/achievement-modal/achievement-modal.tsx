import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { tierLabel } from "@/shared/consts/achievements";
import { AchievementType } from "@/shared/types/achievements-types";
import { formatAchievementDate } from "@/shared/utils/format-achievement-date";
import { AchievementIcon } from "@/shared/ui/achievement/achievement-icon/achievement-icon";
import { AchievementProgressLine, emblemState } from "@/shared/ui/achievement/achievement";

import styles from "./achievement-modal.module.scss";

type AchievementModalProps = {
  achievement: AchievementType | null;
  onClose: () => void;
};

export const AchievementModal = ({ achievement, onClose }: AchievementModalProps) => {
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setPortalTarget(document.body);
  }, []);

  useEffect(() => {
    if (!achievement) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [achievement, onClose]);

  if (!achievement || !portalTarget) {
    return null;
  }

  const state = emblemState(achievement);
  const isHidden = state === "secret";
  const { tier, progress } = achievement;
  const awardedDate = formatAchievementDate(achievement.awarded_at);
  const title = isHidden ? "Засекречено" : achievement.name;

  return createPortal(
    <div className={styles.overlay} onMouseDown={onClose}>
      <div
        className={styles.window}
        role="dialog"
        aria-modal="true"
        aria-label={title ?? ""}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button type="button" className={styles.close} onClick={onClose} aria-label="Закрыть">
          ×
        </button>

        <div className={styles.head}>
          <AchievementIcon id={achievement.achievement_id} state={state} size="11vw" />
          <div className={styles.headText}>
            <span className={styles.title}>{title}</span>
            {achievement.is_earned && !tier && (
              <span className={styles.earned}>
                {achievement.is_secret ? "Рассекречено" : "Получено"}
                {awardedDate ? ` ${awardedDate}` : ""}
              </span>
            )}
            {!achievement.is_earned && !tier && <span className={styles.muted}>Ещё не получено</span>}
          </div>
        </div>

        <div className={styles.section}>
          <span className={styles.label}>{isHidden ? "Подсказка" : "Условие"}</span>
          <span className={styles.text}>{isHidden ? achievement.hint : achievement.description}</span>
          {progress && !achievement.is_earned && (
            <span className={styles.progress}>
              <AchievementProgressLine fraction={progress.required > 0 ? progress.current / progress.required : 0} />
              <span className={styles.muted}>
                {progress.current} из {progress.required}
              </span>
            </span>
          )}
        </div>

        {tier && (
          <div className={styles.section}>
            <span className={styles.label}>Степени</span>
            <ul className={styles.tiers}>
              {Array.from({ length: tier.max_level }, (_, index) => {
                const level = index + 1;
                const date = formatAchievementDate(tier.dates[index]);
                const isReached = level <= tier.level;
                return (
                  <li key={level} className={isReached ? styles.tierReached : styles.tierLocked}>
                    <span>{tierLabel(level, tier.max_level)}</span>
                    <span>{isReached ? (date ?? "получена") : "не получена"}</span>
                  </li>
                );
              })}
            </ul>
            {tier.next_fraction !== null && <AchievementProgressLine fraction={tier.next_fraction} />}
          </div>
        )}

        {achievement.historical_info && (
          <div className={styles.section}>
            <span className={styles.label}>Справка</span>
            <span className={styles.text}>{achievement.historical_info}</span>
          </div>
        )}
      </div>
    </div>,
    portalTarget
  );
};
