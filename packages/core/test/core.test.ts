import { describe, it, expect } from 'vitest';
import {
  ExpCalculator,
  HolidayService,
  isRoutineScheduledForDate,
  filterRoutinesForDate,
  TitleEvaluator,
  resolveRoutinePracticeSnapshot,
  resolveDayDifficultySeed,
  resolveRoutineOrder,
  calculateStreaks,
  planCompletionSettlement,
  planCancellationSettlement,
  planDayCloseSettlements,
  profileWithExp,
  replayExpBalance,
  addCalendarDays,
  listPendingRoutinesForDate,
  buildPendingRoutinesMessage,
  buildDailyActivitySeries,
  getStatsPeriodRange,
  summarizeActivitySeries,
  summarizeActivityByMonth,
  summarizeActivityByMonthForYear,
  reopenActiveRoutinesPastEndDate,
  normalizeLegacyRoutineStatuses,
  backfillUserRoutineTemplates,
  migrateAppDataSnapshot,
  getDailyReflectionAccess,
  validateDailyReflectionContent,
  buildDailyReflection,
  assertCanSaveDailyReflection,
  sortDailyReflectionsByDateDesc,
  parseAppDataSnapshot,
  isAppDataSnapshot,
  validateRoutineTitle,
  getDayTypeDisplay,
  shouldShowDayTypeBadge,
} from '../src';
import { AppDataSnapshot } from '@routine-challenger/types';
import { ExpHistory, Routine, UserProfile } from '@routine-challenger/types';

describe('ExpCalculator', () => {
  const calculator = new ExpCalculator({
    normalSuccessExp: 10,
    holidaySuccessExp: 20,
    normalFailDeduction: 5,
    holidayFailDeduction: 2,
  });

  it('평일 성공 시 +10 EXP를 지급하고 EARN_NORMAL 타입을 반환한다', () => {
    const result = calculator.getSuccessExp(false);
    expect(result.amount).toBe(10);
    expect(result.type).toBe('EARN_NORMAL');
  });

  it('휴식일(공휴일) 성공 시 +20 EXP를 지급하고 EARN_HOLIDAY 타입을 반환한다', () => {
    const result = calculator.getSuccessExp(true);
    expect(result.amount).toBe(20);
    expect(result.type).toBe('EARN_HOLIDAY');
  });

  it('평일 실패 시 -5 EXP를 차감하고 DEDUCT_NORMAL 타입을 반환한다', () => {
    const result = calculator.getFailureDeduction(false);
    expect(result.amount).toBe(-5);
    expect(result.type).toBe('DEDUCT_NORMAL');
  });

  it('휴식일(공휴일) 실패 시 -2 EXP로 완화 차감하고 DEDUCT_HOLIDAY 타입을 반환한다', () => {
    const result = calculator.getFailureDeduction(true);
    expect(result.amount).toBe(-2);
    expect(result.type).toBe('DEDUCT_HOLIDAY');
  });

  it('경험치 최솟값은 0이며, 음수로 내려가지 않는다 (0 하한선 보장)', () => {
    const { nextBalance, actualDelta } = calculator.applyExpDelta(3, -5);
    expect(nextBalance).toBe(0);
    expect(actualDelta).toBe(-3);
  });

  it('동일 날짜 및 동일 루틴에 대한 중복 트랜잭션을 올바르게 감지한다', () => {
    const history = [
      calculator.createHistoryRecord({
        routineId: 'r1',
        date: '2026-11-27',
        type: 'EARN_NORMAL',
        amount: 10,
        balanceAfter: 10,
        reason: '루틴 완료',
      }),
    ];

    expect(calculator.hasDuplicateTransaction(history, 'r1', '2026-11-27')).toBe(true);
    expect(calculator.hasDuplicateTransaction(history, 'r2', '2026-11-27')).toBe(false);
    expect(calculator.hasDuplicateTransaction(history, 'r1', '2026-11-28')).toBe(false);
  });

  it('기록 취소 시 역정산(롤백)을 정확히 계산한다', () => {
    const prevTx = calculator.createHistoryRecord({
      routineId: 'r1',
      date: '2026-11-27',
      type: 'EARN_NORMAL',
      amount: 10,
      balanceAfter: 10,
      reason: '루틴 완료',
    });

    const { nextBalance, reversalRecord } = calculator.calculateReversal(prevTx, 10);
    expect(nextBalance).toBe(0);
    expect(reversalRecord.amount).toBe(-10);
    expect(reversalRecord.type).toBe('ADJUSTMENT');
  });
});

