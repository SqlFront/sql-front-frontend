import { isAxiosError } from "axios";

import { createAsyncThunk } from "@reduxjs/toolkit";

import { ClueDtoType, DatabaseSchemaResponseType, ExpectedResultType, QueryRunType, ResultQueryDataType, SubmissionResultType, TaskDataDtoType, TaskDataPayloadType } from "@/shared/types/task-type";
import api from "@/shared/config/axios";
import strings from "@/shared/consts/strings";

export const getTaskData = createAsyncThunk(
  "task/get",
  async (payload: TaskDataPayloadType, { rejectWithValue }) => {
    try {
      const response = await api.get<TaskDataDtoType>(strings.api.task(payload));

      return response.data;
      
    } catch (err) {
      if (isAxiosError(err)) {
        return rejectWithValue(err.response?.data);
      }
      
      return rejectWithValue(strings.unexpectedError);
    }
  }
);

export const runTaskQuery = createAsyncThunk(
  "task/run",
  async (payload: TaskDataPayloadType & QueryRunType, { rejectWithValue }) => {
    try {
      const response = await api.post<ResultQueryDataType>(strings.api.runTask(payload), payload.payload);

      return {
        ...payload,
        response: response.data,
      };

    } catch (err) {
      if (isAxiosError(err)) {
        return rejectWithValue(err.response?.data);
      }

      return rejectWithValue(strings.unexpectedError);
    }
  }
);

export const submitTaskSolution = createAsyncThunk(
  "task/submit",
  async (payload: TaskDataPayloadType & QueryRunType, { rejectWithValue }) => {
    try {
      const response = await api.post<SubmissionResultType>(strings.api.submitTaskSolution(payload), payload.payload);

      return {
        ...payload,
        submission: response.data,
      };

    } catch (err) {
      if (isAxiosError(err)) {
        return rejectWithValue(err.response?.data);
      }

      return rejectWithValue(strings.unexpectedError);
    }
  }
);

export const getTaskClueData = createAsyncThunk(
  "task/clue",
  async (payload: TaskDataPayloadType, { rejectWithValue }) => {
    try {
      const response = await api.post<ClueDtoType>(strings.api.clue(payload));

      return { clue: response.data, ...payload};
      
    } catch (err) {
      if (isAxiosError(err)) {
        return rejectWithValue(err.response?.data);
      }
      
      return rejectWithValue(strings.unexpectedError);
    }
  }
);

export const getTaskExpectedResultData = createAsyncThunk(
  "task/expectedResult",
  async (payload: TaskDataPayloadType, { rejectWithValue }) => {
    try {
      const response = await api.post<ExpectedResultType>(strings.api.expectedResult(payload));

      return { expectedResult: response.data, ...payload};
      
    } catch (err) {
      if (isAxiosError(err)) {
        return rejectWithValue(err.response?.data);
      }
      
      return rejectWithValue(strings.unexpectedError);
    }
  }
);

export type GetDatabaseSchemaArg =
  | boolean
  | {
      missionId?: string | number;
      taskId?: string | number;
      refresh?: boolean;
    }
  | undefined;

export type DatabaseSchemaPayloadType = DatabaseSchemaResponseType & {
  schemaKey: string;
};

export const getDatabaseSchema = createAsyncThunk(
  "task/getSchema",
  async (arg: GetDatabaseSchemaArg, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      let schemaKey = ".";

      if (typeof arg === "boolean") {
        if (arg) {
          params.set("refresh", "true");
        }
      } else if (arg) {
        const missionPart =
          arg.missionId !== undefined && arg.missionId !== null && arg.missionId !== ""
            ? String(arg.missionId)
            : "";
        const taskPart =
          arg.taskId !== undefined && arg.taskId !== null && arg.taskId !== ""
            ? String(arg.taskId)
            : "";
        schemaKey = `${missionPart}.${taskPart}`;

        if (missionPart) {
          params.set("mission_id", missionPart);
        }
        if (taskPart) {
          params.set("task_id", taskPart);
        }
        if (arg.refresh) {
          params.set("refresh", "true");
        }
      }

      const queryString = params.toString();
      const response = await api.get<DatabaseSchemaResponseType>(
        queryString
          ? `${strings.api.databaseSchema}?${queryString}`
          : strings.api.databaseSchema
      );
      return {
        ...response.data,
        schemaKey,
      } satisfies DatabaseSchemaPayloadType;
    } catch (err) {
      if (isAxiosError(err)) {
        return rejectWithValue(err.response?.data);
      }
      return rejectWithValue(strings.unexpectedError);
    }
  }
);
