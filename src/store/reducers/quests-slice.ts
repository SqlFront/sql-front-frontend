import { EntityState, PayloadAction, createEntityAdapter, createSlice } from "@reduxjs/toolkit";

import {
  QuestHistoryItemType,
  QuestListDataType,
  QuestProgressType,
  RunQuestQueryResponseType,
  SceneProgressType,
  SubmitQueryResultResponseType,
  SubmitQueryResultType,
} from "@/shared/types/quest-types";
import { QuestIds } from "@/shared/consts/quest-id";
import { DefaultStateType } from "@/shared/types/state-manager-types";
import { TaskQueryRunType } from "@/shared/types/task-type";
import strings from "@/shared/consts/strings";

import {
  getQuestHistory,
  getQuestList,
  getQuestProgress,
  getQuestSceneClue,
  runQuestQuery,
  submitQuestQuery,
} from "./actions/quest-action";
import { StateType } from "../store";

type QuestStateType = {
  questId: QuestIds;
  sceneId: string | null;
  sceneProgress: SceneProgressType;
  legend: string | null;
  task: string | null;
  isQuestHasClue: boolean;
  isUserHasClue: boolean;
  clue?: string;
  totalScenes: number;
  completedScenes: number;
  percentCompleted: number;
};

type QuestsStateType = DefaultStateType &
  EntityState<QuestStateType, QuestIds> & {
    queryRun: DefaultStateType & TaskQueryRunType;
    submission: DefaultStateType & SubmitQueryResultType;
    hasSubmitted: boolean;
    questList: DefaultStateType & { data: QuestListDataType };
    history: DefaultStateType & { data: QuestHistoryItemType[] };
  };

export const extractErrorMessage = (payload: unknown): string => {
  if (typeof payload === "string") {
    return payload;
  }
  if (payload && typeof payload === "object" && "detail" in payload) {
    const detail = (payload as { detail: unknown }).detail;
    if (typeof detail === "string") {
      return detail;
    }
    if (Array.isArray(detail)) {
      return detail
        .map((item) =>
          item && typeof item === "object" && "msg" in item
            ? String((item as { msg: unknown }).msg)
            : String(item),
        )
        .join("; ");
    }
    if (detail !== null && detail !== undefined) {
      return String(detail);
    }
  }
  return strings.unexpectedError;
};

const questsAdapter = createEntityAdapter<QuestStateType, QuestIds>({
  selectId: (quest) => quest.questId,
});

const initialQueryRun = {
  query: null,
  result: null,
  queryError: null,
  isLoading: false,
  error: null,
};

const initialSubmission: DefaultStateType & SubmitQueryResultType = {
  is_correct: false,
  points: {
    earned: 0,
    penalty: 0,
  },
  is_quest_completed: false,
  awarded_achievements: [],
  message: null,
  hint: null,
  execution_result: null,
  current_points: null,
  expected_result: null,
  isLoading: false,
  error: null,
};

const initialState: QuestsStateType = questsAdapter.getInitialState({
  queryRun: initialQueryRun,
  submission: initialSubmission,
  hasSubmitted: false,
  questList: {
    data: [],
    isLoading: false,
    error: null,
  },
  history: {
    data: [],
    isLoading: false,
    error: null,
  },
  isLoading: false,
  error: null,
});

