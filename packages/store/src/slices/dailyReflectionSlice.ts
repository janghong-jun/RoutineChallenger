import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { DailyReflection } from '@routine-challenger/types';

export interface DailyReflectionState {
  byDate: Record<string, DailyReflection>;
  isLoading: boolean;
}

const initialState: DailyReflectionState = {
  byDate: {},
  isLoading: false,
};

export const dailyReflectionSlice = createSlice({
  name: 'dailyReflection',
  initialState,
  reducers: {
    setDailyReflections(state, action: PayloadAction<DailyReflection[]>) {
      state.byDate = {};
      action.payload.forEach(item => {
        state.byDate[item.date] = item;
      });
    },
    upsertDailyReflection(state, action: PayloadAction<DailyReflection>) {
      state.byDate[action.payload.date] = action.payload;
    },
    setDailyReflectionLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },
  },
});

export const { setDailyReflections, upsertDailyReflection, setDailyReflectionLoading } =
  dailyReflectionSlice.actions;

export default dailyReflectionSlice.reducer;
