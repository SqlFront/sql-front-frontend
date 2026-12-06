import { PayloadAction, createSlice } from "@reduxjs/toolkit";

import { getAchievements } from "./actions/achievements-action";
import { logoutUser } from "./actions/auth-action";
import { AchievementsType } from "@/shared/types/achievements-types";
import { DefaultStateType } from "@/shared/types/state-manager-types";

type AchievementsState = DefaultStateType & {
  achievements: AchievementsType | null;
};

const initialState: AchievementsState = {
  achievements: null,
  isLoading: false,
  error: null,
};

export const achievementsSlice = createSlice({
  name: "achievements",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // getAchievements
      .addCase(getAchievements.pending.type, (state) => {
        state.isLoading = true;
      })
      .addCase(getAchievements.fulfilled.type, (state, action: PayloadAction<AchievementsType>) => {
        state.isLoading = false;
        state.error = null;
        state.achievements = action.payload;
      })
      .addCase(getAchievements.rejected.type, (state, action: PayloadAction<string>) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(logoutUser.fulfilled.type, () => initialState)
      .addCase(logoutUser.rejected.type, () => initialState);
  }
});

export default achievementsSlice.reducer;
