import { configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import routineReducer from './slices/routineSlice';
import recordReducer from './slices/recordSlice';
import userReducer from './slices/userSlice';
import dateReducer, { initializeDateState } from './slices/dateSlice';
import dayDifficultyReducer from './slices/dayDifficultySlice';
import dayOrderReducer from './slices/dayOrderSlice';
import dailyReflectionReducer from './slices/dailyReflectionSlice';

export * from './slices/routineSlice';
export * from './slices/recordSlice';
export * from './slices/userSlice';
export * from './slices/dateSlice';
export * from './slices/dayDifficultySlice';
export * from './slices/dayOrderSlice';
export * from './slices/dailyReflectionSlice';

export const makeStore = (initialDate?: string) => {
  const store = configureStore({
    reducer: {
      routine: routineReducer,
      record: recordReducer,
      user: userReducer,
      date: dateReducer,
      dayDifficulty: dayDifficultyReducer,
      dayOrder: dayOrderReducer,
      dailyReflection: dailyReflectionReducer,
    },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: false,
      }),
  });

  if (initialDate) {
    store.dispatch(initializeDateState(initialDate));
  }

  return store;
};

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
