import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { RoutineDayOrder } from '@routine-challenger/types';

export interface DayOrderState {
  byDate: Record<string, RoutineDayOrder>;
}

const initialState: DayOrderState = {
  byDate: {},
};

export const dayOrderSlice = createSlice({
  name: 'dayOrder',
  initialState,
  reducers: {
    setDayOrders(state, action: PayloadAction<RoutineDayOrder[]>) {
      state.byDate = {};
      action.payload.forEach(item => {
        state.byDate[item.date] = item;
      });
    },
    upsertDayOrder(state, action: PayloadAction<RoutineDayOrder>) {
      state.byDate[action.payload.date] = action.payload;
    },
  },
});

export const { setDayOrders, upsertDayOrder } = dayOrderSlice.actions;
export default dayOrderSlice.reducer;
