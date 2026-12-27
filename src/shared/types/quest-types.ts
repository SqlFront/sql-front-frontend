import { QuestIds } from "../consts/quest-id";
import { AchievementSubmitType } from "./achievements-types";
import { ResultQueryDataType } from "./task-type";

export type SceneProgressType = "legend" | "task";

export type QuestClueData = {
  clue?: string;
  isUserHasClue: boolean;
  isQuestHasClue: boolean;
};

export type QuestProgressType = {
  scene_id: string;
  legend: string;
  task: string | null;
  has_clue: boolean;
  total_scenes?: number;
  completed_scenes?: number;
  percent_completed?: number;
};

export type QuestClueResponseType = {
  scene_id?: string;
  clue: string;
};

export type QuestHistoryItemType = {
  scene_id: string;
  user_query?: string | null;
  created_at?: string | null;
  legend?: string | null;
  task?: string | null;
  is_branching?: boolean;
  expected_result?: ResultQueryDataType | {
    query_type?: string;
    target_table?: string;
    target_column?: string;
  } | null;
};

export type QuestHistoryResponseType = {
  history: QuestHistoryItemType[];
};

export type RunQuestQueryType = {
  scene_id: string;
  sql_query: string;
};

export type RunQuestQueryResponseType = { response: ResultQueryDataType } & { sql_query: string };

export type SubmitQueryResultType = {
  is_correct: boolean;
  points: {
    earned: number;
    penalty: number;
  };
  is_quest_completed: boolean;
  awarded_achievements: AchievementSubmitType[];
  message?: string | null;
  hint?: string | null;
  execution_result?: ResultQueryDataType | null;
  current_points?: number | null;
  expected_result?: ResultQueryDataType | null;
};

export type SubmitQueryResultResponseType = { response: SubmitQueryResultType } & { sql_query: string };

export type QuestListItemType = {
  id: QuestIds;
  title?: string;
  description: string;
  is_completed: boolean;
  is_started?: boolean;
  current_scene_id?: string | null;
  completed_scenes?: number;
  total_scenes?: number;
  percent_completed?: number;
};

export type QuestListDataType = QuestListItemType[];
