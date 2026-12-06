import { Title } from "@/shared/ui/title/title";
import { Text } from "@/shared/ui/text/text";
import { Link } from "@/shared/ui/link/link";
import { Drawer, type DrawerProps } from "@/shared/ui/drawer/drawer";
import { AchievementIcon } from "@/shared/ui/achievement/achievement-icon/achievement-icon";
import { AchievementProgressLine } from "@/shared/ui/achievement/achievement";
import { formatAchievementDate } from "@/shared/utils/format-achievement-date";

import styles from "./profile-achievements-drawer.module.scss";
import { useProfileAchievementsData } from "../use-profile-achievements-data";

export const ProfileAchievementsDrawer = ({
  isOpen,
  onClose,
}: DrawerProps) => {
  const { earned, total, recent, hasData, isLoading, error } = useProfileAchievementsData(isOpen);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      width="50vw"
      padding="5vw 4vw 0 4vw"
    >
      <Title
        as="p"
        size="5vw"
        color="black"
      >
        мои достижения
      </Title>
      <div className={styles.summary}>
        {!hasData && isLoading && <Text>загружаем награды…</Text>}
        {!hasData && !isLoading && error && <Text>что-то пошло не так ;/</Text>}
        {hasData && (
          <>
            <div className={styles.counterBlock}>
              <span className={styles.counter}>
                <span className={styles.counterValue}>{earned}</span>
                <span className={styles.counterTotal}>/ {total}</span>
              </span>
              <span className={styles.caption}>наград получено</span>
              <AchievementProgressLine fraction={total > 0 ? earned / total : 0} />
            </div>

            <div className={styles.recent}>
              <span className={styles.recentTitle}>последние награды</span>
              {recent.length === 0 ? (
                <Text>решай задания, чтобы получить первую награду</Text>
              ) : (
                <ul className={styles.list}>
                  {recent.map((item) => {
                    const date = formatAchievementDate(item.latestDate || null);
                    return (
                      <li key={item.achievement_id} className={styles.item}>
                        <AchievementIcon id={item.achievement_id} size="3vw" />
                        <span className={styles.itemText}>
                          <span className={styles.itemName}>{item.name}</span>
                          {date && <span className={styles.itemDate}>{date}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <Link href="/achievements" variant="button" size="1.1vw">
              Все достижения
            </Link>
          </>
        )}
      </div>
    </Drawer>
  );
};