describe('경험치 정산', () => {
  const calculator = new ExpCalculator({
    normalSuccessExp: 10,
    holidaySuccessExp: 20,
    normalFailDeduction: 5,
    holidayFailDeduction: 2,
  });

  const completionInput = {
    calculator,
    routineId: 'routine-1',
    routineTitle: '아침 스트레칭',
    date: '2026-11-29',
    targetValue: 10,
    difficultyLevel: 1 as const,
    isHoliday: false,
  };

  it('같은 날짜와 루틴에 열린 지급이 있으면 경험치를 다시 주지 않는다', () => {
    const first = planCompletionSettlement({
      ...completionInput,
      history: [],
      currentBalance: 0,
    });
    expect(first.status).toBe('awarded');
    if (first.status !== 'awarded') return;

    const reward = calculator.getSuccessExp(false).amount;
    expect(first.record.expGained).toBe(reward);
    expect(first.record.difficultyLevel).toBe(1);
    expect(first.record.targetValue).toBe(10);
    expect(first.nextBalance).toBe(reward);

    const second = planCompletionSettlement({
      ...completionInput,
      history: [first.history],
      currentBalance: first.nextBalance,
    });
    expect(second.status).toBe('duplicate');
  });

  it('오늘보다 미래 날짜는 완료 정산을 허용하지 않는다', () => {
    const future = planCompletionSettlement({
      ...completionInput,
      history: [],
      currentBalance: 0,
      date: '2026-12-01',
      today: '2026-11-29',
    });
    expect(future.status).toBe('not_allowed');
    if (future.status === 'not_allowed') {
      expect(future.reason).toBe('future_date');
    }
  });

  it('취소 시 잔액 0 하한선과 실제 차감액을 역정산에 반영한다', () => {
    const earned = planCompletionSettlement({
      ...completionInput,
      history: [],
      currentBalance: 0,
    });
    expect(earned.status).toBe('awarded');
    if (earned.status !== 'awarded') return;

    const reversed = planCancellationSettlement({
      calculator,
      history: [earned.history],
      routineId: completionInput.routineId,
      routineTitle: completionInput.routineTitle,
      date: completionInput.date,
      currentBalance: 3,
      expGained: earned.record.expGained,
    });

    expect(reversed.status).toBe('reversed');
    if (reversed.status !== 'reversed') return;
    expect(reversed.nextBalance).toBe(0);
    expect(reversed.history.amount).toBe(-3);
    expect(reversed.history.type).toBe('ADJUSTMENT');
    expect(reversed.history.balanceAfter).toBe(reversed.nextBalance);
  });

  it('완료와 취소 뒤 잔액은 경험치 이력을 다시 적용한 값과 같다', () => {
    const history: ExpHistory[] = [];
    let balance = 0;

    const awarded = planCompletionSettlement({
      ...completionInput,
      history,
      currentBalance: balance,
    });
    expect(awarded.status).toBe('awarded');
    if (awarded.status !== 'awarded') return;
    history.push(awarded.history);
    balance = awarded.nextBalance;

    const reversed = planCancellationSettlement({
      calculator,
      history,
      routineId: completionInput.routineId,
      routineTitle: completionInput.routineTitle,
      date: completionInput.date,
      currentBalance: balance,
      expGained: awarded.record.expGained,
    });
    expect(reversed.status).toBe('reversed');
    if (reversed.status !== 'reversed') return;
    history.push(reversed.history);
    balance = reversed.nextBalance;

    const awardedAgain = planCompletionSettlement({
      ...completionInput,
      history,
      currentBalance: balance,
    });
    expect(awardedAgain.status).toBe('awarded');
    if (awardedAgain.status !== 'awarded') return;
    history.push(awardedAgain.history);

    expect(replayExpBalance(calculator, history)).toBe(awardedAgain.nextBalance);
    expect(history[history.length - 1]?.balanceAfter).toBe(awardedAgain.nextBalance);
    expect(awardedAgain.nextBalance).toBe(calculator.getSuccessExp(false).amount);
  });

  it('경험치 갱신 시 대표 타이틀과 생성 시각을 유지한다', () => {
    const profile: UserProfile = {
      id: 'current_user_profile',
      totalExp: 10,
      selectedTitleId: 'steady',
      unlockedTitleIds: ['first_step', 'steady'],
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-02T00:00:00.000Z',
    };

    const updated = profileWithExp(
      profile,
      0,
      profile.unlockedTitleIds,
      '2026-11-29T00:00:00.000Z'
    );

    expect(updated.totalExp).toBe(0);
    expect(updated.selectedTitleId).toBe('steady');
    expect(updated.unlockedTitleIds).toEqual(['first_step', 'steady']);
    expect(updated.createdAt).toBe('2026-11-01T00:00:00.000Z');
    expect(updated.updatedAt).toBe('2026-11-29T00:00:00.000Z');
  });

  it('미실천 차감이 있는 날짜를 완료하면 차감을 되돌리고 성공 경험치를 지급한다', () => {
    const missed = planDayCloseSettlements({
      calculator,
      routines: [
        {
          ...sampleRoutine,
          startDate: '2026-11-27',
        },
      ],
      records: [],
      history: [],
      today: '2026-11-28',
      isHoliday: () => false,
      currentBalance: 10,
    });
    expect(missed.settlements).toHaveLength(1);
    expect(missed.nextBalance).toBe(5);

    const completed = planCompletionSettlement({
      ...completionInput,
      date: '2026-11-27',
      history: missed.settlements.map(item => item.history),
      currentBalance: missed.nextBalance,
    });
    expect(completed.status).toBe('awarded');
    if (completed.status !== 'awarded') return;
    expect(completed.reversals).toHaveLength(1);
    expect(completed.reversals[0]?.amount).toBe(5);
    expect(completed.history.amount).toBe(10);
    expect(completed.nextBalance).toBe(20);
    expect(completed.record.completed).toBe(true);
  });

  it('마감된 날짜의 완료를 취소하면 지급을 되돌린 뒤 미실천 차감을 적용한다', () => {
    const earned = planCompletionSettlement({
      ...completionInput,
      history: [],
      currentBalance: 30,
    });
    expect(earned.status).toBe('awarded');
    if (earned.status !== 'awarded') return;

    const reversed = planCancellationSettlement({
      calculator,
      history: [earned.history],
      routineId: completionInput.routineId,
      routineTitle: completionInput.routineTitle,
      date: completionInput.date,
      currentBalance: earned.nextBalance,
      expGained: earned.record.expGained,
      reclose: { isHoliday: false, targetValue: 10, difficultyLevel: 1 },
    });

    expect(reversed.status).toBe('reversed');
    if (reversed.status !== 'reversed') return;
    expect(reversed.history.amount).toBe(-10);
    expect(reversed.failure?.history.amount).toBe(-5);
    expect(reversed.failure?.record.completed).toBe(false);
    expect(reversed.nextBalance).toBe(25);
  });
});

