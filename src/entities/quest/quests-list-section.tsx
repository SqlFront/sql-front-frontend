import { useCallback, useState } from "react";
import { useRouter } from "next/router";
import { toast } from "react-hot-toast";

import api from "@/shared/config/axios";
import strings from "@/shared/consts/strings";
import { Text } from "@/shared/ui/text/text";
import { Title } from "@/shared/ui/title/title";
import { Link } from "@/shared/ui/link/link";
import { QuestIds } from "@/shared/consts/quest-id";
import { ImageQuestsList } from "@/shared/ui/image--quests-list/image--quests-list";
import { useAppDispatch } from "@/shared/hooks/redux";
import { questSlice } from "@/store/reducers/quests-slice";

import { useQuestsListData } from "./use-quests-list-data";
import styles from "./quests-list-section.module.scss";

export const QuestsListSection = () => {
  const { data } = useQuestsListData();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [restartingId, setRestartingId] = useState<QuestIds | null>(null);

  const restartQuest = useCallback(async (questId: QuestIds) => {
    if (restartingId !== null) {
      return;
    }
    setRestartingId(questId);
    try {
      await api.post(strings.api.restartQuest({ questId }));
      dispatch(questSlice.actions.resetSceneData());
      router.push(`/quest/${questId}`);
    } catch {
      toast.error(strings.unexpectedError);
      setRestartingId(null);
    }
  }, [dispatch, restartingId, router]);

  return (
    <section className={styles.questsListSection} id="list">
      {data.map(({
        id,
        description,
        is_completed,
        is_started,
        completed_scenes,
        total_scenes,
        percent_completed,
      }) => {
        const startedInProgress = Boolean(is_started) && !is_completed;
        const showProgress =
          (Boolean(is_started) || is_completed) &&
          typeof total_scenes === "number" &&
          total_scenes > 0;
        const percentValue = is_completed
          ? 100
          : Math.max(0, Math.min(100, percent_completed ?? 0));

        return (
          <div key={id} className={styles.liContainer}>
            <ImageQuestsList questId={id} isDisabled={is_completed} />
            <div className={styles.textBlock}>
              {is_completed ? (
                <Title
                  as="h2"
                  size="7vw"
                  margin="0 0.1vw 0"
                  color="black"
                >
                  {QuestIds[id]}
                </Title>
              ) : (
                <Link
                  href={`/quest/${id}`}
                  fontVariant="capital"
                  size="7vw"
                  margin="0 0.1vw 0"
                >
                  {QuestIds[id]}
                </Link>
              )}

              <Text size="1vw">{description}</Text>

              {showProgress && (
                <div className={styles.progressBlock}>
                  <Text size="0.95vw">
                    Пройдено {completed_scenes ?? 0} из {total_scenes} сцен · {percentValue}%
                  </Text>
                  <div className={styles.progressTrack}>
                    <div
                      className={styles.progressFill}
                      style={{ width: `${percentValue}%` }}
                    />
                  </div>
                </div>
              )}

              {is_completed ? (
                <button
                  type="button"
                  className={styles.restartButton}
                  onClick={() => restartQuest(id)}
                  disabled={restartingId !== null}
                >
                  Пройти другим путём
                </button>
              ) : (
                <div className={styles.actionRow}>
                  <Link href={`/quest/${id}`} variant="button" size="1vw">
                    {startedInProgress ? "Продолжить" : "Начать"}
                  </Link>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
};
