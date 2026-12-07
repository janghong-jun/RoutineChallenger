/** JSON 가져오기·스냅샷 검증 상한 (비즈니스 정책) */
export const SNAPSHOT_IMPORT_POLICY = {
  /** 가져올 JSON 파일 최대 크기(문자/바이트 기준 UTF-8) */
  maxFileBytes: 10 * 1024 * 1024,
  maxRoutines: 500,
  maxRecords: 50_000,
  maxExpHistory: 50_000,
  maxCustomHolidays: 500,
  maxUserRoutineTemplates: 500,
  maxRoutineDayDifficulties: 50_000,
  maxRoutineDayOrders: 10_000,
  maxRoutineIdsPerDayOrder: 500,
  maxDailyReflections: 5_000,
  maxPausedDatesPerRoutine: 3_650,
  maxUnlockedTitleIds: 200,
  maxReasonLength: 500,
  maxHolidayNameLength: 100,
  maxNoteLength: 1_000,
  maxIconNameLength: 64,
  maxIdLength: 128,
} as const;
