'use client';

import React, { useRef, useState } from 'react';
import { RoutineCategory } from '@routine-challenger/types';
import {
  useAppDispatch,
  useAppSelector,
  setSelectedCategory,
  upsertDayOrder,
} from '@routine-challenger/store';
import { filterRoutinesForDate, resolveRoutineOrder } from '@routine-challenger/core';
import { Icon, CATEGORY_ICON_NAMES, IconName } from '@routine-challenger/ui';
import { getStorageContainer } from '@routine-challenger/storage';
import { RoutineCard } from '../RoutineCard/RoutineCard';
import styles from './RoutineList.module.scss';

interface RoutineListProps {
  onOpenCreateModal: () => void;
  onTitleUnlocked?: (titleName: string) => void;
}

const CATEGORY_TABS: { label: string; value: RoutineCategory | 'ALL'; icon?: IconName }[] = [
  { label: '전체', value: 'ALL' },
  { label: '운동', value: 'EXERCISE', icon: CATEGORY_ICON_NAMES.EXERCISE },
  { label: '학습', value: 'LEARNING', icon: CATEGORY_ICON_NAMES.LEARNING },
  { label: '자기관리', value: 'SELF_CARE', icon: CATEGORY_ICON_NAMES.SELF_CARE },
  { label: '생활습관', value: 'HABIT', icon: CATEGORY_ICON_NAMES.HABIT },
];

