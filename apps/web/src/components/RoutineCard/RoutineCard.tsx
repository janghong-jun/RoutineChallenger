'use client';

import React, { useEffect, useRef } from 'react';
import { Routine, DifficultyLevel, UserProfile } from '@routine-challenger/types';
import {
  useAppDispatch,
  useAppSelector,
  upsertRecord,
  removeRecord,
  addExpTransaction,
  upsertDayDifficulty,
  updateRoutine,
  deleteRoutine,
  unlockTitles,
  setStreaks,
} from '@routine-challenger/store';
import {
  defaultExpCalculator,
  defaultTitleEvaluator,
  resolveRoutinePracticeSnapshot,
  resolveTodayEffectiveDifficulty,
  resolveDayDifficultySeed,
  DIFFICULTY_TIERS,
  calculateStreaks,
  collectCompletedPracticeDates,
  planCompletionSettlement,
  planCancellationSettlement,
  profileWithExp,
} from '@routine-challenger/core';
import { getStorageContainer } from '@routine-challenger/storage';
import {
  CategoryBadge,
  DifficultyBadge,
  ExpBadge,
  Icon,
  resolveRoutineIconName,
} from '@routine-challenger/ui';
import styles from './RoutineCard.module.scss';

interface RoutineCardProps {
  routine: Routine;
  date: string;
  isHoliday: boolean;
  onTitleUnlocked?: (titleName: string) => void;
}

