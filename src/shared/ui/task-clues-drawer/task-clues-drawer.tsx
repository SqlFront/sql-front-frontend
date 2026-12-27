import { useEffect, useState } from "react";

import { Button } from "@/shared/ui/button/button";
import { Drawer, DrawerProps } from "@/shared/ui/drawer/drawer";
import { MarkdownText } from "@/shared/ui/markdown-text/markdown-text";
import { Table } from "@/shared/ui/table/table";
import { Text } from "@/shared/ui/text/text";
import { Title } from "@/shared/ui/title/title";
import { ResultQueryDataType } from "@/shared/types/task-type";

import styles from "./task-clues-drawer.module.scss";

type TaskCluesDrawerProps = DrawerProps & {
  type: "quest" | "task";
  isUserHasClue: boolean;
  isUserHasExpectedResult?: boolean;
  getClue: () => void;
  getExpectedResult?: () => void;
  clue?: string;
  clueCost?: number;
  expectedResult?: ResultQueryDataType;
  expectedResultCost?: number;
};

const LEADING_CHECKLIST_PREFIX = /^Что проверяется:\s*/i;

const getRevealButtonLabel = (cost: number): string => {
  return cost > 0 ? `Показать (−${cost} баллов)` : "Показать (бесплатно)";
};

const extractChecklistItems = (expectedResult: ResultQueryDataType): string[] | null => {
  const isChecklistMode =
    (Array.isArray(expectedResult.checklist) && expectedResult.checklist.length > 0) ||
    expectedResult.mode === "model";

  if (!isChecklistMode) {
    return null;
  }

  const rawItems =
    Array.isArray(expectedResult.checklist) && expectedResult.checklist.length > 0
      ? expectedResult.checklist
      : expectedResult.data
          .flat()
          .map((item) => (item === null || item === undefined ? "" : String(item)));

  return rawItems
    .map((item) => item.replace(LEADING_CHECKLIST_PREFIX, "").trim())
    .filter((item) => item.length > 0);
};

export const TaskCluesDrawer = ({
  isOpen,
  onClose,
  type,
  isUserHasClue,
  isUserHasExpectedResult,
  getClue,
  getExpectedResult,
  clue,
  clueCost = 0,
  expectedResult,
  expectedResultCost = 0,
}: TaskCluesDrawerProps) => {
  const [confirmingTarget, setConfirmingTarget] = useState<"clue" | "expected" | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmingTarget(null);
    }
  }, [isOpen]);

  const handleRevealClick = (
    target: "clue" | "expected",
    cost: number,
    callback?: () => void,
  ) => {
    if (cost > 0) {
      setConfirmingTarget(target);
      return;
    }
    callback?.();
  };

  const handleConfirm = (callback?: () => void) => {
    setConfirmingTarget(null);
    callback?.();
  };

  const checklistItems = expectedResult ? extractChecklistItems(expectedResult) : null;

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      width="60vw"
      padding="4vw 2vw 2vw 4vw"
    >
      <div className={styles.scrollContent}>
        <Title
          as="p"
          size="5vw"
          color="black"
        >
          Подсказка
        </Title>
        <div className={styles.block}>
          {isUserHasClue && clue ? (
            <Text>
              <MarkdownText text={clue} variant="light" />
            </Text>
          ) : confirmingTarget === "clue" && clueCost > 0 ? (
            <div className={styles.confirmBox}>
              <Text>С вашего счёта будет списано {clueCost} баллов. Открыть?</Text>
              <div className={styles.confirmActions}>
                <Button
                  color="red"
                  width="auto"
                  padding="0.45vw 1.1vw"
                  onClick={() => handleConfirm(getClue)}
                >
                  {`Подтвердить (−${clueCost})`}
                </Button>
                <Button
                  color="black"
                  width="auto"
                  padding="0.45vw 1.1vw"
                  onClick={() => setConfirmingTarget(null)}
                >
                  Отмена
                </Button>
              </div>
            </div>
          ) : (
            <Button
              color="black"
              width="auto"
              padding="0.5vw 1.2vw"
              onClick={() => handleRevealClick("clue", clueCost, getClue)}
            >
              {getRevealButtonLabel(clueCost)}
            </Button>
          )}
        </div>

        {type === "task" ? (
          <>
            <Title
              as="p"
              size="5vw"
              color="black"
            >
              Ожидаемый результат
            </Title>
            <div className={styles.block}>
              {isUserHasExpectedResult && expectedResult ? (
                checklistItems ? (
                  <div className={styles.checklistBlock}>
                    <Text margin="0 0 0.5vw">
                      <strong>Что проверяется:</strong>
                    </Text>
                    <ul className={styles.checklist}>
                      {checklistItems.map((item, idx) => (
                        <li key={`check-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <>
                    <Table
                      data={expectedResult}
                      displayData={expectedResult.display_data}
                      height="20vh"
                    />
                    <Text margin="0.5vw 0 0">Всего строк: {expectedResult.row_count}</Text>
                  </>
                )
              ) : confirmingTarget === "expected" && expectedResultCost > 0 ? (
                <div className={styles.confirmBox}>
                  <Text>С вашего счёта будет списано {expectedResultCost} баллов. Открыть?</Text>
                  <div className={styles.confirmActions}>
                    <Button
                      color="red"
                      width="auto"
                      padding="0.45vw 1.1vw"
                      onClick={() => handleConfirm(getExpectedResult)}
                    >
                      {`Подтвердить (−${expectedResultCost})`}
                    </Button>
                    <Button
                      color="black"
                      width="auto"
                      padding="0.45vw 1.1vw"
                      onClick={() => setConfirmingTarget(null)}
                    >
                      Отмена
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  color="black"
                  width="auto"
                  padding="0.5vw 1.2vw"
                  onClick={() =>
                    handleRevealClick("expected", expectedResultCost, getExpectedResult)
                  }
                >
                  {getRevealButtonLabel(expectedResultCost)}
                </Button>
              )}
            </div>
          </>
        ) : null}
      </div>
    </Drawer>
  );
};