export const questSlice = createSlice({
  name: "quest",
  initialState,
  reducers: {
    goToTask: (state, action: PayloadAction<QuestIds>) => {
      questsAdapter.updateOne(state, {
        id: action.payload,
        changes: {
          sceneProgress: "task",
        },
      });
    },
    resetSceneData: (state) => {
      state.queryRun = initialQueryRun;
      state.submission = initialSubmission;
      state.hasSubmitted = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // getQuestList
      .addCase(getQuestList.pending.type, (state) => {
        state.questList.isLoading = true;
      })
      .addCase(getQuestList.fulfilled.type, (state, action: PayloadAction<QuestListDataType>) => {
        state.questList.isLoading = false;
        state.questList.error = null;
        state.questList.data = action.payload;
      })
      .addCase(getQuestList.rejected.type, (state, action: PayloadAction<unknown>) => {
        state.questList.isLoading = false;
        state.questList.error = extractErrorMessage(action.payload);
      })

      // getQuestProgress
      .addCase(getQuestProgress.pending.type, (state) => {
        state.isLoading = true;
      })
      .addCase(
        getQuestProgress.fulfilled.type,
        (state, action: PayloadAction<QuestProgressType & { questId: QuestIds }>) => {
          state.isLoading = false;
          state.error = null;

          const existing = state.entities[action.payload.questId];
          const isSameScene = existing?.sceneId === action.payload.scene_id;

          if (!isSameScene) {
            state.queryRun = initialQueryRun;
            state.submission = initialSubmission;
            state.hasSubmitted = false;
          }

          const quest: QuestStateType = {
            questId: action.payload.questId,
            sceneId: action.payload.scene_id,
            sceneProgress: isSameScene ? existing.sceneProgress : "legend",
            legend: action.payload.legend,
            task: action.payload.task,
            isQuestHasClue: action.payload.has_clue,
            isUserHasClue: isSameScene ? existing.isUserHasClue : false,
            clue: isSameScene ? existing.clue : undefined,
            totalScenes: action.payload.total_scenes ?? 0,
            completedScenes: action.payload.completed_scenes ?? 0,
            percentCompleted: action.payload.percent_completed ?? 0,
          };

          questsAdapter.upsertOne(state, quest);
        },
      )
      .addCase(getQuestProgress.rejected.type, (state, action: PayloadAction<unknown>) => {
        state.isLoading = false;
        state.error = extractErrorMessage(action.payload);
      })

      // getQuestSceneClue
      .addCase(
        getQuestSceneClue.fulfilled.type,
        (state, action: PayloadAction<{ questId: QuestIds; sceneId: string; clue: string }>) => {
          const existing = state.entities[action.payload.questId];
          if (existing && existing.sceneId === action.payload.sceneId) {
            questsAdapter.updateOne(state, {
              id: action.payload.questId,
              changes: {
                isUserHasClue: true,
                clue: action.payload.clue,
              },
            });
          }
        },
      )

      // getQuestHistory
      .addCase(getQuestHistory.pending.type, (state) => {
        state.history.isLoading = true;
        state.history.error = null;
      })
      .addCase(getQuestHistory.fulfilled.type, (state, action: PayloadAction<QuestHistoryItemType[]>) => {
        state.history.isLoading = false;
        state.history.error = null;
        state.history.data = action.payload;
      })
      .addCase(getQuestHistory.rejected.type, (state, action: PayloadAction<unknown>) => {
        state.history.isLoading = false;
        state.history.error = extractErrorMessage(action.payload);
      })

      // runQuestQuery
      .addCase(runQuestQuery.pending.type, (state) => {
        state.isLoading = true;
        state.queryRun.isLoading = true;
        state.hasSubmitted = false;
        state.submission = initialSubmission;
      })
      .addCase(runQuestQuery.fulfilled.type, (state, action: PayloadAction<RunQuestQueryResponseType>) => {
        state.isLoading = false;
        state.error = null;

        state.queryRun = {
          isLoading: false,
          error: null,
          query: action.payload.sql_query,
          result: action.payload.response,
          queryError: null,
        };
      })
      .addCase(runQuestQuery.rejected.type, (state, action: PayloadAction<unknown>) => {
        state.isLoading = false;
        state.queryRun.isLoading = false;
        state.queryRun.result = null;

        const message = extractErrorMessage(action.payload);
        if (action.payload && typeof action.payload === "object" && "detail" in action.payload) {
          state.queryRun.queryError = message;
          state.queryRun.error = null;
        } else {
          state.error = message;
          state.queryRun.queryError = message;
        }
      })

      // submitQuestQuery
      .addCase(submitQuestQuery.pending.type, (state) => {
        state.isLoading = true;
        state.submission.isLoading = true;
      })
      .addCase(
        submitQuestQuery.fulfilled.type,
        (state, action: PayloadAction<SubmitQueryResultResponseType>) => {
          state.isLoading = false;
          state.error = null;
          state.hasSubmitted = true;

          const res = action.payload.response;
          state.submission = {
            isLoading: false,
            error: null,
            ...res,
          };

          if (res.execution_result) {
            state.queryRun.result = res.execution_result;
            state.queryRun.queryError = null;
          } else if (!res.is_correct) {
            state.queryRun.result = null;
            state.queryRun.queryError = res.hint || res.message || "Запрос не прошёл проверку";
          }
        },
      )
      .addCase(submitQuestQuery.rejected.type, (state, action: PayloadAction<unknown>) => {
        state.isLoading = false;
        state.submission.isLoading = false;
        state.queryRun.isLoading = false;
        state.queryRun.result = null;

        const message = extractErrorMessage(action.payload);
        if (action.payload && typeof action.payload === "object" && "detail" in action.payload) {
          state.queryRun.queryError = message;
          state.queryRun.error = null;
        } else {
          state.error = message;
          state.queryRun.queryError = message;
        }
      });
  },
});

export const questsSelectors = questsAdapter.getSelectors(
  (state: StateType) => state.quest,
);

export default questSlice.reducer;
