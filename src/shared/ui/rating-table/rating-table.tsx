import { RatingAchievementType, RatingType } from "@/shared/types/rating-type";
import { AchievementIcon } from "@/shared/ui/achievement/achievement-icon/achievement-icon";

import styles from "./rating-table.module.scss";

const getUserName = ({ fullname, group, login }: Record<string, string>) => {
  return fullname && group
    ? `${fullname} ${group}`
    : fullname 
    ? fullname
    : login;
};

const EmblemsCell = ({ achievements }: { achievements?: RatingAchievementType[] }) => (
  <td className={styles.emblemsCell}>
    <span className={styles.emblems}>
      {achievements?.map(({ achievement_id, name }) => (
        <span key={achievement_id} className={styles.emblem} title={name}>
          <AchievementIcon id={achievement_id} size="1.7vw" />
        </span>
      ))}
    </span>
  </td>
);

export const RatingTable = ({ data: { currentUser, top_users } }: { data: RatingType }) => {
  const topUsers = top_users
    .filter(({ login }) => login !== currentUser?.login)
    .sort((a, b) => a.place - b.place);

  return (
    <table className={styles.ratingTable}>
      <tbody>
        {currentUser && (
          <tr className={styles.highlightedRow}>
            <td>{currentUser.place}</td>
            <td>{getUserName({ fullname: currentUser.fullname, group: currentUser.group, login: currentUser.login })}</td>
            <EmblemsCell achievements={currentUser.achievements} />
            <td>{currentUser.total_score}</td>
          </tr>
        )}
        {topUsers.map(({ fullname, group, achievements, login, total_score, place }) => (
          <tr key={login}>
            <td>{place}</td>
            <td>{getUserName({ fullname, group, login })}</td>
            <EmblemsCell achievements={achievements} />
            <td>{total_score}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
