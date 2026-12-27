import { useCallback, useState } from "react";

import { Link } from "@/shared/ui/link/link";
import { Title } from "@/shared/ui/title/title";
import { MenuIcon } from "@/shared/ui/menu-icon/menu-icon";

import { MenuDrawer } from "../menu-drawer/menu-drawer";
import { useQuestsListData } from "./use-quests-list-data";
import styles from "./start-quest.module.scss";

export const StartQuest = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { data } = useQuestsListData();

  const toggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  const primaryQuest = data.find((q) => q.id === "hope") ?? data[0];
  const questId = primaryQuest?.id ?? "hope";
  const isCompleted = Boolean(primaryQuest?.is_completed);
  const isStarted = Boolean(primaryQuest?.is_started) && !isCompleted;

  const ctaLabel = isCompleted ? "пройден" : isStarted ? "продолжить" : "начать";
  const ctaHref = isCompleted ? "/quest#list" : `/quest/${questId}`;
  const hasProgress =
    isStarted &&
    typeof primaryQuest?.total_scenes === "number" &&
    primaryQuest.total_scenes > 0;

  return (
    <section className={styles.startQuest}>
      <MenuIcon onClick={toggleMenu} />
      <MenuDrawer isOpen={isMenuOpen} onClose={toggleMenu} currentPage="quest" />
      <Title as="h2" size="29vw" margin="6vw 0 0 5vw">
        SQL
      </Title>
      <Title as="p" size="17.5vw" margin="-2.2vw 0 0 2.4vw">
        фронт
      </Title>
      <Title size="20vw" position="absolute" top="5.8vw" left="36.1vw">
        квест
      </Title>
      <Link
        href={ctaHref}
        fontVariant="capital"
        size="6.7vw"
        position="absolute"
        top="24.2vw"
        left="41vw"
      >
        {ctaLabel}
      </Link>
      {hasProgress && (
        <p className={styles.progressHint}>
          Пройдено {primaryQuest?.completed_scenes ?? 0} из {primaryQuest?.total_scenes} сцен
          {typeof primaryQuest?.percent_completed === "number"
            ? ` · ${primaryQuest.percent_completed}%`
            : ""}
        </p>
      )}
    </section>
  );
};
