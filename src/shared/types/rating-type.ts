export type RatingAchievementType = {
  achievement_id: number;
  name: string;
};

export type UserRatingType = {
  login: string;
  fullname: string;
  group: string;
  total_score: number;
  place: number;
  achievements: RatingAchievementType[];
};

export type RatingTypeDto = {
  top_users: UserRatingType[];
};

export type RatingType = RatingTypeDto & {
  currentUser: UserRatingType | null;
};
