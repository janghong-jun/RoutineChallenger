import {
  DifficultyLevel,
  ExpHistory,
  Routine,
  RoutineRecord,
  UserProfile,
} from '@routine-challenger/types';
import { ExpCalculator } from './expCalculator';
import { addCalendarDays, isRoutineScheduledForDate } from './routineScheduler';

const EARN_TYPES = new Set<ExpHistory['type']>(['EARN_NORMAL', 'EARN_HOLIDAY']);
const DEDUCT_TYPES = new Set<ExpHistory['type']>(['DEDUCT_NORMAL', 'DEDUCT_HOLIDAY']);

export interface CompletionSettlementInput {
  calculator: ExpCalculator;
  history: ExpHistory[];
  routineId: string;
  routineTitle: string;
  date: string;
  targetValue: number;
  difficultyLevel: DifficultyLevel;
  isHoliday: boolean;
  currentBalance: number;
  completedAt?: string;
  /** YYYY-MM-DD. 주면 `date`가 오늘보다 미래일 때 완료 정산을 하지 않는다. */
  today?: string;
}

export type CompletionSettlement =
  | { status: 'duplicate' }
  | { status: 'not_allowed'; reason: 'future_date' }
  | {
      status: 'awarded';
      record: RoutineRecord;
      /** 미실천 차감이 열려 있으면 지급 전에 되돌린 이력 */
      reversals: ExpHistory[];
      history: ExpHistory;
      nextBalance: number;
    };

export interface CancellationSettlementInput {
  calculator: ExpCalculator;
  history: ExpHistory[];
  routineId: string;
  routineTitle: string;
  date: string;
  currentBalance: number;
  expGained: number;
  /** 이미 마감된 날짜를 취소하면 성공 지급을 되돌린 뒤 미실천 차감을 다시 적용한다. */
  reclose?: { isHoliday: boolean; targetValue: number; difficultyLevel: DifficultyLevel };
}

export interface FailureSettlement {
  record: RoutineRecord;
  history: ExpHistory;
  nextBalance: number;
}

export type CancellationSettlement =
  | { status: 'noop' }
  | {
      status: 'reversed';
      history: ExpHistory;
      failure: FailureSettlement | null;
      nextBalance: number;
    };

export type FailureSettlementResult =
  { status: 'alreadySettled' } | ({ status: 'deducted' } & FailureSettlement);

/**
 * 같은 루틴·날짜에서 마지막 역정산 이후의 이력.
 * 이미 롤백된 지급은 다음 완료를 막지 않는다.
 */
export function historySinceLastReversal(
  history: ExpHistory[],
  routineId: string,
  date: string
): ExpHistory[] {
  const matched = history.filter(item => item.routineId === routineId && item.date === date);
  let lastReversalIndex = -1;

  matched.forEach((item, index) => {
    if (item.type === 'ADJUSTMENT') {
      lastReversalIndex = index;
    }
  });

  return matched.slice(lastReversalIndex + 1);
}

export function planCompletionSettlement(input: CompletionSettlementInput): CompletionSettlement {
  if (input.today && input.date > input.today) {
    return { status: 'not_allowed', reason: 'future_date' };
  }

  const activeHistory = historySinceLastReversal(input.history, input.routineId, input.date);
  const openEarn = [...activeHistory].reverse().find(item => EARN_TYPES.has(item.type));
  if (openEarn) {
    return { status: 'duplicate' };
  }

  const openDeduction = [...activeHistory].reverse().find(item => DEDUCT_TYPES.has(item.type));
  let balance = input.currentBalance;
  const reversals: ExpHistory[] = [];

  if (openDeduction) {
    const reversed = input.calculator.calculateReversal(openDeduction, balance);
    reversals.push(reversed.reversalRecord);
    balance = reversed.nextBalance;
  }

  const { amount, type } = input.calculator.getSuccessExp(input.isHoliday);
  const { nextBalance, actualDelta } = input.calculator.applyExpDelta(balance, amount);
  const history = input.calculator.createHistoryRecord({
    routineId: input.routineId,
    date: input.date,
    type,
    amount: actualDelta,
    balanceAfter: nextBalance,
    reason: `${input.routineTitle} 실천 완료`,
  });

  return {
    status: 'awarded',
    reversals,
    nextBalance,
    history,
    record: {
      id: `${input.routineId}_${input.date}`,
      routineId: input.routineId,
      date: input.date,
      completed: true,
      actualValue: input.targetValue,
      expGained: actualDelta,
      expDeducted: 0,
      isHoliday: input.isHoliday,
      difficultyLevel: input.difficultyLevel,
      targetValue: input.targetValue,
      completedAt: input.completedAt ?? history.timestamp,
    },
  };
}

export function planFailureSettlement(input: {
  calculator: ExpCalculator;
  history: ExpHistory[];
  routineId: string;
  routineTitle: string;
  date: string;
  targetValue: number;
  difficultyLevel: DifficultyLevel;
  isHoliday: boolean;
  currentBalance: number;
}): FailureSettlementResult {
  const activeHistory = historySinceLastReversal(input.history, input.routineId, input.date);
  if (activeHistory.length > 0) {
    return { status: 'alreadySettled' };
  }

  const { amount, type } = input.calculator.getFailureDeduction(input.isHoliday);
  const { nextBalance, actualDelta } = input.calculator.applyExpDelta(input.currentBalance, amount);
  const history = input.calculator.createHistoryRecord({
    routineId: input.routineId,
    date: input.date,
    type,
    amount: actualDelta,
    balanceAfter: nextBalance,
    reason: `${input.routineTitle} 미실천`,
  });

  return {
    status: 'deducted',
    nextBalance,
    history,
    record: {
      id: `${input.routineId}_${input.date}`,
      routineId: input.routineId,
      date: input.date,
      completed: false,
      actualValue: 0,
      expGained: 0,
      expDeducted: Math.abs(actualDelta),
      isHoliday: input.isHoliday,
      difficultyLevel: input.difficultyLevel,
      targetValue: input.targetValue,
    },
  };
}

