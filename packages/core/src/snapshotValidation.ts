import { SNAPSHOT_IMPORT_POLICY } from '@routine-challenger/data';
import type { AppDataSnapshot } from '@routine-challenger/types';
import { validateDailyReflectionContent } from './dailyReflection';

export { SNAPSHOT_IMPORT_POLICY };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const ROUTINE_CATEGORIES = new Set(['EXERCISE', 'LEARNING', 'SELF_CARE', 'HABIT']);
const TARGET_TYPES = new Set(['TIME', 'COUNT']);
const FREQUENCY_TYPES = new Set(['DAILY', 'WEEKDAYS', 'WEEKENDS', 'WEEKLY_DAYS']);
const ROUTINE_STATUSES = new Set(['ACTIVE', 'PAUSED', 'DELETED']);
const EXP_TYPES = new Set([
  'EARN_NORMAL',
  'EARN_HOLIDAY',
  'DEDUCT_NORMAL',
  'DEDUCT_HOLIDAY',
  'ADJUSTMENT',
]);

type ParseResult = { ok: true; snapshot: AppDataSnapshot } | { ok: false; message: string };

function fail(path: string, detail: string): ParseResult {
  return {
    ok: false,
    message: `가져올 JSON 데이터의 형식이 올바르지 않습니다. (${path}: ${detail})`,
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasPrototypePollutionKey(obj: Record<string, unknown>): boolean {
  return Object.prototype.hasOwnProperty.call(obj, '__proto__');
}

function checkString(
  value: unknown,
  path: string,
  { required, maxLength }: { required: boolean; maxLength: number }
): string | ParseResult {
  if (value === undefined || value === null) {
    if (required) {
      return fail(path, '문자열이 필요합니다.');
    }
    return '';
  }
  if (typeof value !== 'string') {
    return fail(path, '문자열이어야 합니다.');
  }
  if (required && value.trim() === '') {
    return fail(path, '비어 있을 수 없습니다.');
  }
  if (value.length > maxLength) {
    return fail(path, `최대 ${maxLength}자까지 허용됩니다.`);
  }
  return value;
}

function checkDate(value: unknown, path: string, required = true): string | ParseResult {
  const str = checkString(value, path, { required, maxLength: 10 });
  if (typeof str !== 'string') {
    return str;
  }
  if (!required && str === '') {
    return '';
  }
  if (!DATE_RE.test(str)) {
    return fail(path, 'YYYY-MM-DD 형식이어야 합니다.');
  }
  return str;
}

function checkIsoTimestamp(value: unknown, path: string): string | ParseResult {
  const str = checkString(value, path, { required: true, maxLength: 40 });
  if (typeof str !== 'string') {
    return str;
  }
  const ms = Date.parse(str);
  if (Number.isNaN(ms)) {
    return fail(path, '유효한 ISO 시각이어야 합니다.');
  }
  return str;
}

function checkFiniteNumber(
  value: unknown,
  path: string,
  { integer, min, max }: { integer?: boolean; min?: number; max?: number } = {}
): number | ParseResult {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fail(path, '유효한 숫자여야 합니다.');
  }
  if (integer && !Number.isInteger(value)) {
    return fail(path, '정수여야 합니다.');
  }
  if (min !== undefined && value < min) {
    return fail(path, `${min} 이상이어야 합니다.`);
  }
  if (max !== undefined && value > max) {
    return fail(path, `${max} 이하여야 합니다.`);
  }
  return value;
}

function checkBoolean(value: unknown, path: string): boolean | ParseResult {
  if (typeof value !== 'boolean') {
    return fail(path, '불리언이어야 합니다.');
  }
  return value;
}

function checkDifficulty(value: unknown, path: string): 1 | 2 | 3 | 4 | 5 | ParseResult {
  const n = checkFiniteNumber(value, path, { integer: true, min: 1, max: 5 });
  if (typeof n !== 'number') {
    return n;
  }
  return n as 1 | 2 | 3 | 4 | 5;
}

function checkDayOfWeekList(value: unknown, path: string): ParseResult | number[] {
  if (!Array.isArray(value)) {
    return fail(path, '배열이어야 합니다.');
  }
  if (value.length > 7) {
    return fail(path, '요일은 7개를 넘을 수 없습니다.');
  }
  const days: number[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const day = checkFiniteNumber(value[i], `${path}[${i}]`, { integer: true, min: 0, max: 6 });
    if (typeof day !== 'number') {
      return day;
    }
    days.push(day);
  }
  return days;
}

function validateRoutine(
  value: unknown,
  index: number
): ParseResult | AppDataSnapshot['routines'][number] {
  const path = `routines[${index}]`;
  if (!isPlainObject(value) || hasPrototypePollutionKey(value)) {
    return fail(path, '객체가 필요합니다.');
  }

  const id = checkString(value.id, `${path}.id`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof id !== 'string') {
    return id;
  }

  const title = checkString(value.title, `${path}.title`, {
    required: true,
    maxLength: 100,
  });
  if (typeof title !== 'string') {
    return title;
  }

  let description: string | undefined;
  if (value.description !== undefined && value.description !== null) {
    const desc = checkString(value.description, `${path}.description`, {
      required: false,
      maxLength: 500,
    });
    if (typeof desc !== 'string') {
      return desc;
    }
    description = desc === '' ? undefined : desc;
  }

  if (value.iconName !== undefined && value.iconName !== null) {
    const icon = checkString(value.iconName, `${path}.iconName`, {
      required: false,
      maxLength: SNAPSHOT_IMPORT_POLICY.maxIconNameLength,
    });
    if (typeof icon !== 'string') {
      return icon;
    }
  }

  if (typeof value.category !== 'string' || !ROUTINE_CATEGORIES.has(value.category)) {
    return fail(`${path}.category`, '유효한 카테고리가 아닙니다.');
  }

  const difficultyLevel = checkDifficulty(value.difficultyLevel, `${path}.difficultyLevel`);
  if (typeof difficultyLevel !== 'number') {
    return difficultyLevel;
  }

  if (typeof value.targetType !== 'string' || !TARGET_TYPES.has(value.targetType)) {
    return fail(`${path}.targetType`, '유효한 목표 형태가 아닙니다.');
  }

  const targetValue = checkFiniteNumber(value.targetValue, `${path}.targetValue`, {
    integer: false,
    min: 0,
    max: 1_000_000,
  });
  if (typeof targetValue !== 'number') {
    return targetValue;
  }

  const targetUnit = checkString(value.targetUnit, `${path}.targetUnit`, {
    required: true,
    maxLength: 20,
  });
  if (typeof targetUnit !== 'string') {
    return targetUnit;
  }

  if (typeof value.frequencyType !== 'string' || !FREQUENCY_TYPES.has(value.frequencyType)) {
    return fail(`${path}.frequencyType`, '유효한 반복 유형이 아닙니다.');
  }

  const targetDaysOfWeek = checkDayOfWeekList(value.targetDaysOfWeek, `${path}.targetDaysOfWeek`);
  if (!Array.isArray(targetDaysOfWeek)) {
    return targetDaysOfWeek;
  }

  const startDate = checkDate(value.startDate, `${path}.startDate`);
  if (typeof startDate !== 'string') {
    return startDate;
  }

  let endDate: string | undefined;
  if (value.endDate !== undefined && value.endDate !== null) {
    const end = checkDate(value.endDate, `${path}.endDate`);
    if (typeof end !== 'string') {
      return end;
    }
    endDate = end;
  }

  if (typeof value.status !== 'string' || !ROUTINE_STATUSES.has(value.status)) {
    return fail(`${path}.status`, '유효한 상태가 아닙니다.');
  }

  let pausedDates: string[] | undefined;
  if (value.pausedDates !== undefined) {
    if (!Array.isArray(value.pausedDates)) {
      return fail(`${path}.pausedDates`, '배열이어야 합니다.');
    }
    if (value.pausedDates.length > SNAPSHOT_IMPORT_POLICY.maxPausedDatesPerRoutine) {
      return fail(`${path}.pausedDates`, '항목 수가 상한을 초과했습니다.');
    }
    pausedDates = [];
    for (let i = 0; i < value.pausedDates.length; i += 1) {
      const d = checkDate(value.pausedDates[i], `${path}.pausedDates[${i}]`);
      if (typeof d !== 'string') {
        return d;
      }
      pausedDates.push(d);
    }
  }

  let deletedFromDate: string | undefined;
  if (value.deletedFromDate !== undefined && value.deletedFromDate !== null) {
    const d = checkDate(value.deletedFromDate, `${path}.deletedFromDate`);
    if (typeof d !== 'string') {
      return d;
    }
    deletedFromDate = d;
  }

  const createdAt = checkIsoTimestamp(value.createdAt, `${path}.createdAt`);
  if (typeof createdAt !== 'string') {
    return createdAt;
  }

  const updatedAt = checkIsoTimestamp(value.updatedAt, `${path}.updatedAt`);
  if (typeof updatedAt !== 'string') {
    return updatedAt;
  }

  return {
    id,
    title,
    description,
    iconName: typeof value.iconName === 'string' ? value.iconName : undefined,
    category: value.category as AppDataSnapshot['routines'][number]['category'],
    difficultyLevel,
    targetType: value.targetType as AppDataSnapshot['routines'][number]['targetType'],
    targetValue,
    targetUnit,
    frequencyType: value.frequencyType as AppDataSnapshot['routines'][number]['frequencyType'],
    targetDaysOfWeek: targetDaysOfWeek as AppDataSnapshot['routines'][number]['targetDaysOfWeek'],
    startDate,
    endDate,
    status: value.status as AppDataSnapshot['routines'][number]['status'],
    pausedDates,
    deletedFromDate,
    createdAt,
    updatedAt,
  };
}

function validateRecord(
  value: unknown,
  index: number
): ParseResult | AppDataSnapshot['records'][number] {
  const path = `records[${index}]`;
  if (!isPlainObject(value) || hasPrototypePollutionKey(value)) {
    return fail(path, '객체가 필요합니다.');
  }

  const id = checkString(value.id, `${path}.id`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof id !== 'string') {
    return id;
  }

  const routineId = checkString(value.routineId, `${path}.routineId`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof routineId !== 'string') {
    return routineId;
  }

  const date = checkDate(value.date, `${path}.date`);
  if (typeof date !== 'string') {
    return date;
  }

  const completed = checkBoolean(value.completed, `${path}.completed`);
  if (typeof completed !== 'boolean') {
    return completed;
  }

  const actualValue = checkFiniteNumber(value.actualValue, `${path}.actualValue`, {
    min: 0,
    max: 1_000_000,
  });
  if (typeof actualValue !== 'number') {
    return actualValue;
  }

  const expGained = checkFiniteNumber(value.expGained, `${path}.expGained`, {
    min: 0,
    max: 1_000_000,
  });
  if (typeof expGained !== 'number') {
    return expGained;
  }

  const expDeducted = checkFiniteNumber(value.expDeducted, `${path}.expDeducted`, {
    min: 0,
    max: 1_000_000,
  });
  if (typeof expDeducted !== 'number') {
    return expDeducted;
  }

  const isHoliday = checkBoolean(value.isHoliday, `${path}.isHoliday`);
  if (typeof isHoliday !== 'boolean') {
    return isHoliday;
  }

  let difficultyLevel: 1 | 2 | 3 | 4 | 5 | undefined;
  if (value.difficultyLevel !== undefined && value.difficultyLevel !== null) {
    const lv = checkDifficulty(value.difficultyLevel, `${path}.difficultyLevel`);
    if (typeof lv !== 'number') {
      return lv;
    }
    difficultyLevel = lv;
  }

  let targetValue: number | undefined;
  if (value.targetValue !== undefined && value.targetValue !== null) {
    const tv = checkFiniteNumber(value.targetValue, `${path}.targetValue`, {
      min: 0,
      max: 1_000_000,
    });
    if (typeof tv !== 'number') {
      return tv;
    }
    targetValue = tv;
  }

  let note: string | undefined;
  if (value.note !== undefined && value.note !== null) {
    const n = checkString(value.note, `${path}.note`, {
      required: false,
      maxLength: SNAPSHOT_IMPORT_POLICY.maxNoteLength,
    });
    if (typeof n !== 'string') {
      return n;
    }
    note = n === '' ? undefined : n;
  }

  let completedAt: string | undefined;
  if (value.completedAt !== undefined && value.completedAt !== null) {
    const at = checkIsoTimestamp(value.completedAt, `${path}.completedAt`);
    if (typeof at !== 'string') {
      return at;
    }
    completedAt = at;
  }

  return {
    id,
    routineId,
    date,
    completed,
    actualValue,
    expGained,
    expDeducted,
    isHoliday,
    difficultyLevel,
    targetValue,
    note,
    completedAt,
  };
}

function validateExpHistory(
  value: unknown,
  index: number
): ParseResult | AppDataSnapshot['expHistory'][number] {
  const path = `expHistory[${index}]`;
  if (!isPlainObject(value) || hasPrototypePollutionKey(value)) {
    return fail(path, '객체가 필요합니다.');
  }

  const id = checkString(value.id, `${path}.id`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof id !== 'string') {
    return id;
  }

  const date = checkDate(value.date, `${path}.date`);
  if (typeof date !== 'string') {
    return date;
  }

  const routineId = checkString(value.routineId, `${path}.routineId`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof routineId !== 'string') {
    return routineId;
  }

  if (typeof value.type !== 'string' || !EXP_TYPES.has(value.type)) {
    return fail(`${path}.type`, '유효한 경험치 유형이 아닙니다.');
  }

  const amount = checkFiniteNumber(value.amount, `${path}.amount`, {
    min: -1_000_000,
    max: 1_000_000,
  });
  if (typeof amount !== 'number') {
    return amount;
  }

  const balanceAfter = checkFiniteNumber(value.balanceAfter, `${path}.balanceAfter`, {
    min: 0,
    max: 100_000_000,
  });
  if (typeof balanceAfter !== 'number') {
    return balanceAfter;
  }

  const reason = checkString(value.reason, `${path}.reason`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxReasonLength,
  });
  if (typeof reason !== 'string') {
    return reason;
  }

  const timestamp = checkIsoTimestamp(value.timestamp, `${path}.timestamp`);
  if (typeof timestamp !== 'string') {
    return timestamp;
  }

  return {
    id,
    date,
    routineId,
    type: value.type as AppDataSnapshot['expHistory'][number]['type'],
    amount,
    balanceAfter,
    reason,
    timestamp,
  };
}

