import { EntityState, PayloadAction, createEntityAdapter, createSlice } from "@reduxjs/toolkit";

import {
  ClueDtoType,
  ErrorRunngingQuery,
  ExpectedResultType,
  QueryRunResponseType,
  SandboxAccessType,
  SubmissionResultType,
  TaskDataDtoType,
  TaskDataPayloadType,
  TaskQueryRunType,
} from "@/shared/types/task-type";
import type { Edge, Node } from "@xyflow/react";
import { DefaultStateType } from "@/shared/types/state-manager-types";

import { StateType } from "../store";
import {
  DatabaseSchemaPayloadType,
  getDatabaseSchema,
  getTaskClueData,
  getTaskData,
  getTaskExpectedResultData,
  runTaskQuery,
  submitTaskSolution,
} from "./actions/task-actions";

const extractErrorDetail = (payload: unknown, fallback: string): { message: string; hasDetail: boolean } => {
  if (typeof payload === "string") {
    return { message: payload, hasDetail: false };
  }
  if (typeof payload === "object" && payload !== null && "detail" in payload) {
    const detail = (payload as { detail: unknown }).detail;
    if (typeof detail === "string") {
      return { message: detail, hasDetail: true };
    }
    if (Array.isArray(detail)) {
      const joined = detail
        .map((item) => {
          if (typeof item === "object" && item !== null && "msg" in item) {
            const msg = (item as { msg: unknown }).msg;
            return typeof msg === "string" ? msg : String(msg);
          }
          return String(item);
        })
        .join(", ");
      return { message: joined || fallback, hasDetail: true };
    }
    return { message: JSON.stringify(detail), hasDetail: true };
  }
  return { message: fallback, hasDetail: false };
};

type TaskType = {
  taskId: number;
  missionId: number;
  title: string;
  description: string;
  isSolved: boolean;
  isUserHasClue: boolean;
  isUserHasExpectedResult: boolean;
  clueCost: number;
  expectedResultCost: number;
  previous: {
    taskId: number | null;
    missionId: number | null;
  } | null;
  next: {
    taskId: number | null;
    missionId: number | null;
  } | null;
  clue?: ClueDtoType;
  expectedResult?: ExpectedResultType;
  submission: SubmissionResultType | null;
  difficulty?: string;
  userSolution?: string;
};

type TasksStateType = DefaultStateType &
  EntityState<TaskType, string> &
  {
    queryRun: DefaultStateType &
      TaskQueryRunType & {
        isSubmitting: boolean;
        submitError: string | null;
      };
  } &
  {
    schema: {
      key: string | null;
      nodes: Node[] | null;
      edges: Edge[] | null;
      sandboxAccess: SandboxAccessType | null;
      isLoading: boolean;
      error: string | null;
    };
  };

const tasksAdapter = createEntityAdapter<TaskType, string>({
  selectId: (task) => `${task.missionId}.${task.taskId}`,
});

const initialQueryRun = {
  query: null,
  result: null,
  queryError: null,
  isSubmitting: false,
  submitError: null,
  isLoading: false,
  error: null,
};

const initialState: TasksStateType = tasksAdapter.getInitialState({
  queryRun: initialQueryRun,
  isLoading: false,
  error: null,
  schema: {
    key: null,
    nodes: null,
    edges: null,
    sandboxAccess: null,
    isLoading: false,
    error: null,
  },
});

