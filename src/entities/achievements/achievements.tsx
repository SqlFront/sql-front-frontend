import { useCallback, useEffect, useMemo, useState } from "react";
import Router, { useRouter } from "next/router";
import cn from "classnames";

import { MenuIcon } from "@/shared/ui/menu-icon/menu-icon";
import { MenuDrawer } from "@/entities/menu-drawer/menu-drawer";
import { Title } from "@/shared/ui/title/title";
import { Text } from "@/shared/ui/text/text";
import { Achievement } from "@/shared/ui/achievement/achievement";
import { AchievementModal } from "@/shared/ui/achievement-modal/achievement-modal";
import { ALL_CATEGORIES, achievementStatusFilters } from "@/shared/consts/achievements";
import { AchievementStatusFilter, AchievementType } from "@/shared/types/achievements-types";
import { achievementSeenKey, markAchievementSeen, readSeenAchievements } from "@/shared/utils/seen-achievements";

import { useAchievementsData } from "./use-achievements-data";
import styles from "./achievements.module.scss";

const FILTERS_KEY = "achievementsFilters";

type FiltersType = {
  status: AchievementStatusFilter;
  category: string;
};

const defaultFilters: FiltersType = { status: "all", category: ALL_CATEGORIES };

const readFilters = (): FiltersType => {
  try {
    const raw = window.localStorage.getItem(FILTERS_KEY);
    return raw ? { ...defaultFilters, ...(JSON.parse(raw) as Partial<FiltersType>) } : defaultFilters;
  } catch {
    return defaultFilters;
  }
};

const matchesStatus = (achievement: AchievementType, status: AchievementStatusFilter) => {
  if (status === "earned") {
    return achievement.is_earned;
  }
  if (status === "locked") {
    return !achievement.is_earned;
  }
  return true;
};

export const Achievements = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [filters, setFilters] = useState<FiltersType>(defaultFilters);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [openedId, setOpenedId] = useState<number | null>(null);

  const { isReady, query } = useRouter();
  const requestedParam = query.open;
  const { data, isLoading, error } = useAchievementsData();

  useEffect(() => {
    setFilters(readFilters());
    setSeen(readSeenAchievements());
  }, []);

  const updateFilters = useCallback((patch: Partial<FiltersType>) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(FILTERS_KEY, JSON.stringify(next));
      } catch {
        return next;
      }
      return next;
    });
  }, []);

  const toggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  const openAchievement = useCallback((achievement: AchievementType) => {
    setOpenedId(achievement.achievement_id);
    if (achievement.is_earned) {
      setSeen(markAchievementSeen(achievementSeenKey(achievement)));
    }
  }, []);

  const closeAchievement = useCallback(() => {
    setOpenedId(null);
  }, []);

  const categories = useMemo(() => data?.categories ?? [], [data]);

  useEffect(() => {
    const requestedId = Number(requestedParam);
    if (!isReady || !requestedId || categories.length === 0) {
      return;
    }
    const requested = categories
      .flatMap(({ achievements }) => achievements)
      .find(({ achievement_id }) => achievement_id === requestedId);
    if (requested) {
      openAchievement(requested);
    }
    Router.replace({ pathname: Router.pathname }, undefined, { shallow: true });
  }, [isReady, requestedParam, categories, openAchievement]);

  const visibleCategories = useMemo(
    () =>
      categories
        .filter(({ name }) => filters.category === ALL_CATEGORIES || name === filters.category)
        .map((category) => ({
          ...category,
          achievements: category.achievements.filter((item) => matchesStatus(item, filters.status)),
        }))
        .filter(({ achievements }) => achievements.length > 0),
    [categories, filters]
  );

  const openedAchievement = useMemo(
    () =>
      categories
        .flatMap(({ achievements }) => achievements)
        .find(({ achievement_id }) => achievement_id === openedId) ?? null,
    [categories, openedId]
  );

  const earnedShare = data && data.total > 0 ? Math.round((data.earned / data.total) * 100) : 0;

  return (
    <section className={styles.achievements}>
      <MenuIcon color="red" onClick={toggleMenu}/>
      <MenuDrawer isOpen={isMenuOpen} onClose={toggleMenu} currentPage="achievements"/>

      <header className={styles.header}>
        <Title
          as="h1"
          size="6vw"
          margin="3vw 0 0"
          color="black"
        >
          Достижения
        </Title>
        {data && (
          <span className={styles.counter}>
            Получено <span className={styles.counterValue}>{data.earned}</span> из {data.total}
          </span>
        )}
      </header>
      <div className={styles.totalBar}>
        <span className={styles.totalBarFill} style={{ width: `${earnedShare}%` }} />
      </div>

      <div className={styles.filters}>
        <div className={styles.statusFilters} role="group" aria-label="Статус">
          {achievementStatusFilters.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={cn(styles.chip, { [styles.chipActive]: filters.status === value })}
              onClick={() => updateFilters({ status: value })}
              aria-pressed={filters.status === value}
            >
              {label}
            </button>
          ))}
        </div>
        <select
          className={styles.categorySelect}
          value={filters.category}
          onChange={(event) => updateFilters({ category: event.target.value })}
          aria-label="Категория"
        >
          <option value={ALL_CATEGORIES}>Все категории</option>
          {categories.map(({ name }) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
      </div>

      {isLoading && !data && <Text size="1.2vw">Загружаем награды…</Text>}
      {!isLoading && !data && error && (
        <Text size="1.2vw" color="red">Не удалось загрузить награды. Обновите страницу чуть позже.</Text>
      )}
      {data && visibleCategories.length === 0 && (
        <Text size="1.2vw" color="grayMid">Под выбранные фильтры наград нет.</Text>
      )}

      {visibleCategories.map(({ name, achievements }) => (
        <div key={name} className={styles.categoryBlock}>
          <div className={styles.categoryBlockTitle}>
            <Title
              as="h2"
              size="2vw"
              color="black"
            >
              {name.toLowerCase()}
            </Title>
            <span className={styles.categoryCount}>
              {achievements.filter(({ is_earned }) => is_earned).length} из {achievements.length}
            </span>
          </div>
          <div className={styles.grid}>
            {achievements.map((item) => (
              <Achievement
                key={item.achievement_id}
                achievement={item}
                isNew={item.is_earned && !seen.has(achievementSeenKey(item))}
                onOpen={openAchievement}
              />
            ))}
          </div>
        </div>
      ))}

      <AchievementModal achievement={openedAchievement} onClose={closeAchievement} />
    </section>
  );
};
