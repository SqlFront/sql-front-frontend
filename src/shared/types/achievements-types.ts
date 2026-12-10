export type AchievementProgressType = {
  current: number;
  required: number;
};

export type AchievementTierType = {
  level: number;
  max_level: number;
  next_fraction: number | null;
  dates: (string | null)[];
};

export type AchievementType = {
  achievement_id: number;
  category: string;
  name: string | null;
  description: string | null;
  historical_info: string | null;
  hint: string | null;
  is_secret: boolean;
  is_earned: boolean;
  awarded_at: string | null;
  progress: AchievementProgressType | null;
  tier: AchievementTierType | null;
};

export type AchievementCategoryType = {
  name: string;
  achievements: AchievementType[];
};

export type AchievementsType = {
  categories: AchievementCategoryType[];
  earned: number;
  total: number;
};

export type AchievementSubmitType = {
  achievement_id: number;
  name: string;
  description: string;
  level?: number | null;
  max_level?: number | null;
  reason?: string | null;
};

export type AchievementEventType = "history_source_opened" | "theory_doc_opened";

export type AchievementEmblemState = "earned" | "locked" | "secret";

export type AchievementStatusFilter = "all" | "earned" | "locked";
