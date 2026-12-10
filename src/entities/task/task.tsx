import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";

import { useAppDispatch, useAppSelector } from "@/shared/hooks/redux";
import { MenuIcon } from "@/shared/ui/menu-icon/menu-icon";
import { MenuDrawer } from "@/entities/menu-drawer/menu-drawer";
import { Title } from "@/shared/ui/title/title";
import { Text } from "@/shared/ui/text/text";
import { Link } from "@/shared/ui/link/link";
import { TaskBlock } from "@/shared/ui/task-block/task-block";
import { getDatabaseSchema, getTaskClueData, getTaskExpectedResultData, runTaskQuery, submitTaskSolution } from "@/store/reducers/actions/task-actions";

import { useTaskData } from "./use-task-data";
import styles from "./task.module.scss";
import { databaseEdges, databaseNodes } from "./const";
import strings from "@/shared/consts/strings";
import { SubmissionResultType } from "@/shared/types/task-type";
import { showAchievementToast } from "@/shared/utils/show-achievement-toast";
import { tasksSlice } from "@/store/reducers/tasks-slice";
import api from "@/shared/config/axios";
import { getTheoryHint } from "@/shared/consts/theory-hints-config";
import { getHistoryNote } from "@/shared/consts/history-notes";
import { taskDifficultyOptions } from "@/entities/missions/const";

const SubmitionToastText = (submission: SubmissionResultType | null, isSolved: boolean) => {
  if (submission === null) {
    return "";
  }

  if (isSolved) {
    return (
      <Text>{submission.message}</Text>
    );
  }

  if (submission.is_correct) {
    return (
      <Text>
        {strings.correctTaskQuery} +{submission.points_earned}
      </Text>
    );
  } else {
    return (
      <Text>
        {strings.incorrectTaskQuery} -{submission.points_penalty}
        {submission.hint && (
          <>
            <br />
            {submission.hint}
          </>
        )}
      </Text>
    );
  }
};