function validateUserProfile(value: unknown): ParseResult | AppDataSnapshot['userProfile'] {
  if (value === null) {
    return null;
  }
  const path = 'userProfile';
  if (!isPlainObject(value) || hasPrototypePollutionKey(value)) {
    return fail(path, '객체 또는 null이어야 합니다.');
  }

  const id = checkString(value.id, `${path}.id`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof id !== 'string') {
    return id;
  }

  const totalExp = checkFiniteNumber(value.totalExp, `${path}.totalExp`, {
    min: 0,
    max: 100_000_000,
  });
  if (typeof totalExp !== 'number') {
    return totalExp;
  }

  const selectedTitleId = checkString(value.selectedTitleId, `${path}.selectedTitleId`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof selectedTitleId !== 'string') {
    return selectedTitleId;
  }

  if (!Array.isArray(value.unlockedTitleIds)) {
    return fail(`${path}.unlockedTitleIds`, '배열이어야 합니다.');
  }
  if (value.unlockedTitleIds.length > SNAPSHOT_IMPORT_POLICY.maxUnlockedTitleIds) {
    return fail(`${path}.unlockedTitleIds`, '항목 수가 상한을 초과했습니다.');
  }
  const unlockedTitleIds: string[] = [];
  for (let i = 0; i < value.unlockedTitleIds.length; i += 1) {
    const tid = checkString(value.unlockedTitleIds[i], `${path}.unlockedTitleIds[${i}]`, {
      required: true,
      maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
    });
    if (typeof tid !== 'string') {
      return tid;
    }
    unlockedTitleIds.push(tid);
  }

  const createdAt = checkIsoTimestamp(value.createdAt, `${path}.createdAt`);
  if (typeof createdAt !== 'string') {
    return createdAt;
  }

  const updatedAt = checkIsoTimestamp(value.updatedAt, `${path}.updatedAt`);
  if (typeof updatedAt !== 'string') {
    return updatedAt;
  }

  return {
    id,
    totalExp,
    selectedTitleId,
    unlockedTitleIds,
    createdAt,
    updatedAt,
  };
}