export const RoutineList: React.FC<RoutineListProps> = ({ onOpenCreateModal, onTitleUnlocked }) => {
  const dispatch = useAppDispatch();
  const routines = useAppSelector(state => state.routine.routines);
  const selectedCategory = useAppSelector(state => state.routine.selectedCategory);
  const { selectedDate, todayDate, isHoliday } = useAppSelector(state => state.date);
  const recordsMap = useAppSelector(state => state.record.recordsMap);
  const dayOrdersByDate = useAppSelector(state => state.dayOrder.byDate);
  const [draggedRoutineId, setDraggedRoutineId] = useState<string | null>(null);
  const [dragOverRoutineId, setDragOverRoutineId] = useState<string | null>(null);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const draggedRoutineIdRef = useRef<string | null>(null);

  const isToday = selectedDate === todayDate;
  const canReorder = isToday && !isSavingOrder;
  const orderDate = selectedDate > todayDate ? todayDate : selectedDate;
  const orderedRoutines = resolveRoutineOrder(routines, orderDate, Object.values(dayOrdersByDate));
  const scheduledForToday = filterRoutinesForDate(routines, selectedDate);
  const displayRoutines = filterRoutinesForDate(orderedRoutines, selectedDate, true).filter(
    routine => selectedCategory === 'ALL' || routine.category === selectedCategory
  );
  const canDragRoutines = canReorder && displayRoutines.length > 1;

  // 오늘 달성률 계산
  const totalCount = scheduledForToday.length;
  const completedCount = scheduledForToday.filter(
    r => recordsMap[`${r.id}_${selectedDate}`]?.completed
  ).length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const isAllDone = totalCount > 0 && completedCount === totalCount;

  const handleDrop = async (event: React.DragEvent<HTMLLIElement>, targetId: string) => {
    event.preventDefault();
    const draggedId = draggedRoutineIdRef.current;
    setDragOverRoutineId(null);
    if (!canDragRoutines || !draggedId || draggedId === targetId) return;

    const nextVisibleIds = displayRoutines.map(routine => routine.id);
    const fromIndex = nextVisibleIds.indexOf(draggedId);
    const toIndex = nextVisibleIds.indexOf(targetId);
    if (fromIndex < 0 || toIndex < 0) return;

    nextVisibleIds.splice(fromIndex, 1);
    nextVisibleIds.splice(toIndex, 0, draggedId);

    const visibleIds = new Set(displayRoutines.map(routine => routine.id));
    let visibleIndex = 0;
    const nextRoutineIds = orderedRoutines.map(routine =>
      visibleIds.has(routine.id) ? nextVisibleIds[visibleIndex++] : routine.id
    );
    const payload = { id: selectedDate, date: selectedDate, routineIds: nextRoutineIds };

    setOrderError(null);
    setIsSavingOrder(true);
    try {
      await getStorageContainer().routineDayOrders.upsert(payload);
      dispatch(upsertDayOrder(payload));
    } catch (error) {
      setOrderError(
        error instanceof Error ? error.message : '루틴 순서를 저장하는 중 오류가 발생했습니다.'
      );
    } finally {
      setIsSavingOrder(false);
      setDraggedRoutineId(null);
      draggedRoutineIdRef.current = null;
    }
  };

  return (
    <section className={styles.container} aria-label="루틴 목록">
      <div className={styles.topBar}>
        <div className={styles.categoryTabs} role="group" aria-label="카테고리 필터">
          {CATEGORY_TABS.map(tab => (
            <button
              key={tab.value}
              type="button"
              className={`${styles.tabButton} ${
                selectedCategory === tab.value ? styles.active : ''
              }`}
              aria-pressed={selectedCategory === tab.value}
              aria-label={`${tab.label} 카테고리${selectedCategory === tab.value ? ', 선택됨' : ''}`}
              onClick={() => dispatch(setSelectedCategory(tab.value))}
            >
              {tab.icon && <Icon name={tab.icon} size={14} />}
              <span aria-hidden="true">{tab.label}</span>
            </button>
          ))}
        </div>

        <button type="button" className={styles.addButton} onClick={onOpenCreateModal}>
          <Icon name="plus" size={16} strokeWidth={2.2} />
          <span>루틴 추가</span>
        </button>
      </div>

      {totalCount > 0 && (
        <section className={styles.summary} aria-label="오늘의 달성 현황">
          <div className={styles.summaryInfo} aria-hidden="true">
            <span className={styles.summaryTitle}>
              {isAllDone ? (
                <>
                  <Icon name="check" size={16} strokeWidth={2.4} className={styles.doneIcon} />
                  오늘 루틴을 모두 완료했어요
                </>
              ) : (
                '오늘의 달성 현황'
              )}
            </span>
            <span className={styles.summaryStats}>
              <strong>{completedCount}</strong> / {totalCount} 완료 · {progressPercent}%
            </span>
          </div>
          <div
            className={styles.track}
            role="progressbar"
            aria-label="오늘의 루틴 달성률"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
            aria-valuetext={
              isAllDone
                ? `오늘 루틴을 모두 완료했습니다. ${completedCount}개 중 ${totalCount}개 완료, ${progressPercent}퍼센트`
                : `${completedCount}개 중 ${totalCount}개 완료, ${progressPercent}퍼센트`
            }
          >
            <span
              className={styles.fill}
              style={{ width: `${progressPercent}%` }}
              aria-hidden="true"
            />
          </div>
        </section>
      )}

      {displayRoutines.length > 0 ? (
        <>
          <p className={styles.orderInfo}>
            {isToday
              ? canDragRoutines
                ? '왼쪽 핸들을 드래그해 오늘의 루틴 순서를 바꿀 수 있어요.'
                : '루틴이 2개 이상이면 순서를 변경할 수 있어요.'
              : selectedDate > todayDate
                ? '미래 날짜의 순서는 해당 날짜가 된 뒤 변경할 수 있어요.'
                : '루틴은 해당 날짜까지 저장된 마지막 순서로 표시됩니다.'}
          </p>
          {orderError && (
            <p className={styles.orderError} role="alert">
              {orderError}
            </p>
          )}
          <ul className={styles.list}>
            {displayRoutines.map(routine => (
              <li
                key={routine.id}
                className={`${styles.listItem} ${
                  dragOverRoutineId === routine.id ? styles.dropTarget : ''
                }`}
                onDragOver={event => {
                  if (canDragRoutines && draggedRoutineIdRef.current) {
                    event.preventDefault();
                    setDragOverRoutineId(routine.id);
                  }
                }}
                onDrop={event => void handleDrop(event, routine.id)}
              >
                <div className={`${styles.orderRow} ${canDragRoutines ? styles.reorderable : ''}`}>
                  {canDragRoutines && (
                    <button
                      type="button"
                      className={styles.dragHandle}
                      draggable={!isSavingOrder}
                      aria-label={`${routine.title} 이동 핸들. 드래그하여 순서 변경`}
                      title="드래그하여 순서 변경"
                      onDragStart={event => {
                        draggedRoutineIdRef.current = routine.id;
                        setDraggedRoutineId(routine.id);
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', routine.id);
                      }}
                      onDragEnd={() => {
                        draggedRoutineIdRef.current = null;
                        setDraggedRoutineId(null);
                        setDragOverRoutineId(null);
                      }}
                    >
                      <Icon name="grip-vertical" size={20} strokeWidth={3.2} />
                    </button>
                  )}
                  <div
                    className={`${styles.routineCard} ${
                      draggedRoutineId === routine.id ? styles.dragging : ''
                    }`}
                  >
                    <RoutineCard
                      routine={routine}
                      date={selectedDate}
                      isHoliday={isHoliday}
                      onTitleUnlocked={onTitleUnlocked}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <Icon name="target" size={24} />
          </span>
          <h2 className={styles.emptyTitle}>
            {selectedCategory === 'ALL'
              ? '오늘 예정된 루틴이 없습니다.'
              : '해당 카테고리에 등록된 루틴이 없습니다.'}
          </h2>
          <p className={styles.emptyDesc}>
            추천 템플릿을 선택하거나 나만의 루틴을 직접 생성하여 성장의 여정을 시작해 보세요.
          </p>
          <button type="button" className={styles.emptyCta} onClick={onOpenCreateModal}>
            첫 루틴 추가하기
          </button>
        </div>
      )}
    </section>
  );
};