export const tasksSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
    resetQueryRun: (state) => {
      state.queryRun = initialQueryRun;
    },
  },
  extraReducers: (builder) => {
    builder
      // getTaskData
      .addCase(getTaskData.pending.type, (state) => {
        state.isLoading = true;
      })
      .addCase(getTaskData.fulfilled.type, (state, action: PayloadAction<TaskDataDtoType>) => {
        state.isLoading = false;
        state.error = null;

        const task = {
          taskId: action.payload.task_id,
          missionId: action.payload.mission_id,
          title: action.payload.title,
          description: action.payload.description,
          isSolved: action.payload.is_solved,
          isUserHasClue: action.payload.has_clue1,
          isUserHasExpectedResult: action.payload.has_clue2,
          clueCost: action.payload.clue_cost ?? 0,
          expectedResultCost: action.payload.expected_result_cost ?? 0,
          clue: action.payload.clue ? { points_spent: 0, total_score: 0, clue: action.payload.clue } : undefined,
          expectedResult: action.payload.expected_result ? { points_spent: 0, total_score: 0, expected_result: action.payload.expected_result } : undefined,
          previous: {
            taskId: action.payload.previous.task_id,
            missionId: action.payload.previous.mission_id,
          },
          next: {
            taskId: action.payload.next.task_id,
            missionId: action.payload.next.mission_id,
          },
          submission: null,
          difficulty: action.payload.difficulty,
          userSolution: action.payload.user_solution,
        };

        tasksAdapter.upsertOne(state, task);
      })
      .addCase(getTaskData.rejected.type, (state, action: PayloadAction<string>) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      //getTaskClueData
      .addCase(getTaskClueData.pending.type, (state) => {
        state.isLoading = true;
      })
      .addCase(getTaskClueData.fulfilled.type, (state, action: PayloadAction<TaskDataPayloadType & { clue: ClueDtoType }>) => {
        state.isLoading = false;
        state.error = null;

        tasksAdapter.updateOne(state, {
          id: `${action.payload.missionId}.${action.payload.taskId}`,
          changes: {
            clue: action.payload.clue,
            isUserHasClue: true,
            clueCost: 0,
          },
        });
      })
      .addCase(getTaskClueData.rejected.type, (state, action: PayloadAction<string | ErrorRunngingQuery>) => {
        state.isLoading = false;

        const response = action.payload;

        if (typeof response !== "string" && "detail" in response) {
          state.error = response.detail;
        } else {
          state.error = typeof action.payload === "string" ? action.payload : "Unknown error";
        }
      })

      //getTaskExpectedResultData
      .addCase(getTaskExpectedResultData.pending.type, (state) => {
        state.isLoading = true;
      })
      .addCase(getTaskExpectedResultData.fulfilled.type, (state, action: PayloadAction<TaskDataPayloadType & { expectedResult: ExpectedResultType }>) => {
        state.isLoading = false;
        state.error = null;

        tasksAdapter.updateOne(state, {
          id: `${action.payload.missionId}.${action.payload.taskId}`,
          changes: {
            expectedResult: action.payload.expectedResult,
            isUserHasExpectedResult: true,
            expectedResultCost: 0,
          },
        });
      })
      .addCase(getTaskExpectedResultData.rejected.type, (state, action: PayloadAction<string | ErrorRunngingQuery>) => {
        state.isLoading = false;
        
        const response = action.payload;

        if (typeof response !== "string" && "detail" in response) {
          state.error = response.detail;
        } else {
          state.error = typeof action.payload === "string" ? action.payload : "Unknown error";
        }
      })

      //runTaskQuery
      .addCase(runTaskQuery.pending.type, (state) => {
        state.queryRun.isLoading = true;
        state.queryRun.submitError = null;
      })
      .addCase(runTaskQuery.fulfilled.type, (state, action: PayloadAction<QueryRunResponseType>) => {
        state.queryRun = {
          isLoading: false,
          isSubmitting: false,
          submitError: null,
          error: null,
          query: action.payload.payload.sql_query,
          result: action.payload.response,
          queryError: null,
        };
      })
      .addCase(runTaskQuery.rejected.type, (state, action: PayloadAction<string | ErrorRunngingQuery>) => {
        state.queryRun.isLoading = false;
        state.queryRun.isSubmitting = false;
        state.queryRun.result = null;

        const { message, hasDetail } = extractErrorDetail(action.payload, "Ошибка выполнения запроса");
        state.queryRun.queryError = message;
        if (hasDetail) {
          state.queryRun.error = null;
        } else {
          state.error = message;
        }
      })

      //submitTaskSolution
      .addCase(submitTaskSolution.pending.type, (state) => {
        state.queryRun.isLoading = true;
        state.queryRun.isSubmitting = true;
        state.queryRun.submitError = null;
      })
      .addCase(submitTaskSolution.fulfilled.type, (state, action: PayloadAction<TaskDataPayloadType & { submission: SubmissionResultType }>) => {
        state.queryRun.isLoading = false;
        state.queryRun.isSubmitting = false;
        state.queryRun.error = null;
        state.queryRun.queryError = null;
        state.queryRun.submitError = null;

        const taskKey = `${action.payload.missionId}.${action.payload.taskId}`;
        const existing = state.entities[taskKey];
        const nextSolved = Boolean(existing?.isSolved || action.payload.submission.is_correct);

        tasksAdapter.updateOne(state, {
          id: taskKey,
          changes: {
            submission: action.payload.submission,
            isSolved: nextSolved,
            ...(action.payload.submission.is_correct
              ? { clueCost: 0, expectedResultCost: 0 }
              : {}),
          },
        });

        const { submission } = action.payload;
        if (submission.columns && submission.columns.length > 0) {
          const rows = submission.data ?? [];
          state.queryRun.result = {
            columns: submission.columns,
            data: rows,
            row_count: rows.length,
            display_data: submission.display_data,
            is_status: submission.is_status,
          };
        } else if (submission.is_correct) {
          state.queryRun.result = {
            columns: ["Статус операции"],
            data: [[submission.hint || "Решение успешно проверено и принято"]],
            row_count: 1,
            is_status: true,
          };
          state.queryRun.queryError = null;
        } else {
          state.queryRun.result = null;
          state.queryRun.queryError = null;
        }
      })
      .addCase(submitTaskSolution.rejected.type, (state, action: PayloadAction<string | ErrorRunngingQuery>) => {
        state.queryRun.isLoading = false;
        state.queryRun.isSubmitting = false;
        state.queryRun.result = null;
        state.queryRun.queryError = null;

        const { message, hasDetail } = extractErrorDetail(action.payload, "Ошибка выполнения запроса");
        state.queryRun.submitError = message;
        if (hasDetail) {
          state.queryRun.error = null;
        } else {
          state.error = message;
        }
      })
      .addCase(getDatabaseSchema.pending.type, (state) => {
        state.schema.isLoading = true;
        state.schema.error = null;
      })
      .addCase(getDatabaseSchema.fulfilled.type, (state, action: PayloadAction<DatabaseSchemaPayloadType>) => {
        state.schema.isLoading = false;
        state.schema.key = action.payload.schemaKey;
        state.schema.nodes = action.payload.nodes;
        state.schema.edges = action.payload.edges;
        state.schema.sandboxAccess = action.payload.sandbox_access ?? null;
        state.schema.error = null;
      })
      .addCase(getDatabaseSchema.rejected.type, (state, action: PayloadAction<string>) => {
        state.schema.isLoading = false;
        state.schema.error = typeof action.payload === "string" ? action.payload : "Не удалось загрузить схему БД";
      });
  },
});

export const tasksSelectors = tasksAdapter.getSelectors<StateType>(
  (state) => state.task,
);

export default tasksSlice.reducer;