export interface DayCloseInput {
  calculator: ExpCalculator;
  routines: Routine[];
  records: RoutineRecord[];
  history: ExpHistory[];
  /** 이 날짜는 마감하지 않는다. 그보다 이전의 예정일만 미실천으로 정산한다. */
  today: string;
  isHoliday: (date: string) => boolean;
  currentBalance: number;
}

/**
 * 앱을 다시 열었을 때 지나간 예정일을 한 번씩만 미실천 정산한다.
 * 이미 완료했거나, 지급·차감 이력이 남아 있으면 다시 차감하지 않는다.
 */
export function planDayCloseSettlements(input: DayCloseInput): {
  settlements: FailureSettlement[];
  nextBalance: number;
} {
  const history = [...input.history];
  let balance = input.currentBalance;
  const settlements: FailureSettlement[] = [];
  const yesterday = addCalendarDays(input.today, -1);
  const slots: { routine: Routine; date: string }[] = [];

  for (const routine of input.routines) {
    if (routine.startDate > yesterday) continue;

    const end = routine.endDate && routine.endDate < yesterday ? routine.endDate : yesterday;
    if (routine.startDate > end) continue;

    let date = routine.startDate;
    while (date <= end) {
      if (isRoutineScheduledForDate(routine, date)) {
        slots.push({ routine, date });
      }
      const next = addCalendarDays(date, 1);
      if (next <= date) break;
      date = next;
    }
  }

  slots.sort(
    (left, right) =>
      left.date.localeCompare(right.date) || left.routine.id.localeCompare(right.routine.id)
  );

  const completedIds = new Set(
    input.records.filter(record => record.completed).map(record => record.id)
  );

  for (const slot of slots) {
    if (completedIds.has(`${slot.routine.id}_${slot.date}`)) continue;

    const planned = planFailureSettlement({
      calculator: input.calculator,
      history,
      routineId: slot.routine.id,
      routineTitle: slot.routine.title,
      date: slot.date,
      targetValue: slot.routine.targetValue,
      difficultyLevel: slot.routine.difficultyLevel,
      isHoliday: input.isHoliday(slot.date),
      currentBalance: balance,
    });
    if (planned.status !== 'deducted') continue;

    history.push(planned.history);
    balance = planned.nextBalance;
    settlements.push({
      record: planned.record,
      history: planned.history,
      nextBalance: planned.nextBalance,
    });
  }

  return { settlements, nextBalance: balance };
}

export function planCancellationSettlement(
  input: CancellationSettlementInput
): CancellationSettlement {
  const activeHistory = historySinceLastReversal(input.history, input.routineId, input.date);
  const openEarn = [...activeHistory].reverse().find(item => EARN_TYPES.has(item.type));

  if (!openEarn && input.expGained <= 0) {
    return { status: 'noop' };
  }

  const previousTx =
    openEarn ??
    input.calculator.createHistoryRecord({
      routineId: input.routineId,
      date: input.date,
      type: 'EARN_NORMAL',
      amount: input.expGained,
      balanceAfter: input.currentBalance,
      reason: `${input.routineTitle} 실천 완료`,
    });

  const { nextBalance, reversalRecord } = input.calculator.calculateReversal(
    previousTx,
    input.currentBalance
  );

  if (!input.reclose) {
    return {
      status: 'reversed',
      history: reversalRecord,
      failure: null,
      nextBalance,
    };
  }

  const failure = planFailureSettlement({
    calculator: input.calculator,
    history: [...input.history, reversalRecord],
    routineId: input.routineId,
    routineTitle: input.routineTitle,
    date: input.date,
    targetValue: input.reclose.targetValue,
    difficultyLevel: input.reclose.difficultyLevel,
    isHoliday: input.reclose.isHoliday,
    currentBalance: nextBalance,
  });

  if (failure.status !== 'deducted') {
    return {
      status: 'reversed',
      history: reversalRecord,
      failure: null,
      nextBalance,
    };
  }

  return {
    status: 'reversed',
    history: reversalRecord,
    failure: {
      record: failure.record,
      history: failure.history,
      nextBalance: failure.nextBalance,
    },
    nextBalance: failure.nextBalance,
  };
}

/** 경험치 잔액만 바꾸고 대표 타이틀·획득 타이틀·생성 시각은 유지한다. */
export function profileWithExp(
  profile: UserProfile,
  nextBalance: number,
  unlockedTitleIds: string[],
  updatedAt: string
): UserProfile {
  return {
    ...profile,
    totalExp: nextBalance,
    unlockedTitleIds,
    updatedAt,
  };
}

/** 이력 금액을 순서대로 적용한 잔액. 각 이력의 balanceAfter와 맞는지 검증할 때 쓴다. */
export function replayExpBalance(
  calculator: ExpCalculator,
  history: ExpHistory[],
  startingBalance = 0
): number {
  return history.reduce(
    (balance, item) => calculator.applyExpDelta(balance, item.amount).nextBalance,
    startingBalance
  );
}