function validateHoliday(
  value: unknown,
  index: number
): ParseResult | AppDataSnapshot['customHolidays'][number] {
  const path = `customHolidays[${index}]`;
  if (!isPlainObject(value) || hasPrototypePollutionKey(value)) {
    return fail(path, '객체가 필요합니다.');
  }

  const date = checkDate(value.date, `${path}.date`);
  if (typeof date !== 'string') {
    return date;
  }

  const name = checkString(value.name, `${path}.name`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxHolidayNameLength,
  });
  if (typeof name !== 'string') {
    return name;
  }

  let isSubstituted: boolean | undefined;
  if (value.isSubstituted !== undefined) {
    const b = checkBoolean(value.isSubstituted, `${path}.isSubstituted`);
    if (typeof b !== 'boolean') {
      return b;
    }
    isSubstituted = b;
  }

  let isCustom: boolean | undefined;
  if (value.isCustom !== undefined) {
    const b = checkBoolean(value.isCustom, `${path}.isCustom`);
    if (typeof b !== 'boolean') {
      return b;
    }
    isCustom = b;
  }

  return { date, name, isSubstituted, isCustom };
}

function validateUserTemplate(
  value: unknown,
  index: number
): ParseResult | NonNullable<AppDataSnapshot['userRoutineTemplates']>[number] {
  const path = `userRoutineTemplates[${index}]`;
  if (!isPlainObject(value) || hasPrototypePollutionKey(value)) {
    return fail(path, '객체가 필요합니다.');
  }

  const templateId = checkString(value.templateId, `${path}.templateId`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof templateId !== 'string') {
    return templateId;
  }

  const title = checkString(value.title, `${path}.title`, { required: true, maxLength: 100 });
  if (typeof title !== 'string') {
    return title;
  }

  if (typeof value.category !== 'string' || !ROUTINE_CATEGORIES.has(value.category)) {
    return fail(`${path}.category`, '유효한 카테고리가 아닙니다.');
  }

  const difficultyLevel = checkDifficulty(value.difficultyLevel, `${path}.difficultyLevel`);
  if (typeof difficultyLevel !== 'number') {
    return difficultyLevel;
  }

  if (typeof value.targetType !== 'string' || !TARGET_TYPES.has(value.targetType)) {
    return fail(`${path}.targetType`, '유효한 목표 형태가 아닙니다.');
  }

  const targetValue = checkFiniteNumber(value.targetValue, `${path}.targetValue`, {
    min: 0,
    max: 1_000_000,
  });
  if (typeof targetValue !== 'number') {
    return targetValue;
  }

  const targetUnit = checkString(value.targetUnit, `${path}.targetUnit`, {
    required: true,
    maxLength: 20,
  });
  if (typeof targetUnit !== 'string') {
    return targetUnit;
  }

  if (typeof value.frequencyType !== 'string' || !FREQUENCY_TYPES.has(value.frequencyType)) {
    return fail(`${path}.frequencyType`, '유효한 반복 유형이 아닙니다.');
  }

  const targetDaysOfWeek = checkDayOfWeekList(value.targetDaysOfWeek, `${path}.targetDaysOfWeek`);
  if (!Array.isArray(targetDaysOfWeek)) {
    return targetDaysOfWeek;
  }

  const iconName = checkString(value.iconName, `${path}.iconName`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIconNameLength,
  });
  if (typeof iconName !== 'string') {
    return iconName;
  }

  const createdAt = checkIsoTimestamp(value.createdAt, `${path}.createdAt`);
  if (typeof createdAt !== 'string') {
    return createdAt;
  }

  const updatedAt = checkIsoTimestamp(value.updatedAt, `${path}.updatedAt`);
  if (typeof updatedAt !== 'string') {
    return updatedAt;
  }

  let description: string | undefined;
  if (value.description !== undefined && value.description !== null) {
    const desc = checkString(value.description, `${path}.description`, {
      required: false,
      maxLength: 500,
    });
    if (typeof desc !== 'string') {
      return desc;
    }
    description = desc === '' ? undefined : desc;
  }

  return {
    templateId,
    title,
    description,
    iconName,
    category: value.category as NonNullable<
      AppDataSnapshot['userRoutineTemplates']
    >[number]['category'],
    difficultyLevel,
    targetType: value.targetType as NonNullable<
      AppDataSnapshot['userRoutineTemplates']
    >[number]['targetType'],
    targetValue,
    targetUnit,
    frequencyType: value.frequencyType as NonNullable<
      AppDataSnapshot['userRoutineTemplates']
    >[number]['frequencyType'],
    targetDaysOfWeek: targetDaysOfWeek as NonNullable<
      AppDataSnapshot['userRoutineTemplates']
    >[number]['targetDaysOfWeek'],
    createdAt,
    updatedAt,
  };
}

