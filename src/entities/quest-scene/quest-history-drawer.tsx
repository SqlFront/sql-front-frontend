import { useEffect } from "react";

import { Drawer, DrawerProps } from "@/shared/ui/drawer/drawer";
import { Table } from "@/shared/ui/table/table";
import { Text } from "@/shared/ui/text/text";
import { Title } from "@/shared/ui/title/title";
import { QuestHistoryItemType } from "@/shared/types/quest-types";
import { ResultQueryDataType } from "@/shared/types/task-type";

import styles from "./quest-history-drawer.module.scss";

type QuestHistoryDrawerProps = DrawerProps & {
  history: QuestHistoryItemType[];
  isLoading: boolean;
  error: string | null;
};

const isTableResult = (
  expected: QuestHistoryItemType["expected_result"],
): expected is ResultQueryDataType => {
  return (
    Boolean(expected) &&
    typeof expected === "object" &&
    expected !== null &&
    "columns" in expected &&
    "data" in expected &&
    Array.isArray(expected.columns) &&
    Array.isArray(expected.data)
  );
};

export const QuestHistoryDrawer = ({
  isOpen,
  onClose,
  history,
  isLoading,
  error,
}: QuestHistoryDrawerProps) => {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const stopClickBubble = (event: MouseEvent) => {
      event.stopPropagation();
    };
    const stopKeyBubble = (event: KeyboardEvent) => {
      if (event.code === "Enter" || event.code === "Space") {
        event.stopPropagation();
      }
    };

    // Stop events after React's root/portal handlers run so LegendBlock's window listeners stay paused.
    document.addEventListener("click", stopClickBubble);
    document.addEventListener("keydown", stopKeyBubble);
    return () => {
      document.removeEventListener("click", stopClickBubble);
      document.removeEventListener("keydown", stopKeyBubble);
    };
  }, [isOpen]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      width="65vw"
      padding="3.5vw 2.5vw 2.5vw"
    >
      <Title as="p" size="3.5vw" color="red">
        История сцен
      </Title>

      {isLoading ? (
        <div className={styles.empty}>
          <Text>Загрузка истории...</Text>
        </div>
      ) : error ? (
        <div className={styles.error}>
          <Text color="red">{error}</Text>
        </div>
      ) : history.length === 0 ? (
        <div className={styles.empty}>
          <Text>Вы ещё не решили ни одной сцены в этом квесте.</Text>
        </div>
      ) : (
        <div className={styles.list}>
          {history.map((item, idx) => (
            <div key={`${item.scene_id}-${idx}`} className={styles.item}>
              <div className={styles.itemHeader}>
                <span className={styles.sceneId}>{item.scene_id}</span>
                {item.created_at && (
                  <span className={styles.date}>
                    {new Date(item.created_at).toLocaleString("ru-RU")}
                  </span>
                )}
              </div>

              {item.legend && (
                <div>
                  <div className={styles.label}>Легенда</div>
                  <Text color="grayMid">{item.legend}</Text>
                </div>
              )}

              {item.task && (
                <div>
                  <div className={styles.label}>Задание</div>
                  <Text color="white">{item.task}</Text>
                </div>
              )}

              {item.user_query && (
                <div>
                  <div className={styles.label}>Ваш запрос</div>
                  <pre className={styles.queryBox}>{item.user_query}</pre>
                </div>
              )}

              {isTableResult(item.expected_result) ? (
                <div>
                  <div className={styles.label}>Эталонный результат</div>
                  <Table
                    variant="dark"
                    data={{
                      columns: item.expected_result.columns,
                      data: item.expected_result.data,
                    }}
                    height="20vh"
                  />
                  <Text color="grayMid" margin="0.4vw 0 0">
                    Всего строк: {item.expected_result.row_count ?? item.expected_result.data.length}
                  </Text>
                </div>
              ) : item.expected_result && "query_type" in item.expected_result ? (
                <div>
                  <div className={styles.label}>Эталонная операция</div>
                  <Text color="grayMid">
                    {item.expected_result.query_type} {item.expected_result.target_table}
                    {item.expected_result.target_column ? `.${item.expected_result.target_column}` : ""}
                  </Text>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </Drawer>
  );
};
