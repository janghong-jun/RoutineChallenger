import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { DifficultyLevel, Routine, RoutineCategory } from '@routine-challenger/types';

export interface RoutineState {
  routines: Routine[];
  selectedCategory: RoutineCategory | 'ALL';
  isLoading: boolean;
  error: string | null;
}

const initialState: RoutineState = {
  routines: [],
  selectedCategory: 'ALL',
  isLoading: false,
  error: null,
};

export const routineSlice = createSlice({
  name: 'routine',
  initialState,
  reducers: {
    setRoutines(state, action: PayloadAction<Routine[]>) {
      state.routines = action.payload;
    },
    addRoutine(state, action: PayloadAction<Routine>) {
      state.routines.push(action.payload);
    },
    updateRoutine(state, action: PayloadAction<Routine>) {
      const index = state.routines.findIndex(r => r.id === action.payload.id);
      if (index >= 0) {
        state.routines[index] = action.payload;
      }
    },
    deleteRoutine(state, action: PayloadAction<{ id: string; fromDate: string }>) {
      const routine = state.routines.find(r => r.id === action.payload.id);
      if (routine) {
        routine.status = 'ACTIVE';
        routine.deletedFromDate = action.payload.fromDate;
        routine.updatedAt = new Date().toISOString();
      }
    },
    setRoutineDifficulty(state, action: PayloadAction<{ id: string; newLevel: DifficultyLevel }>) {
      const routine = state.routines.find(r => r.id === action.payload.id);
      if (routine) {
        routine.difficultyLevel = action.payload.newLevel;
        routine.updatedAt = new Date().toISOString();
      }
    },
    setSelectedCategory(state, action: PayloadAction<RoutineCategory | 'ALL'>) {
      state.selectedCategory = action.payload;
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
  },
});

export const {
  setRoutines,
  addRoutine,
  updateRoutine,
  deleteRoutine,
  setRoutineDifficulty,
  setSelectedCategory,
  setLoading,
  setError,
} = routineSlice.actions;

export default routineSlice.reducer;
