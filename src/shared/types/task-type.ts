import type { Edge, Node } from "@xyflow/react";
import { AchievementSubmitType } from "./achievements-types";

export type ResultQueryBaseType = {
  columns: string[];
  data: (number | string | boolean | null)[][];
  row_count: number;
  display_data?: (string | null)[][];
  is_status?: boolean;
};

export type ResultQueryDataType = ResultQueryBaseType & {
  mode?: string;
  checklist?: string[];
  user_output?: ResultQueryBaseType | null;
  test_output?: ResultQueryBaseType | null;
};

export type TaskQueryRunType = {
  query: string | null;
  result: ResultQueryDataType | null;
  queryError: string | null;
  isSubmitting?: boolean;
  submitError?: string | null;
};

export type ErrorRunngingQuery = {
  detail: string,
};

export type TaskDataPayloadType = {
  taskId: string,
  missionId: string,
};

export type QueryRunType = {
  payload: { sql_query: string };
};

export type QueryRunResponseType = TaskDataPayloadType & QueryRunType & { response: ResultQueryDataType };

export type TaskDataDtoType = {
  task_id: number,
  mission_id: number,
  title: string,
  description: string,
  is_solved: boolean,
  has_clue1: boolean,
  has_clue2: boolean,
  previous: {
    mission_id: number | null,
    task_id: number | null,
  },
  next: {
    mission_id: number | null,
    task_id: number | null,
  },
  difficulty?: string,
  user_solution?: string,
  clue?: string,
  expected_result?: ResultQueryDataType,
  clue_cost?: number,
  expected_result_cost?: number,
};

export type ClueDtoType = {
  points_spent: number;
  total_score: number;
  clue: string;
};

export type ExpectedResultType = {
  points_spent: number;
  total_score: number;
  expected_result: ResultQueryDataType,
};

export type TaskClueData = {
  clue?: string;
  expectedResult?: ResultQueryDataType;
  isUserHasClue: boolean;
  isUserHasExpectedResult: boolean;
  clueCost?: number;
  expectedResultCost?: number;
  getExpectedResult: () => void;
};

export type SubmissionResultType = {
  is_correct: boolean;
  message: string;
  was_solved_before: boolean;
  points_earned: number;
  points_penalty: number;
  current_points: number;
  awarded_achievements: AchievementSubmitType[];
  columns?: string[];
  data?: (number | string | boolean | null)[][];
  display_data?: (string | null)[][];
  is_status?: boolean;
  hint?: string;
};

export type SandboxAccessType = {
  roles: { name: string; login: boolean; can_create_role?: boolean }[];
  memberships: { member: string; role: string; admin_option?: boolean }[];
  schema_grants: { schema: string; grantee: string; privileges: string[] }[];
  table_grants: { table: string; grantee: string; privileges: string[]; grantable?: string[] }[];
  column_grants: { table: string; column: string; grantee: string; privilege: string }[];
  default_privs: { schema: string; for_role?: string; object_type: string; grantee: string; privilege: string }[];
  policies: { table: string; name: string; command: string; roles: string[]; using?: string | null; with_check?: string | null }[];
};

export type DatabaseSchemaResponseType = {
  nodes: Node[];
  edges: Edge[];
  sandbox_access?: SandboxAccessType | null;
};
