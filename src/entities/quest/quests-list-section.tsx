import { useCallback } from "react";
import { useRouter } from "next/router";
import { toast } from "react-hot-toast";

import api from "@/shared/config/axios";
import strings from "@/shared/consts/strings";
import { Text } from "@/shared/ui/text/text";
import { Title } from "@/shared/ui/title/title";
import { Link } from "@/shared/ui/link/link";
import { QuestIds } from "@/shared/consts/quest-id";
import { ImageQuestsList } from "@/shared/ui/image--quests-list/image--quests-list";

import { useQuestsListData } from "./use-quests-list-data";
import styles from "./quests-list-section.module.scss";

export const QuestsListSection = () => {
  const { data } = useQuestsListData();
  const router = useRouter();

  const restartQuest = useCallback(async (questId: QuestIds) => {
    try {
      await api.post(strings.api.restartQuest({ questId }));
      router.push(`/quest/${questId}`);
    } catch {
      toast.error(strings.unexpectedError);
    }
  }, [router]);

  return (
    <section className={styles.questsListSection} id="list">
      {
        data.map(({ id, description, is_completed }) =>
          <div key={id} className={styles.liContainer}>
            <ImageQuestsList questId={id} isDisabled={is_completed}/>
            <div className={styles.textBlock}>
              {is_completed
                ? <Title
                  as="h2"
                  size="7vw"
                  margin="0 0.1vw 0"
                  color="black"
                >
                  {QuestIds[id]}
                </Title>
                : <Link
                  href={`/quest/${id}`}
                  fontVariant="capital"
                  size="7vw"
                  margin="0 0.1vw 0"
                >
                  {QuestIds[id]}
                </Link>
              }
              
              <Text
                size="1vw"
              >
                {description}
              </Text>
              {is_completed && (
                <button
                  type="button"
                  className={styles.restartButton}
                  onClick={() => restartQuest(id)}
                >
                  Пройти другим путём
                </button>
              )}
            </div>
          </div>
        )
      }
    </section>
  );
};