export const RoutineCard: React.FC<RoutineCardProps> = ({
  routine,
  date,
  isHoliday,
  onTitleUnlocked,
}) => {
  const dispatch = useAppDispatch();
  const settlingRef = useRef(false);
  const recordId = `${routine.id}_${date}`;
  const record = useAppSelector(state => state.record.recordsMap[recordId]);
  const allRecords = useAppSelector(state => state.record.recordsMap);
  const { totalExp, unlockedTitleIds, selectedTitleId, expHistory } = useAppSelector(
    state => state.user
  );

  const todayDate = useAppSelector(state => state.date.todayDate);
  const isCompleted = record?.completed ?? false;
  const isClosedDay = date < todayDate;
  const isFutureDay = date > todayDate;
  const isPaused = routine.pausedDates?.includes(date) ?? false;

  // 이 루틴의 전체 누적 성공 횟수 계산
  const cumulativeCompletions = Object.values(allRecords).filter(
    r => r.routineId === routine.id && r.completed
  ).length;

  const dayDifficultyById = useAppSelector(state => state.dayDifficulty.byId);
  const dayPlan = dayDifficultyById[recordId];
  const plannedDayLevel = dayPlan?.difficultyLevel ?? null;

  const todayRecordId = `${routine.id}_${todayDate}`;
  const todayRecord = allRecords[todayRecordId];
  const todayDayPlan = dayDifficultyById[todayRecordId];
  const todayEffectiveLevel = resolveTodayEffectiveDifficulty(
    routine,
    todayDate,
    todayRecord,
    todayDayPlan?.difficultyLevel ?? null
  );

  const practiceSnapshot = resolveRoutinePracticeSnapshot(
    routine,
    date,
    todayDate,
    record,
    plannedDayLevel,
    todayEffectiveLevel
  );

  useEffect(() => {
    if (date !== todayDate || isCompleted || dayPlan) return;

    const priorDayPlans = Object.values(dayDifficultyById)
      .filter(p => p.routineId === routine.id)
      .map(p => ({ date: p.date, difficultyLevel: p.difficultyLevel }));
    const seedLevel = resolveDayDifficultySeed(routine, date, priorDayPlans);

    let cancelled = false;
    const storage = getStorageContainer();
    const payload = {
      id: recordId,
      routineId: routine.id,
      date,
      difficultyLevel: seedLevel,
    };

    void storage.routineDayDifficulties.upsert(payload).then(() => {
      if (!cancelled) {
        dispatch(upsertDayDifficulty(payload));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [date, dayDifficultyById, dayPlan, dispatch, isCompleted, recordId, routine, todayDate]);
  const effectiveLevel = practiceSnapshot.difficultyLevel;

  const nextDifficulty = (effectiveLevel + 1) as DifficultyLevel;
  const prevDifficulty = (effectiveLevel - 1) as DifficultyLevel;
  const canChangeDifficulty = date === todayDate && !isCompleted && !isFutureDay;
  const canLevelUp = canChangeDifficulty && effectiveLevel < 5;
  const canLevelDown = canChangeDifficulty && effectiveLevel > 1;

  // 예상 획득 EXP 계산
  const expReward = defaultExpCalculator.getSuccessExp(isHoliday);
  const closedMissAmount = record
    ? -record.expDeducted
    : -Math.abs(defaultExpCalculator.getFailureDeduction(isHoliday).amount);
  const badgeAmount = isCompleted
    ? record?.expGained || 0
    : isClosedDay
      ? closedMissAmount
      : expReward.amount;

  const persistProfile = async (nextBalance: number, nextUnlockedTitleIds: string[]) => {
    const storage = getStorageContainer();
    const existing = await storage.userProfile.get();
    const now = new Date().toISOString();
    const unlockedTitleIdsToSave = Array.from(
      new Set([...(existing?.unlockedTitleIds ?? []), ...nextUnlockedTitleIds])
    );

    const profile: UserProfile = existing
      ? profileWithExp(existing, nextBalance, unlockedTitleIdsToSave, now)
      : {
          id: 'current_user_profile',
          totalExp: nextBalance,
          selectedTitleId,
          unlockedTitleIds: unlockedTitleIdsToSave,
          createdAt: now,
          updatedAt: now,
        };

    await storage.userProfile.save(profile);
  };

  const handleToggle = async () => {
    if (settlingRef.current) return;
    if (isPaused) return;
    if (isFutureDay && !isCompleted) return;

    settlingRef.current = true;

    try {
      const storage = getStorageContainer();

      if (!isCompleted) {
        const settlement = planCompletionSettlement({
          calculator: defaultExpCalculator,
          history: expHistory,
          routineId: routine.id,
          routineTitle: routine.title,
          date,
          targetValue: practiceSnapshot.targetValue,
          difficultyLevel: practiceSnapshot.difficultyLevel,
          isHoliday,
          currentBalance: totalExp,
          today: todayDate,
        });

        if (settlement.status === 'duplicate' || settlement.status === 'not_allowed') return;

        for (const reversal of settlement.reversals) {
          await storage.exp.add(reversal);
          dispatch(
            addExpTransaction({
              history: reversal,
              newTotalExp: reversal.balanceAfter,
            })
          );
        }

        await storage.records.save(settlement.record);
        await storage.exp.add(settlement.history);

        dispatch(upsertRecord(settlement.record));
        dispatch(
          addExpTransaction({
            history: settlement.history,
            newTotalExp: settlement.nextBalance,
          })
        );

        const streakResult = calculateStreaks(
          collectCompletedPracticeDates(allRecords, { addDate: date }),
          todayDate
        );
        dispatch(setStreaks(streakResult));

        const newUnlocks = defaultTitleEvaluator.evaluateNewUnlocks(unlockedTitleIds, {
          totalExp: settlement.nextBalance,
          totalCompletedDays: streakResult.totalActiveDays,
          currentStreak: streakResult.currentStreak,
          bestStreak: streakResult.bestStreak,
          completedCategories: [routine.category],
        });
        const nextUnlockedTitleIds = [...unlockedTitleIds];

        if (newUnlocks.length > 0) {
          newUnlocks.forEach(title => {
            if (!nextUnlockedTitleIds.includes(title.id)) {
              nextUnlockedTitleIds.push(title.id);
            }
          });
          dispatch(unlockTitles(newUnlocks));
          if (onTitleUnlocked) {
            onTitleUnlocked(newUnlocks.map(title => title.name).join(', '));
          }
        }

        await persistProfile(settlement.nextBalance, nextUnlockedTitleIds);
        return;
      }

      const settlement = planCancellationSettlement({
        calculator: defaultExpCalculator,
        history: expHistory,
        routineId: routine.id,
        routineTitle: routine.title,
        date,
        currentBalance: totalExp,
        expGained: record?.expGained ?? 0,
        reclose: isClosedDay
          ? {
              isHoliday,
              targetValue: practiceSnapshot.targetValue,
              difficultyLevel: practiceSnapshot.difficultyLevel,
            }
          : undefined,
      });

      if (settlement.status === 'reversed') {
        await storage.exp.add(settlement.history);
        dispatch(
          addExpTransaction({
            history: settlement.history,
            newTotalExp: settlement.history.balanceAfter,
          })
        );

        if (settlement.failure) {
          await storage.records.save(settlement.failure.record);
          await storage.exp.add(settlement.failure.history);
          dispatch(upsertRecord(settlement.failure.record));
          dispatch(
            addExpTransaction({
              history: settlement.failure.history,
              newTotalExp: settlement.failure.nextBalance,
            })
          );
        } else {
          await storage.records.delete(routine.id, date);
          dispatch(removeRecord({ routineId: routine.id, date }));
        }

        await persistProfile(settlement.nextBalance, unlockedTitleIds);
      } else {
        await storage.records.delete(routine.id, date);
        dispatch(removeRecord({ routineId: routine.id, date }));
      }

      dispatch(
        setStreaks(
          calculateStreaks(
            collectCompletedPracticeDates(allRecords, { removeDate: date }),
            todayDate
          )
        )
      );
    } finally {
      settlingRef.current = false;
    }
  };

  const applyDifficultyChange = async (newLevel: DifficultyLevel) => {
    if (date !== todayDate) return;

    const storage = getStorageContainer();

    const dayPayload = {
      id: recordId,
      routineId: routine.id,
      date,
      difficultyLevel: newLevel,
    };
    await storage.routineDayDifficulties.upsert(dayPayload);
    dispatch(upsertDayDifficulty(dayPayload));
  };

  const handleLevelUp = async () => {
    if (!canLevelUp) return;
    await applyDifficultyChange(nextDifficulty);
  };

  const handleLevelDown = async () => {
    if (!canLevelDown) return;
    const tierName = DIFFICULTY_TIERS[prevDifficulty].name;
    const confirmed = window.confirm(
      `난이도를 ${prevDifficulty}단계(${tierName})로 내립니다.\n목표 수치와 과거 실천·EXP는 그대로 유지됩니다.`
    );
    if (!confirmed) return;
    await applyDifficultyChange(prevDifficulty);
  };

  const handleTogglePause = async () => {
    if (date !== todayDate || isCompleted) return;

    const storage = getStorageContainer();
    const pausedDates = isPaused
      ? routine.pausedDates?.filter(pausedDate => pausedDate !== date)
      : [...(routine.pausedDates ?? []), date];
    const updatedRoutine = {
      ...routine,
      pausedDates,
      updatedAt: new Date().toISOString(),
    };
    await storage.routines.update(updatedRoutine);
    dispatch(updateRoutine(updatedRoutine));
  };

  const handleDelete = async () => {
    if (date !== todayDate) return;
    if (
      !window.confirm(
        `'${routine.title}' 루틴을 오늘부터 삭제하시겠습니까?\n오늘 이전의 일정·실천 기록·EXP는 보존됩니다.`
      )
    ) {
      return;
    }
    const storage = getStorageContainer();
    await storage.routines.delete(routine.id, todayDate);
    dispatch(deleteRoutine({ id: routine.id, fromDate: todayDate }));
  };

  const canTogglePause = date === todayDate && !isCompleted;
  const canDelete = date === todayDate;

  return (
    <div
      className={`${styles.card} ${isCompleted ? styles.isCompleted : ''} ${
        isPaused ? styles.isPaused : ''
      } ${isFutureDay ? styles.isFutureDay : ''}`}
    >
      <button
        type="button"
        className={`${styles.checkButton} ${isCompleted ? styles.checked : ''}`}
        onClick={handleToggle}
        disabled={isPaused || (isFutureDay && !isCompleted)}
        aria-pressed={isCompleted}
        aria-disabled={isPaused || (isFutureDay && !isCompleted)}
        aria-label={`${routine.title} ${
          isPaused
            ? '오늘 일시중지됨'
            : isFutureDay && !isCompleted
              ? '미래 날짜는 미리 완료할 수 없음'
              : isCompleted
                ? '완료 취소'
                : '완료로 표시'
        }`}
      >
        {/* 체크 표시는 완료 시 선이 그려지는 모션으로 나타난다. */}
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={styles.checkIcon}>
          <path d="M6 12.5l4 4 8-9" pathLength={24} />
        </svg>
      </button>

      <div className={styles.content}>
        <div className={styles.titleRow}>
          <span className={styles.routineIcon} data-category={routine.category} aria-hidden="true">
            <Icon name={resolveRoutineIconName(routine.iconName, routine.category)} size={16} />
          </span>
          <h3 className={styles.routineTitle}>{routine.title}</h3>
          {isPaused && <span className={styles.pausedTag}>일시정지</span>}
        </div>

        {routine.description && <p className={styles.description}>{routine.description}</p>}

        <div className={styles.metaRow}>
          <DifficultyBadge level={practiceSnapshot.difficultyLevel} />
          <span>&middot;</span>
          <span className={styles.metaItem}>
            <Icon name={routine.targetType === 'TIME' ? 'clock' : 'target'} size={14} />
            <span>
              {practiceSnapshot.targetValue}
              {routine.targetUnit}
            </span>
          </span>
          <span>&middot;</span>
          <span className={styles.metaItem}>누적 성공 {cumulativeCompletions}회</span>
        </div>
      </div>

      <div className={styles.rightSection}>
        {isPaused ? (
          <span className={`${styles.pausedTag} ${styles.expChip}`}>오늘 집계 제외</span>
        ) : (
          <ExpBadge
            amount={badgeAmount}
            isHolidayBonus={isHoliday && (isCompleted || !isClosedDay)}
            className={styles.expChip}
          />
        )}

        <div className={styles.actions}>
          {canLevelDown && (
            <button
              type="button"
              className={styles.levelDownButton}
              onClick={handleLevelDown}
              aria-label={`${routine.title} 난이도 하향`}
            >
              <Icon name="arrow-down" size={14} strokeWidth={2.2} />
            </button>
          )}
          {canLevelUp && (
            <button
              type="button"
              className={styles.levelUpButton}
              onClick={handleLevelUp}
              aria-label={`${routine.title} 난이도 상향`}
            >
              <Icon name="arrow-up" size={14} strokeWidth={2.2} />
            </button>
          )}

          {canTogglePause && (
            <button
              type="button"
              className={styles.actionButton}
              onClick={handleTogglePause}
              aria-label={`${routine.title} 오늘 ${isPaused ? '재개' : '일시중지'}`}
              aria-pressed={isPaused}
            >
              <Icon name={isPaused ? 'play' : 'pause'} size={16} />
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              className={`${styles.actionButton} ${styles.dangerAction}`}
              onClick={handleDelete}
              aria-label={`${routine.title} 삭제. 기존 실천 기록은 보존됩니다`}
            >
              <Icon name="trash" size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