function validateDayDifficulty(
  value: unknown,
  index: number
): ParseResult | NonNullable<AppDataSnapshot['routineDayDifficulties']>[number] {
  const path = `routineDayDifficulties[${index}]`;
  if (!isPlainObject(value) || hasPrototypePollutionKey(value)) {
    return fail(path, '객체가 필요합니다.');
  }

  const id = checkString(value.id, `${path}.id`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof id !== 'string') {
    return id;
  }

  const routineId = checkString(value.routineId, `${path}.routineId`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof routineId !== 'string') {
    return routineId;
  }

  const date = checkDate(value.date, `${path}.date`);
  if (typeof date !== 'string') {
    return date;
  }

  const difficultyLevel = checkDifficulty(value.difficultyLevel, `${path}.difficultyLevel`);
  if (typeof difficultyLevel !== 'number') {
    return difficultyLevel;
  }

  return { id, routineId, date, difficultyLevel };
}

function validateDayOrder(
  value: unknown,
  index: number
): ParseResult | NonNullable<AppDataSnapshot['routineDayOrders']>[number] {
  const path = `routineDayOrders[${index}]`;
  if (!isPlainObject(value) || hasPrototypePollutionKey(value)) {
    return fail(path, '객체가 필요합니다.');
  }

  const id = checkString(value.id, `${path}.id`, {
    required: true,
    maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
  });
  if (typeof id !== 'string') {
    return id;
  }

  const date = checkDate(value.date, `${path}.date`);
  if (typeof date !== 'string') {
    return date;
  }

  if (!Array.isArray(value.routineIds)) {
    return fail(`${path}.routineIds`, '배열이어야 합니다.');
  }
  if (value.routineIds.length > SNAPSHOT_IMPORT_POLICY.maxRoutineIdsPerDayOrder) {
    return fail(`${path}.routineIds`, '항목 수가 상한을 초과했습니다.');
  }

  const routineIds: string[] = [];
  for (let i = 0; i < value.routineIds.length; i += 1) {
    const rid = checkString(value.routineIds[i], `${path}.routineIds[${i}]`, {
      required: true,
      maxLength: SNAPSHOT_IMPORT_POLICY.maxIdLength,
    });
    if (typeof rid !== 'string') {
      return rid;
    }
    routineIds.push(rid);
  }

  return { id, date, routineIds };
}

