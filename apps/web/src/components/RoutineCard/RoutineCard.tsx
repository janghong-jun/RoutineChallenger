'use client';

import React, { useRef } from 'react';
import { Routine, DifficultyLevel, UserProfile } from '@routine-challenger/types';
import {
  useAppDispatch,
  useAppSelector,
  upsertRecord,
  removeRecord,
  addExpTransaction,
  setRoutineDifficulty,
  pauseRoutine,
  resumeRoutine,
  deleteRoutine,
  unlockTitles,
  setStreaks,
} from '@routine-challenger/store';
import {
  defaultExpCalculator,
  defaultTitleEvaluator,
  isDifficultyUnlocked,
  resolveTargetForDifficultyChange,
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

  // 이 루틴의 전체 누적 성공 횟수 계산
  const cumulativeCompletions = Object.values(allRecords).filter(
    r => r.routineId === routine.id && r.completed
  ).length;

  const nextDifficulty = (routine.difficultyLevel + 1) as DifficultyLevel;
  const prevDifficulty = (routine.difficultyLevel - 1) as DifficultyLevel;
  const canLevelUp =
    routine.difficultyLevel < 5 && isDifficultyUnlocked(nextDifficulty, cumulativeCompletions);
  const canLevelDown = routine.difficultyLevel > 1;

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
          targetValue: routine.targetValue,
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
        reclose: isClosedDay ? { isHoliday } : undefined,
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
    const newTarget = resolveTargetForDifficultyChange(
      routine.targetValue,
      routine.difficultyLevel,
      newLevel
    );
    const storage = getStorageContainer();

    const updated: Routine = {
      ...routine,
      difficultyLevel: newLevel,
      targetValue: newTarget,
      updatedAt: new Date().toISOString(),
    };

    await storage.routines.update(updated);
    dispatch(setRoutineDifficulty({ id: routine.id, newLevel, newTargetValue: newTarget }));
  };

  const handleLevelUp = async () => {
    if (!canLevelUp) return;
    await applyDifficultyChange(nextDifficulty);
  };

  const handleLevelDown = async () => {
    if (!canLevelDown) return;
    const tierName = DIFFICULTY_TIERS[prevDifficulty].name;
    const newTarget = resolveTargetForDifficultyChange(
      routine.targetValue,
      routine.difficultyLevel,
      prevDifficulty
    );
    const confirmed = window.confirm(
      `난이도를 ${prevDifficulty}단계(${tierName})로 내립니다.\n목표: ${routine.targetValue}${routine.targetUnit} → ${newTarget}${routine.targetUnit}\n과거 실천 기록과 EXP는 그대로 유지됩니다.`
    );
    if (!confirmed) return;
    await applyDifficultyChange(prevDifficulty);
  };

  const handleTogglePause = async () => {
    const storage = getStorageContainer();
    if (routine.status === 'ACTIVE') {
      await storage.routines.update({
        ...routine,
        status: 'PAUSED',
        updatedAt: new Date().toISOString(),
      });
      dispatch(pauseRoutine(routine.id));
    } else {
      await storage.routines.update({
        ...routine,
        status: 'ACTIVE',
        updatedAt: new Date().toISOString(),
      });
      dispatch(resumeRoutine(routine.id));
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        `'${routine.title}' 루틴을 중단(삭제)하시겠습니까?\n기존 실천 기록과 EXP는 안전하게 보존됩니다.`
      )
    ) {
      return;
    }
    const storage = getStorageContainer();
    await storage.routines.delete(routine.id);
    dispatch(deleteRoutine(routine.id));
  };

  const isPaused = routine.status === 'PAUSED';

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
        disabled={isFutureDay && !isCompleted}
        aria-pressed={isCompleted}
        aria-disabled={isFutureDay && !isCompleted}
        aria-label={`${routine.title} ${
          isFutureDay && !isCompleted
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
          <CategoryBadge category={routine.category} />
          <DifficultyBadge level={routine.difficultyLevel} />
          <span className={styles.metaItem}>
            <Icon name={routine.targetType === 'TIME' ? 'clock' : 'target'} size={14} />
            <span>
              {routine.targetValue}
              {routine.targetUnit}
            </span>
          </span>
          <span className={styles.metaItem}>누적 성공 {cumulativeCompletions}회</span>
        </div>
      </div>

      <div className={styles.rightSection}>
        <ExpBadge
          amount={badgeAmount}
          isHolidayBonus={isHoliday && (isCompleted || !isClosedDay)}
        />

        <div className={styles.actions}>
          {canLevelDown && (
            <button
              type="button"
              className={styles.levelDownButton}
              onClick={handleLevelDown}
              aria-label={`${routine.title} Lv ${prevDifficulty} 하향`}
            >
              <Icon name="arrow-down" size={14} strokeWidth={2.2} />
              <span aria-hidden="true">Lv 하향</span>
            </button>
          )}
          {canLevelUp && (
            <button
              type="button"
              className={styles.levelUpButton}
              onClick={handleLevelUp}
              aria-label={`${routine.title} Lv ${nextDifficulty} 상향`}
            >
              <Icon name="arrow-up" size={14} strokeWidth={2.2} />
              <span aria-hidden="true">Lv 상향</span>
            </button>
          )}

          <button
            type="button"
            className={styles.actionButton}
            onClick={handleTogglePause}
            aria-label={`${routine.title} ${routine.status === 'ACTIVE' ? '일시정지' : '다시 시작'}`}
          >
            <Icon name={routine.status === 'ACTIVE' ? 'pause' : 'play'} size={16} />
          </button>

          <button
            type="button"
            className={`${styles.actionButton} ${styles.dangerAction}`}
            onClick={handleDelete}
            aria-label={`${routine.title} 삭제. 기존 실천 기록은 보존됩니다`}
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
