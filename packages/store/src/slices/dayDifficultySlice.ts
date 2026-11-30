import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { RoutineDayDifficulty } from '@routine-challenger/types';

export interface DayDifficultyState {
  byId: Record<string, RoutineDayDifficulty>;
}

const initialState: DayDifficultyState = {
  byId: {},
};

export const dayDifficultySlice = createSlice({
  name: 'dayDifficulty',
  initialState,
  reducers: {
    setDayDifficulties(state, action: PayloadAction<RoutineDayDifficulty[]>) {
      state.byId = {};
      action.payload.forEach(item => {
        state.byId[item.id] = item;
      });
    },
    upsertDayDifficulty(state, action: PayloadAction<RoutineDayDifficulty>) {
      state.byId[action.payload.id] = action.payload;
    },
  },
});

export const { setDayDifficulties, upsertDayDifficulty } = dayDifficultySlice.actions;
export default dayDifficultySlice.reducer;