function validateDailyReflection(
  value: unknown,
  index: number
): ParseResult | NonNullable<AppDataSnapshot['dailyReflections']>[number] {
  const path = `dailyReflections[${index}]`;
  if (!isPlainObject(value) || hasPrototypePollutionKey(value)) {
    return fail(path, '객체가 필요합니다.');
  }

  const date = checkDate(value.date, `${path}.date`);
  if (typeof date !== 'string') {
    return date;
  }

  const contentRaw = checkString(value.content, `${path}.content`, {
    required: true,
    maxLength: 2_000,
  });
  if (typeof contentRaw !== 'string') {
    return contentRaw;
  }

  const reflectionCheck = validateDailyReflectionContent(contentRaw);
  if (!reflectionCheck.ok) {
    return fail(path, reflectionCheck.message);
  }

  const createdAt = checkIsoTimestamp(value.createdAt, `${path}.createdAt`);
  if (typeof createdAt !== 'string') {
    return createdAt;
  }

  const updatedAt = checkIsoTimestamp(value.updatedAt, `${path}.updatedAt`);
  if (typeof updatedAt !== 'string') {
    return updatedAt;
  }

  return {
    date,
    content: contentRaw.replace(/\r\n/g, '\n').trim(),
    createdAt,
    updatedAt,
  };
}