export const Task = () => {
  const dispatch = useAppDispatch();
  const { queryRun, schema } = useAppSelector((state) => state.task);
  const { resetQueryRun } = tasksSlice.actions;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const data = useTaskData();
  const missionName = taskDifficultyOptions
    .find(({ value }) => value === Number(data.missionId))
    ?.label.replace(/^\S+\s+/, "");
  const initializedTaskRef = useRef<string | null>(null);
  const saveDraftTimeoutRef = useRef<NodeJS.Timeout | number | null>(null);
  const taskContainerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return () => {
      if (saveDraftTimeoutRef.current) {
        clearTimeout(saveDraftTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    dispatch(resetQueryRun());
  }, [dispatch, resetQueryRun, data.missionId, data.taskId]);

  useEffect(() => {
    if (!schema.nodes) {
      dispatch(getDatabaseSchema());
    }
  }, [dispatch, schema.nodes]);

  useEffect(() => {
    if (!data.missionId || !data.taskId || data.missionId === "undefined" || data.taskId === "undefined") {
      return;
    }

    const taskKey = `${data.missionId}.${data.taskId}`;
    const storageKey = `sql_draft_mission_${data.missionId}_task_${data.taskId}`;
    const savedDraft = localStorage.getItem(storageKey);

    // If task hasn't been initialized yet or user switched tasks:
    if (initializedTaskRef.current !== taskKey) {
      if (savedDraft !== null && savedDraft !== "") {
        setValue(savedDraft);
      } else if (data.userSolution) {
        setValue(data.userSolution);
        localStorage.setItem(storageKey, data.userSolution);
      } else {
        setValue("");
      }
      initializedTaskRef.current = taskKey;
      return;
    }

    // If already initialized for this task, but userSolution arrived from API later and no local draft existed:
    if (!savedDraft && data.userSolution && value === "") {
      setValue(data.userSolution);
      localStorage.setItem(storageKey, data.userSolution);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.missionId, data.taskId, data.userSolution]);
  
  const toggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, [setIsMenuOpen]);
  // Telemetry: user inactivity & tab switching
  useEffect(() => {
    if (data.missionId === undefined || data.taskId === undefined) {
      return;
    }

    let hasSentInactive = false;
    const sendInactiveTelemetry = () => {
      if (hasSentInactive) {
        return;
      }
      hasSentInactive = true;
      api.post(`/util/${data.missionId}/tasks/${data.taskId}/inactive`).catch(() => {});
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        sendInactiveTelemetry();
      } else {
        hasSentInactive = false;
      }
    };

    const handleBlur = () => {
      sendInactiveTelemetry();
    };

    const handleFocus = () => {
      hasSentInactive = false;
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
    };
  }, [data.missionId, data.taskId]);

  // Telemetry: code paste detection (> 25 characters)
  useEffect(() => {
    if (data.missionId === undefined || data.taskId === undefined) {
      return;
    }

    const container = taskContainerRef.current;
    if (!container) {
      return;
    }

    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !target.closest?.(".cm-editor")) {
        return;
      }

      const pasted = e.clipboardData?.getData("text") || "";
      if (pasted.length > 25) {
        api.post(`/util/${data.missionId}/tasks/${data.taskId}/paste`, {
          length: pasted.length,
          preview: pasted.slice(0, 40),
        }).catch(() => {});
      }
    };

    container.addEventListener("paste", handlePaste);
    return () => container.removeEventListener("paste", handlePaste);
  }, [data.missionId, data.taskId]);


  const onChange = useCallback((val: string) => {
    setValue(val);
    if (data.missionId && data.taskId && data.missionId !== "undefined" && data.taskId !== "undefined") {
      if (saveDraftTimeoutRef.current) {
        clearTimeout(saveDraftTimeoutRef.current);
      }
      saveDraftTimeoutRef.current = setTimeout(() => {
        localStorage.setItem(`sql_draft_mission_${data.missionId}_task_${data.taskId}`, val);
      }, 300);
    }
  }, [setValue, data.missionId, data.taskId]);

  const queryRunHandle = useCallback(() => {
    if (!data.missionId || !data.taskId) {
      return;
    }
    setError("");
    const trimmed = value.trim();

    if (!trimmed) {
      setError(strings.incorrectQuery);
      return;
    }

    dispatch(runTaskQuery({
      taskId: data.taskId,
      missionId: data.missionId,
      payload: { sql_query: value },
    }));
  }, [dispatch, data.missionId, data.taskId, value]);

  const submitSolution = useCallback(async () => {
    if (!data.missionId || !data.taskId) {
      return;
    }
    try {
      const result = await dispatch(submitTaskSolution({
        taskId: data.taskId,
        missionId: data.missionId,
        payload: { sql_query: value },
      })).unwrap();

      if (result.submission?.is_correct) {
        toast.success(SubmitionToastText(result.submission, data.task.isSolved));
        showAchievementToast(result.submission.awarded_achievements);
      } else {
        toast.error(SubmitionToastText(result.submission, data.task.isSolved));
      }
    } catch (err: unknown) {
      const errorMsg =
        typeof err === "object" && err !== null && "detail" in err
          ? String((err as { detail: unknown }).detail)
          : typeof err === "string"
          ? err
          : strings.unexpectedError;
      toast.error(errorMsg);
    }
  }, [dispatch, data.taskId, data.missionId, value, data.task?.isSolved]);

  const formatErrorMessage = (error: unknown): string => {
    if (typeof error === "string") {
      return error;
    }
    if (typeof error === "object" && error !== null) {
      const err = error as Record<string, unknown>;
      if (typeof err.detail === "string") {
        return err.detail;
      }
      if (Array.isArray(err.detail)) {
        return err.detail
          .map((item: unknown) => {
            if (typeof item === "object" && item !== null && "msg" in item) {
              const msg = (item as { msg: unknown }).msg;
              return typeof msg === "string" ? msg : String(msg);
            }
            return String(item);
          })
          .join(", ");
      }
      if (typeof err.message === "string") {
        return err.message;
      }
    }
    return strings.unexpectedError;
  };

  const getClue = useCallback(() => {
    if (!data.missionId || !data.taskId) {
      return;
    }
    dispatch(getTaskClueData({
      taskId: data.taskId,
      missionId: data.missionId, 
    }))
      .unwrap()
      .then((response) => {
        if (response.clue.points_spent > 0) {
          toast(<Text>- {response.clue.points_spent}</Text>, { icon: "⚠️" });
        }
      })
      .catch((error) => toast(<Text>{formatErrorMessage(error)}</Text>));
  }, [dispatch, data.taskId, data.missionId]);

  const getExpectedResult = useCallback(() => {
    if (!data.missionId || !data.taskId) {
      return;
    }
    dispatch(getTaskExpectedResultData({
      taskId: data.taskId,
      missionId: data.missionId, 
    }))
      .unwrap()
      .then((response) => {
        if (response.expectedResult.points_spent > 0) {
          toast(<Text>- {response.expectedResult.points_spent}</Text>, { icon: "⚠️" });
        }
      })
      .catch((error) => toast(<Text>{formatErrorMessage(error)}</Text>));
  }, [dispatch, data.taskId, data.missionId]);

  return (
    <section ref={taskContainerRef} className={styles.task}>
      <MenuIcon color="red" onClick={toggleMenu}/>
      <MenuDrawer isOpen={isMenuOpen} onClose={toggleMenu} currentPage="missions"/>
      
      <div className={styles.spaceBetween}>
        <Link href="/missions" color="black" size="1.2vw">
          <span aria-hidden="true">← </span>
          Миссия {data.missionId}.{data.taskId}
          {missionName && ` ${missionName}`}
        </Link> 
        <Text size="1.2vw">
          Мои баллы: {data.totalScore}
        </Text>
      </div>

      <Title
        color="black"
        size="7vw"
        margin="6vw 0"
      >
        {data.task?.title}
      </Title>
      <TaskBlock
        type="task"
        isSolved={data.task?.isSolved}
        task={data.task?.description}
        clueData={{
          clue: data.task?.clue?.clue,
          expectedResult: data.task?.expectedResult?.expected_result,
          isUserHasClue: data.task?.isUserHasClue,
          isUserHasExpectedResult: data.task?.isUserHasExpectedResult,
          getExpectedResult: getExpectedResult,
        }}
        databaseNodes={schema.nodes || databaseNodes}
        databaseEdges={schema.edges || databaseEdges}
        onChange={onChange}
        value={value}
        queryRunHandle={queryRunHandle}
        submitSolution={submitSolution}
        resultData={error ? error : queryRun.result ? queryRun.result : queryRun.queryError}
        getClue={getClue}
        theoryHint={getTheoryHint(data.missionId, data.taskId)}
        historyNote={getHistoryNote(data.missionId, data.taskId)}
        nextTask={data.task?.next}
      />
    </section>
  );
};