const sampleRoutine: Routine = {
  id: 'routine-1',
  title: '스트레칭',
  category: 'EXERCISE',
  difficultyLevel: 1,
  targetType: 'TIME',
  targetValue: 15,
  targetUnit: '분',
  frequencyType: 'DAILY',
  targetDaysOfWeek: [0, 1, 2, 3, 4, 5, 6],
  startDate: '2026-11-01',
  status: 'ACTIVE',
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-01T00:00:00Z',
};

describe('일일 마감', () => {
  const calculator = new ExpCalculator({
    normalSuccessExp: 10,
    holidaySuccessExp: 20,
    normalFailDeduction: 5,
    holidayFailDeduction: 2,
  });

  describe('날짜별 루틴 순서', () => {
    const secondRoutine: Routine = { ...sampleRoutine, id: 'routine-2', title: '독서' };
    const thirdRoutine: Routine = { ...sampleRoutine, id: 'routine-3', title: '산책' };
    const routines = [sampleRoutine, secondRoutine, thirdRoutine];

    it('선택 날짜까지 저장된 최신 순서를 적용하고 미래 설정은 앞 날짜에 적용하지 않는다', () => {
      const orders = [
        { id: '2026-11-29', date: '2026-11-29', routineIds: ['routine-2', 'routine-1'] },
        { id: '2026-12-02', date: '2026-12-02', routineIds: ['routine-3', 'routine-1'] },
      ];

      expect(resolveRoutineOrder(routines, '2026-11-30', orders).map(item => item.id)).toEqual([
        'routine-2',
        'routine-1',
        'routine-3',
      ]);
      expect(resolveRoutineOrder(routines, '2026-12-03', orders).map(item => item.id)).toEqual([
        'routine-3',
        'routine-1',
        'routine-2',
      ]);
    });

    it('기존 순서를 보존하고 현재 목록에 새로 추가된 루틴은 끝에 둔다', () => {
      const orders = [
        { id: '2026-11-29', date: '2026-11-29', routineIds: ['routine-2', 'removed-routine'] },
      ];

      expect(resolveRoutineOrder(routines, '2026-11-30', orders).map(item => item.id)).toEqual([
        'routine-2',
        'routine-1',
        'routine-3',
      ]);
      expect(resolveRoutineOrder(routines, '2026-11-28', orders).map(item => item.id)).toEqual([
        'routine-1',
        'routine-2',
        'routine-3',
      ]);
    });
  });

  it('달력 날짜는 월말을 넘겨도 하루씩 이동한다', () => {
    expect(addCalendarDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addCalendarDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('오늘보다 이전의 미실천 예정일만 차감하고 오늘과 완료일은 유지한다', () => {
    const completedRecord = {
      id: 'routine-1_2026-11-27',
      routineId: 'routine-1',
      date: '2026-11-27',
      completed: true,
      actualValue: 15,
      expGained: 10,
      expDeducted: 0,
      isHoliday: false,
    };

    const closed = planDayCloseSettlements({
      calculator,
      routines: [{ ...sampleRoutine, startDate: '2026-11-27' }],
      records: [completedRecord],
      history: [],
      today: '2026-11-29',
      isHoliday: date => date === '2026-11-28',
      currentBalance: 20,
    });

    expect(closed.settlements.map(item => item.record.date)).toEqual(['2026-11-28']);
    expect(closed.settlements[0]?.history.type).toBe('DEDUCT_HOLIDAY');
    expect(closed.settlements[0]?.history.amount).toBe(-2);
    expect(closed.nextBalance).toBe(18);

    const again = planDayCloseSettlements({
      calculator,
      routines: [{ ...sampleRoutine, startDate: '2026-11-27' }],
      records: [completedRecord, closed.settlements[0]!.record],
      history: closed.settlements.map(item => item.history),
      today: '2026-11-29',
      isHoliday: date => date === '2026-11-28',
      currentBalance: closed.nextBalance,
    });
    expect(again.settlements).toHaveLength(0);
    expect(again.nextBalance).toBe(18);
  });

  it('잔액보다 큰 차감은 0에서 멈추고 실제 차감액만 기록한다', () => {
    const closed = planDayCloseSettlements({
      calculator,
      routines: [
        {
          ...sampleRoutine,
          startDate: '2026-11-27',
          frequencyType: 'WEEKLY_DAYS',
          targetDaysOfWeek: [5],
        },
      ],
      records: [],
      history: [],
      today: '2026-11-28',
      isHoliday: () => false,
      currentBalance: 3,
    });

    expect(closed.settlements).toHaveLength(1);
    expect(closed.settlements[0]?.history.amount).toBe(-3);
    expect(closed.settlements[0]?.record.expDeducted).toBe(3);
    expect(closed.nextBalance).toBe(0);
  });

  it('날짜별 일시중지한 루틴과 오늘 날짜는 마감 차감 대상이 아니다', () => {
    const closed = planDayCloseSettlements({
      calculator,
      routines: [
        {
          ...sampleRoutine,
          id: 'paused',
          startDate: '2026-11-27',
          pausedDates: ['2026-11-28'],
        },
        { ...sampleRoutine, id: 'today-only', startDate: '2026-11-29' },
      ],
      records: [],
      history: [],
      today: '2026-11-29',
      isHoliday: () => false,
      currentBalance: 10,
    });

    expect(closed.settlements.map(item => item.record.date)).toEqual(['2026-11-27']);
    expect(closed.nextBalance).toBe(5);
  });
});

describe('HolidayService', () => {
  const holidayService = new HolidayService();

  it('대한민국 공휴일(신정 2026-01-01)을 공휴일로 정확히 판별한다', () => {
    expect(holidayService.isHoliday('2026-01-01')).toBe(true);
    const holiday = holidayService.getHoliday('2026-01-01');
    expect(holiday?.name).toBe('신정');
  });

  it('2027년과 2028년 노동절·제헌절을 공휴일로 판별한다', () => {
    const holidays = [
      ['2027-05-01', '노동절'],
      ['2027-07-17', '제헌절'],
      ['2028-05-01', '노동절'],
      ['2028-07-17', '제헌절'],
    ] as const;

    holidays.forEach(([date, name]) => {
      expect(holidayService.isHoliday(date)).toBe(true);
      expect(holidayService.getHoliday(date)?.name).toBe(name);
    });
  });

  it('대체공휴일(삼일절 대체 2026-03-02)을 공휴일로 판별한다', () => {
    expect(holidayService.isHoliday('2026-03-02')).toBe(true);
    expect(holidayService.getHoliday('2026-03-02')?.isSubstituted).toBe(true);
  });

  it('공휴일이 아닌 일반 평일은 false를 반환한다', () => {
    expect(holidayService.isHoliday('2026-01-02')).toBe(false);
  });

  it('토요일과 일요일은 휴식일로 판정하고 휴식일 EXP 정책을 적용한다', () => {
    const calculator = new ExpCalculator();
    const normalReward = calculator.getSuccessExp(false).amount;

    expect(holidayService.isHoliday('2026-11-21')).toBe(true);
    expect(holidayService.getHoliday('2026-11-21')?.name).toBe('토요일');
    expect(holidayService.isHoliday('2026-11-22')).toBe(true);
    expect(holidayService.getHoliday('2026-11-22')?.name).toBe('일요일');
    expect(calculator.getSuccessExp(holidayService.isHoliday('2026-11-21')).amount).toBe(
      normalReward * 2
    );
    expect(calculator.getSuccessExp(holidayService.isHoliday('2026-11-22')).amount).toBe(
      normalReward * 2
    );
    expect(calculator.getFailureDeduction(holidayService.isHoliday('2026-11-22')).amount).toBe(-2);
  });

  it('임시공휴일을 수동 추가하면 즉시 공휴일로 반영된다', () => {
    expect(holidayService.isHoliday('2026-10-02')).toBe(false);
    holidayService.addCustomHoliday({
      date: '2026-10-02',
      name: '임시공휴일',
      isCustom: true,
    });
    expect(holidayService.isHoliday('2026-10-02')).toBe(true);
    expect(holidayService.getHoliday('2026-10-02')?.name).toBe('임시공휴일');
  });
});

describe('RoutineScheduler', () => {
  it('매일 반복 루틴은 시작일 이후 모든 날짜에 스케줄된다', () => {
    expect(isRoutineScheduledForDate(sampleRoutine, '2026-11-27')).toBe(true);
  });

  it('시작일 이전 날짜에는 스케줄되지 않는다', () => {
    expect(isRoutineScheduledForDate(sampleRoutine, '2026-10-31')).toBe(false);
  });

  it('종료일이 지정된 경우 종료일 이후에는 스케줄되지 않는다', () => {
    const routineWithEnd: Routine = {
      ...sampleRoutine,
      endDate: '2026-11-20',
    };
    expect(isRoutineScheduledForDate(routineWithEnd, '2026-11-21')).toBe(false);
    expect(isRoutineScheduledForDate(routineWithEnd, '2026-11-15')).toBe(true);
  });

  it('평일·주말 반복 루틴은 해당 요일에만 스케줄된다', () => {
    const weekdaysRoutine: Routine = {
      ...sampleRoutine,
      frequencyType: 'WEEKDAYS',
      targetDaysOfWeek: [1, 2, 3, 4, 5],
    };
    const weekendsRoutine: Routine = {
      ...sampleRoutine,
      id: 'weekends',
      frequencyType: 'WEEKENDS',
      targetDaysOfWeek: [0, 6],
    };
    expect(isRoutineScheduledForDate(weekdaysRoutine, '2026-11-27')).toBe(true);
    expect(isRoutineScheduledForDate(weekdaysRoutine, '2026-11-28')).toBe(false);
    expect(isRoutineScheduledForDate(weekendsRoutine, '2026-11-28')).toBe(true);
    expect(isRoutineScheduledForDate(weekendsRoutine, '2026-11-27')).toBe(false);
  });

  it('특정 요일 반복 루틴(월/수/금)은 해당 요일에만 스케줄된다', () => {
    // 2026-11-27은 금요일 (Day 5)
    // 2026-11-28은 토요일 (Day 6)
    const mwfRoutine: Routine = {
      ...sampleRoutine,
      frequencyType: 'WEEKLY_DAYS',
      targetDaysOfWeek: [1, 3, 5],
    };
    expect(isRoutineScheduledForDate(mwfRoutine, '2026-11-27')).toBe(true); // 금요일
    expect(isRoutineScheduledForDate(mwfRoutine, '2026-11-28')).toBe(false); // 토요일
  });

  it('일시정지(PAUSED) 및 삭제(DELETED) 루틴은 스케줄 대상에서 제외된다', () => {
    expect(isRoutineScheduledForDate({ ...sampleRoutine, status: 'PAUSED' }, '2026-11-27')).toBe(
      false
    );
    expect(isRoutineScheduledForDate({ ...sampleRoutine, status: 'DELETED' }, '2026-11-27')).toBe(
      false
    );
  });

  it('날짜별 일시중지는 해당 날짜의 집계에서만 빠지고 재개하면 다시 포함된다', () => {
    const pausedRoutine = {
      ...sampleRoutine,
      pausedDates: ['2026-11-27'],
    };

    expect(isRoutineScheduledForDate(pausedRoutine, '2026-11-27')).toBe(false);
    expect(isRoutineScheduledForDate(pausedRoutine, '2026-11-27', true)).toBe(true);
    expect(isRoutineScheduledForDate(pausedRoutine, '2026-11-28')).toBe(true);
  });

  it('루틴 삭제는 삭제일부터 예정에서 제외하고 과거 일정은 유지한다', () => {
    const deletedRoutine = {
      ...sampleRoutine,
      deletedFromDate: '2026-11-29',
    };

    expect(isRoutineScheduledForDate(deletedRoutine, '2026-11-28')).toBe(true);
    expect(isRoutineScheduledForDate(deletedRoutine, '2026-11-29')).toBe(false);
    expect(isRoutineScheduledForDate(deletedRoutine, '2026-11-30')).toBe(false);
  });

  it('filterRoutinesForDate는 특정 날짜에 해당하는 활성 루틴만 필터링한다', () => {
    const list = [sampleRoutine, { ...sampleRoutine, id: 'paused-1', status: 'PAUSED' as const }];
    const filtered = filterRoutinesForDate(list, '2026-11-27');
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.id).toBe('routine-1');
  });
});

describe('routineMaintenance', () => {
  it('기존 전체 일시중지·삭제 상태를 과거 기록을 보존하도록 변환한다', () => {
    const routines = normalizeLegacyRoutineStatuses(
      [
        { ...sampleRoutine, status: 'PAUSED' },
        { ...sampleRoutine, id: 'legacy-deleted', status: 'DELETED' },
      ],
      '2026-11-30'
    );
    expect(routines[0]?.status).toBe('ACTIVE');
    expect(routines[1]?.status).toBe('ACTIVE');
    expect(routines[1]?.deletedFromDate).toBe('2026-11-30');
  });

  it('ACTIVE 루틴의 종료일이 오늘보다 이전이면 종료일을 해제한다', () => {
    const routines = reopenActiveRoutinesPastEndDate(
      [{ ...sampleRoutine, endDate: '2026-11-29' }],
      '2026-11-30'
    );
    expect(routines[0]?.endDate).toBeUndefined();
    expect(isRoutineScheduledForDate(routines[0]!, '2026-11-30')).toBe(true);
  });

  it('등록된 루틴을 userRoutineTemplates에 백필한다', () => {
    const templates = backfillUserRoutineTemplates([{ ...sampleRoutine, title: '내 루틴' }], []);
    expect(templates).toHaveLength(1);
    expect(templates[0]?.title).toBe('내 루틴');
    expect(templates[0]?.templateId.startsWith('user_tpl_')).toBe(true);
  });
});

describe('TitleEvaluator', () => {
  const evaluator = new TitleEvaluator();

  it('조건 충족 시 새로운 타이틀을 획득한다', () => {
    const unlocked = evaluator.evaluateNewUnlocks(['first_step'], {
      totalExp: 100,
      totalCompletedDays: 3,
      currentStreak: 3,
      bestStreak: 3,
      completedCategories: ['EXERCISE'],
    });

    const smallAchiever = unlocked.find(t => t.id === 'small_achiever');
    expect(smallAchiever).toBeDefined();
    expect(smallAchiever?.isUnlocked).toBe(true);
  });

  it('경험치가 줄어들거나 스트릭이 리셋되어도 이미 획득한 타이틀은 영구 보존된다', () => {
    const alreadyUnlocked = ['first_step', 'small_achiever', 'steady_achiever'];
    // 스트릭이 0으로 리셋되고 EXP가 0이어도 기존 타이틀 목록은 유지됨
    const newUnlocks = evaluator.evaluateNewUnlocks(alreadyUnlocked, {
      totalExp: 0,
      totalCompletedDays: 1,
      currentStreak: 0,
      bestStreak: 0,
      completedCategories: [],
    });

    // 이미 획득한 타이틀이 다시 잠기거나 신규 획득 목록에 중복 포함되지 않음
    expect(newUnlocks.some(t => t.id === 'steady_achiever')).toBe(false);
  });
});

describe('DifficultyManager', () => {
  it('기록 스냅샷이 있으면 해당 날짜 기준 난이도·목표를 반환한다', () => {
    const routine = { ...sampleRoutine, difficultyLevel: 3 as const, targetValue: 40 };
    const record = {
      id: 'routine-1_2026-11-27',
      routineId: 'routine-1',
      date: '2026-11-27',
      completed: true,
      actualValue: 30,
      expGained: 10,
      expDeducted: 0,
      isHoliday: false,
      difficultyLevel: 2 as const,
      targetValue: 30,
    };
    expect(
      resolveRoutinePracticeSnapshot(routine, '2026-11-27', '2026-11-30', record, null)
    ).toEqual({
      difficultyLevel: 2,
      targetValue: 30,
    });
    expect(
      resolveRoutinePracticeSnapshot(routine, '2026-11-30', '2026-11-30', undefined, null)
    ).toEqual({
      difficultyLevel: 3,
      targetValue: 40,
    });
    expect(
      resolveRoutinePracticeSnapshot(routine, '2026-12-01', '2026-11-30', undefined, 4, 3)
    ).toEqual({
      difficultyLevel: 3,
      targetValue: 40,
    });
    expect(
      resolveRoutinePracticeSnapshot(routine, '2026-12-02', '2026-11-30', undefined, null, 3)
    ).toEqual({
      difficultyLevel: 3,
      targetValue: 40,
    });
    expect(
      resolveRoutinePracticeSnapshot(routine, '2026-11-28', '2026-11-30', undefined, 4)
    ).toEqual({
      difficultyLevel: 4,
      targetValue: 40,
    });
  });

  it('일별 계획 시드는 직전 날짜 계획을 따른다', () => {
    const routine = { ...sampleRoutine, difficultyLevel: 1 as const };
    expect(resolveDayDifficultySeed(routine, '2026-11-30', [])).toBe(1);
    expect(
      resolveDayDifficultySeed(routine, '2026-11-30', [
        { date: '2026-11-28', difficultyLevel: 3 },
        { date: '2026-11-29', difficultyLevel: 5 },
      ])
    ).toBe(5);
  });
});

describe('미완료 루틴 안내', () => {
  it('미완료 개수 메시지를 만든다', () => {
    expect(buildPendingRoutinesMessage(0)).toBe('');
    expect(buildPendingRoutinesMessage(2)).toBe('오늘 미완료 루틴 2개가 남아 있습니다.');
  });

  it('완료한 루틴은 미달성 목록에서 제외한다', () => {
    const routines = [
      { ...sampleRoutine, id: 'r1' },
      { ...sampleRoutine, id: 'r2' },
    ];
    const records = [
      {
        id: 'r1_2026-11-29',
        routineId: 'r1',
        date: '2026-11-29',
        completed: true,
        actualValue: 10,
        expGained: 10,
        expDeducted: 0,
        isHoliday: false,
      },
    ];
    const pending = listPendingRoutinesForDate(routines, records, '2026-11-29');
    expect(pending).toHaveLength(1);
    expect(pending[0]?.routineId).toBe('r2');
  });
});

describe('통계', () => {
  it('기간 범위와 성공률을 계산한다', () => {
    const range = getStatsPeriodRange('week', '2026-11-29');
    expect(range.start).toBe('2026-11-23');
    expect(range.end).toBe('2026-11-29');

    const cells = buildDailyActivitySeries(
      [{ ...sampleRoutine, startDate: '2026-11-27' }],
      [
        {
          id: 'routine-1_2026-11-27',
          routineId: 'routine-1',
          date: '2026-11-27',
          completed: true,
          actualValue: 15,
          expGained: 10,
          expDeducted: 0,
          isHoliday: false,
        },
      ],
      [
        {
          id: 'exp1',
          routineId: 'routine-1',
          date: '2026-11-27',
          type: 'EARN_NORMAL',
          amount: 10,
          balanceAfter: 10,
          reason: '완료',
          timestamp: '2026-11-27T00:00:00.000Z',
        },
      ],
      range
    );

    const summary = summarizeActivitySeries(cells);
    expect(summary.totalCompleted).toBe(1);
    expect(summary.expGained).toBe(10);
    expect(summary.successRate).toBeGreaterThan(0);
  });

  it('월 단위로 실천률을 묶어 집계한다', () => {
    const cells = buildDailyActivitySeries(
      [{ ...sampleRoutine, startDate: '2026-11-01' }],
      [],
      [],
      { start: '2026-10-28', end: '2026-11-05' }
    );
    const monthly = summarizeActivityByMonth(cells);
    expect(monthly.length).toBeGreaterThan(0);
    expect(monthly[0]?.month).toMatch(/^\d{4}-\d{2}$/);
  });

  it('연간 월별 집계는 12개월을 유지하고 예정 없음과 0%를 구분한다', () => {
    const monthly = summarizeActivityByMonthForYear(
      [
        { date: '2026-01-05', scheduled: 2, completed: 1, rate: 50, expNet: 0 },
        { date: '2026-01-06', scheduled: 1, completed: 0, rate: 0, expNet: 0 },
        { date: '2026-02-01', scheduled: 1, completed: 0, rate: 0, expNet: 0 },
        { date: '2025-12-31', scheduled: 1, completed: 1, rate: 100, expNet: 0 },
      ],
      2026
    );

    expect(monthly).toHaveLength(12);
    expect(monthly[0]).toEqual({
      month: '2026-01',
      scheduled: 3,
      completed: 1,
      rate: 33,
    });
    expect(monthly[1]).toEqual({
      month: '2026-02',
      scheduled: 1,
      completed: 0,
      rate: 0,
    });
    expect(monthly[2]).toEqual({
      month: '2026-03',
      scheduled: 0,
      completed: 0,
      rate: null,
    });
    expect(monthly[11]?.month).toBe('2026-12');
  });
});

describe('getDayTypeDisplay', () => {
  it('비휴식일은 평일로 표기한다', () => {
    const display = getDayTypeDisplay('2026-11-25', { isHoliday: false });
    expect(display.label).toBe('평일');
    expect(display.kind).toBe('weekday');
  });

  it('주말 휴식은 토요일·일요일로 구분한다', () => {
    expect(getDayTypeDisplay('2026-11-21', { isHoliday: true, holidayName: '토요일' }).label).toBe(
      '토요일'
    );
    expect(getDayTypeDisplay('2026-11-22', { isHoliday: true, holidayName: '일요일' }).label).toBe(
      '일요일'
    );
  });

  it('법정 공휴일은 공휴일명을 표기한다', () => {
    const display = getDayTypeDisplay('2026-01-01', {
      isHoliday: true,
      holidayName: '신정',
    });
    expect(display.label).toBe('신정');
    expect(display.kind).toBe('publicHoliday');
  });

  it('평일과 일반 주말은 중복 배지를 숨기고 특별 휴일은 표시한다', () => {
    const saturday = getDayTypeDisplay('2026-11-21', {
      isHoliday: true,
      holidayName: '토요일',
    });
    expect(shouldShowDayTypeBadge(saturday)).toBe(false);

    const weekday = getDayTypeDisplay('2026-11-25', { isHoliday: false });
    expect(shouldShowDayTypeBadge(weekday)).toBe(false);

    const saturdayPublicHoliday = getDayTypeDisplay('2026-11-21', {
      isHoliday: true,
      holidayName: '임시공휴일',
    });
    expect(shouldShowDayTypeBadge(saturdayPublicHoliday)).toBe(true);
  });
});

describe('DailyReflection', () => {
  const today = '2026-12-06';

  it('날짜 접근 권한을 오늘·과거·미래에 맞게 반환한다', () => {
    expect(getDailyReflectionAccess(today, today)).toBe('editable');
    expect(getDailyReflectionAccess('2026-12-05', today)).toBe('readonly');
    expect(getDailyReflectionAccess('2026-12-07', today)).toBe('unavailable');
  });

  it('빈 소감과 상한 초과를 거부한다', () => {
    expect(validateDailyReflectionContent('   ').ok).toBe(false);
    expect(validateDailyReflectionContent('a'.repeat(1001)).ok).toBe(false);
    expect(validateDailyReflectionContent('오늘도 잘 버텼다.').ok).toBe(true);
  });

  it('최신 날짜 순으로 소감 목록을 정렬한다', () => {
    const sorted = sortDailyReflectionsByDateDesc([
      { date: '2026-12-01', content: 'a', createdAt: '', updatedAt: '' },
      { date: '2026-12-06', content: 'b', createdAt: '', updatedAt: '' },
      { date: '2026-12-03', content: 'c', createdAt: '', updatedAt: '' },
    ]);
    expect(sorted.map(item => item.date)).toEqual(['2026-12-06', '2026-12-03', '2026-12-01']);
  });

  it('오늘만 저장할 수 있고 본문을 정규화한다', () => {
    expect(() => assertCanSaveDailyReflection('2026-12-05', today)).toThrow();
    const built = buildDailyReflection({
      date: today,
      rawContent: '  오늘의 기록\r\n',
      nowIso: '2026-12-06T12:00:00.000Z',
    });
    expect(built.content).toBe('오늘의 기록');
    expect(built.createdAt).toBe('2026-12-06T12:00:00.000Z');
  });
});

describe('parseAppDataSnapshot', () => {
  const minimalSnapshot = {
    schemaVersion: 4,
    routines: [],
    records: [],
    expHistory: [],
    userProfile: null,
    customHolidays: [],
  };

  it('최소 스냅샷을 허용한다', () => {
    expect(parseAppDataSnapshot(minimalSnapshot).ok).toBe(true);
    expect(isAppDataSnapshot(minimalSnapshot)).toBe(true);
  });

  it('__proto__ 키가 있으면 거부한다', () => {
    const polluted = { ...minimalSnapshot, ['__proto__']: { x: 1 } };
    expect(parseAppDataSnapshot(polluted).ok).toBe(false);
  });

  it('하루 소감 상한을 초과하면 거부한다', () => {
    const result = parseAppDataSnapshot({
      ...minimalSnapshot,
      dailyReflections: [
        {
          date: '2026-12-01',
          content: 'a'.repeat(1001),
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    });
    expect(result.ok).toBe(false);
  });
});

describe('validateRoutineTitle', () => {
  it('빈 제목과 100자 초과를 거부한다', () => {
    expect(validateRoutineTitle('   ').ok).toBe(false);
    expect(validateRoutineTitle('a'.repeat(101)).ok).toBe(false);
    expect(validateRoutineTitle('아침 스트레칭').ok).toBe(true);
  });
});

describe('migrateAppDataSnapshot', () => {
  it('스키마 3 스냅샷을 4로 올리고 소감 배열을 보장한다', () => {
    const legacy: AppDataSnapshot = {
      schemaVersion: 3,
      routines: [],
      records: [],
      expHistory: [],
      userProfile: null,
      customHolidays: [],
    };
    const migrated = migrateAppDataSnapshot(legacy);
    expect(migrated.schemaVersion).toBe(4);
    expect(migrated.dailyReflections).toEqual([]);
  });
});

describe('StreakCalculator', () => {
  it('연속된 날짜에 대한 현재 및 최고 스트릭을 정확히 계산한다', () => {
    const dates = ['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'];
    const result = calculateStreaks(dates, '2026-11-27');
    expect(result.currentStreak).toBe(4);
    expect(result.bestStreak).toBe(4);
    expect(result.totalActiveDays).toBe(4);
  });

  it('중간에 끊긴 경우 과거 최고 스트릭을 보존하고 현재 스트릭을 바르게 계산한다', () => {
    const dates = [
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
      '2026-11-13', // 4일 스트릭
      '2026-11-26',
      '2026-11-27', // 2일 스트릭
    ];
    const result = calculateStreaks(dates, '2026-11-27');
    expect(result.bestStreak).toBe(4);
    expect(result.currentStreak).toBe(2);
    expect(result.totalActiveDays).toBe(6);
  });
});
