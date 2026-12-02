import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  defaultHolidayService,
  getKoreaTodayDateString,
  shiftDateString,
} from '@routine-challenger/core';

export { getKoreaTodayDateString, shiftDateString };

export interface DateState {
  selectedDate: string; // YYYY-MM-DD
  todayDate: string; // YYYY-MM-DD
  isHoliday: boolean;
  holidayName: string | null;
}

const initialToday = getKoreaTodayDateString();
const initialHoliday = defaultHolidayService.getHoliday(initialToday);

const initialState: DateState = {
  selectedDate: initialToday,
  todayDate: initialToday,
  isHoliday: initialHoliday !== undefined,
  holidayName: initialHoliday ? initialHoliday.name : null,
};

export const dateSlice = createSlice({
  name: 'date',
  initialState,
  reducers: {
    initializeDateState(state, action: PayloadAction<string>) {
      state.selectedDate = action.payload;
      state.todayDate = action.payload;
      const holiday = defaultHolidayService.getHoliday(action.payload);
      state.isHoliday = holiday !== undefined;
      state.holidayName = holiday ? holiday.name : null;
    },
    setSelectedDate(state, action: PayloadAction<string>) {
      state.selectedDate = action.payload;
      const holiday = defaultHolidayService.getHoliday(action.payload);
      state.isHoliday = holiday !== undefined;
      state.holidayName = holiday ? holiday.name : null;
    },
    goToToday(state) {
      const today = getKoreaTodayDateString();
      state.todayDate = today;
      state.selectedDate = today;
      const holiday = defaultHolidayService.getHoliday(today);
      state.isHoliday = holiday !== undefined;
      state.holidayName = holiday ? holiday.name : null;
    },
    goToPreviousDay(state) {
      const prevDate = shiftDateString(state.selectedDate, -1);
      state.selectedDate = prevDate;
      const holiday = defaultHolidayService.getHoliday(prevDate);
      state.isHoliday = holiday !== undefined;
      state.holidayName = holiday ? holiday.name : null;
    },
    goToNextDay(state) {
      const nextDate = shiftDateString(state.selectedDate, 1);
      state.selectedDate = nextDate;
      const holiday = defaultHolidayService.getHoliday(nextDate);
      state.isHoliday = holiday !== undefined;
      state.holidayName = holiday ? holiday.name : null;
    },
  },
});

export const { initializeDateState, setSelectedDate, goToToday, goToPreviousDay, goToNextDay } =
  dateSlice.actions;

export default dateSlice.reducer;
