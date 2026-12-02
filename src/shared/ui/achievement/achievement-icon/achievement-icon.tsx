import { useState } from "react";
import cn from "classnames";

import { AchievementEmblemState } from "@/shared/types/achievements-types";

import styles from "./achievement-icon.module.scss";

type AchievementIconProps = {
  id: number;
  state?: AchievementEmblemState;
  size?: string;
  isStamped?: boolean;
};

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const missingEmblems = new Set<number>();

const PlaceholderEmblem = () => (
  <svg className={styles.placeholder} viewBox="0 0 512 512" aria-hidden="true">
    <path d="M118 44h276v236L256 468 118 280z" fill="#393939" />
    <path d="M141 88h230v181L256 425 141 269z" fill="#A53636" />
    <path d="M256 140l24 74h78l-63 46 24 74-63-46-63 46 24-74-63-46h78z" fill="#FFFFFF" />
  </svg>
);

export const AchievementIcon = ({
  id,
  state = "earned",
  size = "5vw",
  isStamped = false,
}: AchievementIconProps) => {
  const [isMissing, setIsMissing] = useState(() => missingEmblems.has(id));

  const handleError = () => {
    missingEmblems.add(id);
    setIsMissing(true);
  };

  return (
    <span
      className={cn(styles.icon, styles[state], { [styles.stamped]: isStamped })}
      style={{ "--emblem-size": size } as React.CSSProperties}
    >
      {isMissing ? (
        <PlaceholderEmblem />
      ) : (
        <img
          className={styles.image}
          src={`${basePath}/achievements/${id}.webp`}
          alt=""
          draggable={false}
          onError={handleError}
        />
      )}
    </span>
  );
};