function validateArrayField<T>(
  value: unknown,
  path: string,
  maxLength: number,
  validateItem: (item: unknown, index: number) => ParseResult | T
): ParseResult | T[] {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    return fail(path, '배열이어야 합니다.');
  }
  if (value.length > maxLength) {
    return fail(path, `항목 수는 ${maxLength}개를 넘을 수 없습니다.`);
  }
  const items: T[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const result = validateItem(value[i], i);
    if (
      typeof result === 'object' &&
      result !== null &&
      'ok' in result &&
      (result as ParseResult).ok === false
    ) {
      return result as ParseResult;
    }
    items.push(result as T);
  }
  return items;
}

export function parseAppDataSnapshot(value: unknown): ParseResult {
  if (!isPlainObject(value) || hasPrototypePollutionKey(value)) {
    return { ok: false, message: '가져올 JSON 데이터의 형식이 올바르지 않습니다.' };
  }

  const schemaVersion = value.schemaVersion;
  if (schemaVersion !== 1 && schemaVersion !== 2 && schemaVersion !== 3 && schemaVersion !== 4) {
    return fail('schemaVersion', '지원하지 않는 스키마 버전입니다.');
  }

  const routines = validateArrayField(
    value.routines,
    'routines',
    SNAPSHOT_IMPORT_POLICY.maxRoutines,
    validateRoutine
  );
  if (!Array.isArray(routines)) {
    return routines;
  }

  const records = validateArrayField(
    value.records,
    'records',
    SNAPSHOT_IMPORT_POLICY.maxRecords,
    validateRecord
  );
  if (!Array.isArray(records)) {
    return records;
  }

  const expHistory = validateArrayField(
    value.expHistory,
    'expHistory',
    SNAPSHOT_IMPORT_POLICY.maxExpHistory,
    validateExpHistory
  );
  if (!Array.isArray(expHistory)) {
    return expHistory;
  }

  const userProfileChecked = validateUserProfile(value.userProfile);
  if (
    userProfileChecked !== null &&
    typeof userProfileChecked === 'object' &&
    'ok' in userProfileChecked &&
    userProfileChecked.ok === false
  ) {
    return userProfileChecked;
  }
  const userProfile = userProfileChecked as AppDataSnapshot['userProfile'];

  const customHolidays = validateArrayField(
    value.customHolidays,
    'customHolidays',
    SNAPSHOT_IMPORT_POLICY.maxCustomHolidays,
    validateHoliday
  );
  if (!Array.isArray(customHolidays)) {
    return customHolidays;
  }

  const userRoutineTemplates = validateArrayField(
    value.userRoutineTemplates,
    'userRoutineTemplates',
    SNAPSHOT_IMPORT_POLICY.maxUserRoutineTemplates,
    validateUserTemplate
  );
  if (!Array.isArray(userRoutineTemplates)) {
    return userRoutineTemplates;
  }

  const routineDayDifficulties = validateArrayField(
    value.routineDayDifficulties,
    'routineDayDifficulties',
    SNAPSHOT_IMPORT_POLICY.maxRoutineDayDifficulties,
    validateDayDifficulty
  );
  if (!Array.isArray(routineDayDifficulties)) {
    return routineDayDifficulties;
  }

  const routineDayOrders = validateArrayField(
    value.routineDayOrders,
    'routineDayOrders',
    SNAPSHOT_IMPORT_POLICY.maxRoutineDayOrders,
    validateDayOrder
  );
  if (!Array.isArray(routineDayOrders)) {
    return routineDayOrders;
  }

  const dailyReflections = validateArrayField(
    value.dailyReflections,
    'dailyReflections',
    SNAPSHOT_IMPORT_POLICY.maxDailyReflections,
    validateDailyReflection
  );
  if (!Array.isArray(dailyReflections)) {
    return dailyReflections;
  }

  const snapshot: AppDataSnapshot = {
    schemaVersion,
    routines,
    records,
    expHistory,
    userProfile,
    customHolidays,
    userRoutineTemplates: userRoutineTemplates.length > 0 ? userRoutineTemplates : undefined,
    routineDayDifficulties: routineDayDifficulties.length > 0 ? routineDayDifficulties : undefined,
    routineDayOrders: routineDayOrders.length > 0 ? routineDayOrders : undefined,
    dailyReflections: dailyReflections.length > 0 ? dailyReflections : undefined,
  };

  return { ok: true, snapshot };
}

export function isAppDataSnapshot(value: unknown): value is AppDataSnapshot {
  return parseAppDataSnapshot(value).ok;
}
