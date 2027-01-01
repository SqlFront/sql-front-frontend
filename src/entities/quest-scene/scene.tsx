import { MouseEvent, useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { useRouter } from "next/router";
import cn from "classnames";

import { useAppDispatch, useAppSelector } from "@/shared/hooks/redux";
import { extractErrorMessage, questSlice } from "@/store/reducers/quests-slice";
import { MenuDrawer } from "@/entities/menu-drawer/menu-drawer";
import { MenuIcon } from "@/shared/ui/menu-icon/menu-icon";
import { TaskBlock } from "@/shared/ui/task-block/task-block";
import { Button } from "@/shared/ui/button/button";
import { Table } from "@/shared/ui/table/table";
import { isQuestId } from "@/shared/utils/is-quest-id";
import {
  getQuestHistory,
  getQuestProgress,
  getQuestSceneClue,
  runQuestQuery,
  submitQuestQuery,
} from "@/store/reducers/actions/quest-action";
import { Text } from "@/shared/ui/text/text";
import strings from "@/shared/consts/strings";
import { SubmitQueryResultType } from "@/shared/types/quest-types";
import { showAchievementToast } from "@/shared/utils/show-achievement-toast";
import { ImageSceneBackground } from "@/shared/ui/image--scene-background/image--scene-background";

import { useSceneData } from "./use-scene-data";
import { LegendBlock } from "./legend-block";
import { QuestHistoryDrawer } from "./quest-history-drawer";
import { databaseEdges, databaseNodes } from "./const";
import styles from "./scene.module.scss";

const SubmitionToastText = (submission: SubmitQueryResultType | null) => {
  if (submission === null) {
    return "";
  }

  if (submission.is_correct) {
    return (
      <Text>
        {strings.correctTaskQuery} +{submission.points.earned}
      </Text>
    );
  }
  return (
    <Text>
      {strings.incorrectTaskQuery} -{submission.points.penalty}
    </Text>
  );
};

const formatThrownError = (err: unknown): string => extractErrorMessage(err);

export const Scene = () => {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const data = useSceneData();
  const dispatch = useAppDispatch();
  const { queryRun, submission, hasSubmitted, history } = useAppSelector((state) => state.quest);
  const totalScore = useAppSelector((state) => state.profile.user.data?.totalScore ?? 0);
  const { goToTask, resetSceneData } = questSlice.actions;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const toggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  const openHistory = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
      if (!data?.questId || !isQuestId(data.questId)) {
        return;
      }
      dispatch(getQuestHistory(data.questId));
      setIsHistoryOpen(true);
    },
    [dispatch, data?.questId],
  );

  const closeHistory = useCallback(() => {
    setIsHistoryOpen(false);
  }, []);

  useEffect(() => {
    if (data?.questId !== undefined && data?.sceneId !== undefined) {
      const saved = localStorage.getItem(`sql_draft_quest_${data.questId}_scene_${data.sceneId}`);
      setValue(saved ?? "");
    }
  }, [data?.questId, data?.sceneId]);

  const onChange = useCallback(
    (val: string) => {
      setValue(val);
      if (data?.questId !== undefined && data?.sceneId !== undefined) {
        localStorage.setItem(`sql_draft_quest_${data.questId}_scene_${data.sceneId}`, val);
      }
    },
    [data?.questId, data?.sceneId],
  );

  const handleGetClue = useCallback(async () => {
    if (!data?.questId || !isQuestId(data.questId) || !data.sceneId) {
      return;
    }

    try {
      await dispatch(
        getQuestSceneClue({
          questId: data.questId,
          sceneId: data.sceneId,
        }),
      ).unwrap();
    } catch (err: unknown) {
      toast.error(formatThrownError(err));
    }
  }, [dispatch, data?.questId, data?.sceneId]);

  const handleContinueAfterSuccess = useCallback(() => {
    if (!data?.questId || !isQuestId(data.questId)) {
      return;
    }

    if (data.sceneId) {
      localStorage.removeItem(`sql_draft_quest_${data.questId}_scene_${data.sceneId}`);
    }
    setValue("");
    setError("");
    dispatch(resetSceneData());

    if (submission.is_quest_completed) {
      toast.success(<Text>{strings.questEnd({ questId: data.questId })}</Text>);
      router.replace("/quest");
      return;
    }

    dispatch(getQuestProgress(data.questId));
  }, [dispatch, resetSceneData, data?.questId, data?.sceneId, submission.is_quest_completed, router]);

  const handleRunQuery = useCallback(() => {
    if (!data || !data.questId || !isQuestId(data.questId) || !data.sceneId) {
      return;
    }

    if (hasSubmitted && submission.is_correct) {
      return;
    }

    setError("");
    const clearValue = value.replace(/--.*$/gim, "").replace(/\n/gim, " ");

    if (
      !clearValue.toLocaleLowerCase().includes("select") &&
      !clearValue.toLocaleLowerCase().includes("update")
    ) {
      setError(strings.incorrectQuery);
      return;
    }

    dispatch(
      runQuestQuery({
        questId: data.questId,
        payload: {
          scene_id: data.sceneId,
          sql_query: clearValue,
        },
      }),
    );
  }, [dispatch, data, value, hasSubmitted, submission.is_correct]);

  const handleSubmitSolution = useCallback(async () => {
    if (!data || !data.questId || !isQuestId(data.questId) || !data.sceneId) {
      return;
    }

    if (hasSubmitted && submission.is_correct) {
      return;
    }

    const isTaskScene = Boolean(data.task);

    try {
      const result = await dispatch(
        submitQuestQuery({
          questId: data.questId,
          payload: {
            scene_id: data.sceneId,
            sql_query: value,
          },
        }),
      ).unwrap();

      if (result.response.is_correct) {
        toast.success(SubmitionToastText(result.response));
        showAchievementToast(result.response.awarded_achievements);

        if (!isTaskScene) {
          setValue("");
          dispatch(resetSceneData());

          if (result.response.is_quest_completed) {
            toast.success(<Text>{strings.questEnd({ questId: data.questId })}</Text>);
            router.replace("/quest");
            return;
          }

          dispatch(getQuestProgress(data.questId));
        }
      } else {
        toast.error(SubmitionToastText(result.response));
      }
    } catch (err: unknown) {
      toast.error(formatThrownError(err));
    }
  }, [dispatch, resetSceneData, data, value, router, hasSubmitted, submission.is_correct]);

  const onLegendEnds = useCallback(() => {
    if (!data?.questId || !isQuestId(data.questId) || !data.sceneId) {
      return;
    }

    const isQuestHasTask = Boolean(data.task);

    if (isQuestHasTask) {
      dispatch(goToTask(data.questId));
      return;
    }

    handleSubmitSolution();
  }, [dispatch, handleSubmitSolution, goToTask, data?.questId, data?.task, data?.sceneId]);

  if (!data || !data.sceneId) {
    return null;
  }

  return (
    <section className={styles.section}>
      <MenuIcon color="red" onClick={toggleMenu} />
      <MenuDrawer isOpen={isMenuOpen} onClose={toggleMenu} currentPage="quest" />
      <QuestHistoryDrawer
        isOpen={isHistoryOpen}
        onClose={closeHistory}
        history={history.data}
        isLoading={history.isLoading}
        error={history.error}
      />

      <div className={styles.statusBar}>
        {data.totalScenes > 0 && (
          <span className={styles.statusProgress}>
            Пройдено {data.completedScenes} из {data.totalScenes} сцен ({data.percentCompleted}%)
          </span>
        )}
        <button
          type="button"
          className={styles.historyButton}
          onClick={openHistory}
        >
          История сцен
        </button>
        <span className={styles.pointsBadge}>
          Мои баллы: {totalScore}
        </span>
      </div>

      <ImageSceneBackground
        questId={data.questId}
        sceneId={data.sceneId}
        isTask={data.sceneProgress === "task"}
      />

      {data.sceneProgress === "legend" && data.legend ? (
        <LegendBlock key={data.sceneId} text={data.legend} onEnds={onLegendEnds} />
      ) : data.task ? (
        <div className={styles.taskWrapper}>
          {hasSubmitted && (
            <div
              className={cn(
                styles.verdictBanner,
                submission.is_correct ? styles.verdictSuccess : styles.verdictError,
              )}
              role="status"
            >
              <span
                className={styles.verdictTitle}
                style={{ color: submission.is_correct ? "#ffffff" : "#f56565" }}
              >
                {submission.is_correct
                  ? submission.points.earned > 0
                    ? `Задача решена! +${submission.points.earned} баллов`
                    : "Задача решена!"
                  : submission.points.penalty > 0
                  ? `Задача не решена (-${submission.points.penalty} баллов)`
                  : "Задача не решена"}
              </span>

              {submission.is_correct && submission.message && (
                <p className={styles.verdictHint}>{submission.message}</p>
              )}

              {!submission.is_correct && (submission.hint || submission.message) && (
                <p className={styles.verdictHint}>
                  {submission.hint || submission.message}
                </p>
              )}

              {submission.is_correct && submission.expected_result && (
                <div>
                  <Text color="grayMid" margin="0 0 0.4vw">
                    Эталонный результат:
                  </Text>
                  <Table
                    variant="dark"
                    data={{
                      columns: submission.expected_result.columns,
                      data: submission.expected_result.data,
                    }}
                    height="22vh"
                  />
                </div>
              )}

              {submission.is_correct && (
                <div className={styles.verdictActions}>
                  <Button
                    color="red"
                    width="18vw"
                    padding="0.6vw 1.5vw"
                    onClick={handleContinueAfterSuccess}
                  >
                    {submission.is_quest_completed
                      ? "Завершить квест"
                      : "Перейти к следующей сцене"}
                  </Button>
                </div>
              )}
            </div>
          )}

          <TaskBlock
            type="quest"
            isSolved={hasSubmitted && submission.is_correct}
            isSubmitting={submission.isLoading || queryRun.isLoading}
            task={data.task}
            sceneId={data.sceneId}
            clueData={{
              isUserHasClue: data.isUserHasClue,
              isQuestHasClue: data.isQuestHasClue,
              clue: data.clue,
            }}
            databaseNodes={databaseNodes}
            databaseEdges={databaseEdges}
            onChange={onChange}
            value={value}
            queryRunHandle={handleRunQuery}
            submitSolution={handleSubmitSolution}
            resultData={error ? error : queryRun.result ? queryRun.result : queryRun.queryError}
            getClue={handleGetClue}
          />
        </div>
      ) : null}
    </section>
  );
};
