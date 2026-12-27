import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

const SubmitionToastText = (submission: SubmissionResultType | null) => {
  if (submission === null) {
    return "";
  }

  if (submission.was_solved_before) {
    return <Text>{submission.message}</Text>;
  }

  if (submission.is_correct) {
    return (
      <Text>
        {strings.correctTaskQuery} +{submission.points_earned}
      </Text>
    );
  }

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
};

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
  const lastRequestedSchemaKeyRef = useRef<string | null>(null);
  const saveDraftTimeoutRef = useRef<NodeJS.Timeout | number | null>(null);
  const taskContainerRef = useRef<HTMLElement | null>(null);

  const hasValidRouteIds =
    Boolean(data.missionId) &&
    Boolean(data.taskId) &&
    data.missionId !== "undefined" &&
    data.taskId !== "undefined";
  const expectedSchemaKey = hasValidRouteIds
    ? `${data.missionId}.${data.taskId}`
    : null;
  const isSchemaCurrent =
    expectedSchemaKey !== null && schema.key === expectedSchemaKey;
  const isDdlDclMission = data.missionId === "3" || data.missionId === "4";
  const isTaskReady = Boolean(data.task) && !data.isTaskLoading;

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
    if (!expectedSchemaKey) {
      return;
    }
    if (schema.key === expectedSchemaKey) {
      lastRequestedSchemaKeyRef.current = expectedSchemaKey;
      return;
    }
    if (lastRequestedSchemaKeyRef.current === expectedSchemaKey) {
      return;
    }
    lastRequestedSchemaKeyRef.current = expectedSchemaKey;
    dispatch(
      getDatabaseSchema({
        missionId: data.missionId,
        taskId: data.taskId,
      }),
    );
  }, [dispatch, expectedSchemaKey, schema.key, data.missionId, data.taskId]);

  const { resolvedDatabaseNodes, resolvedDatabaseEdges } = useMemo(() => {
    if (isSchemaCurrent && schema.nodes) {
      return {
        resolvedDatabaseNodes: schema.nodes,
        resolvedDatabaseEdges: schema.edges ?? [],
      };
    }

    if (isDdlDclMission) {
      return {
        resolvedDatabaseNodes: [],
        resolvedDatabaseEdges: [],
      };
    }

    const missionNumber =
      data.missionId !== undefined ? Number(data.missionId) : Number.NaN;
    const filteredNodes = databaseNodes.filter(
      (node) =>
        !Array.isArray(node.data.missionIds) ||
        (Number.isFinite(missionNumber) &&
          node.data.missionIds.includes(missionNumber)),
    );
    const visibleNodeIds = new Set(filteredNodes.map((node) => node.id));
    const filteredEdges = databaseEdges.filter(
      (edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target),
    );

    return {
      resolvedDatabaseNodes: filteredNodes,
      resolvedDatabaseEdges: filteredEdges,
    };
  }, [isSchemaCurrent, schema.nodes, schema.edges, isDdlDclMission, data.missionId]);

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
    if (!data.missionId || !data.taskId || !isTaskReady || queryRun.isSubmitting) {
      return;
    }
    try {
      const result = await dispatch(submitTaskSolution({
        taskId: data.taskId,
        missionId: data.missionId,
        payload: { sql_query: value },
      })).unwrap();

      if (result.submission?.is_correct) {
        toast.success(SubmitionToastText(result.submission));
        showAchievementToast(result.submission.awarded_achievements);
      } else {
        toast.error(SubmitionToastText(result.submission));
      }
    } catch (err: unknown) {
      toast.error(formatErrorMessage(err));
    }
  }, [dispatch, data.taskId, data.missionId, value, isTaskReady, queryRun.isSubmitting]);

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
        isTaskReady={isTaskReady}
        isSubmitting={queryRun.isSubmitting}
        submission={data.task?.submission ?? null}
        submitError={queryRun.submitError}
        missionId={data.missionId}
        sandboxAccess={isSchemaCurrent ? schema.sandboxAccess : null}
        task={data.task?.description}
        clueData={{
          clue: data.task?.clue?.clue,
          expectedResult: data.task?.expectedResult?.expected_result,
          isUserHasClue: Boolean(data.task?.isUserHasClue),
          isUserHasExpectedResult: Boolean(data.task?.isUserHasExpectedResult),
          clueCost: data.task?.clueCost ?? 0,
          expectedResultCost: data.task?.expectedResultCost ?? 0,
          getExpectedResult: getExpectedResult,
        }}
        databaseNodes={resolvedDatabaseNodes}
        databaseEdges={resolvedDatabaseEdges}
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
