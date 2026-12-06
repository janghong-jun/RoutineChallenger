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
import { DailyReflectionSection } from '../DailyReflection/DailyReflectionSection';
import styles from './RoutineList.module.scss';

interface RoutineListProps {
  onOpenCreateModal: () => void;
  onOpenReflectionJournal: () => void;
  onTitleUnlocked?: (titleName: string) => void;
}

const CATEGORY_TABS: { label: string; value: RoutineCategory | 'ALL'; icon?: IconName }[] = [
  { label: '전체', value: 'ALL' },
  { label: '운동', value: 'EXERCISE', icon: CATEGORY_ICON_NAMES.EXERCISE },
  { label: '학습', value: 'LEARNING', icon: CATEGORY_ICON_NAMES.LEARNING },
  { label: '자기관리', value: 'SELF_CARE', icon: CATEGORY_ICON_NAMES.SELF_CARE },
  { label: '생활습관', value: 'HABIT', icon: CATEGORY_ICON_NAMES.HABIT },
];

interface TouchDragState {
  routineId: string;
  identifier: number;
  startX: number;
  startY: number;
  started: boolean;
}

const TOUCH_DRAG_THRESHOLD = 8;

export const RoutineList: React.FC<RoutineListProps> = ({
  onOpenCreateModal,
  onOpenReflectionJournal,
  onTitleUnlocked,
}) => {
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
  const touchDragRef = useRef<TouchDragState | null>(null);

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

  const setDragOverRoutine = (routineId: string | null) => {
    setDragOverRoutineId(routineId);
  };

  const clearDragState = () => {
    draggedRoutineIdRef.current = null;
    touchDragRef.current = null;
    setDraggedRoutineId(null);
    setDragOverRoutineId(null);
  };

  const getRoutineIdAtPoint = (x: number, y: number) => {
    const target = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-routine-id]');
    return target?.dataset.routineId ?? null;
  };

  const saveRoutineOrder = async (draggedId: string, targetId: string) => {
    if (!canDragRoutines || draggedId === targetId) {
      clearDragState();
      return;
    }

    const nextVisibleIds = displayRoutines.map(routine => routine.id);
    const fromIndex = nextVisibleIds.indexOf(draggedId);
    const toIndex = nextVisibleIds.indexOf(targetId);
    if (fromIndex < 0 || toIndex < 0) {
      clearDragState();
      return;
    }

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
      clearDragState();
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLLIElement>, targetId: string) => {
    event.preventDefault();
    const draggedId = draggedRoutineIdRef.current;
    if (draggedId) void saveRoutineOrder(draggedId, targetId);
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLButtonElement>, routineId: string) => {
    if (!canDragRoutines || event.touches.length !== 1) return;
    const touch = event.touches.item(0);
    if (!touch) return;

    touchDragRef.current = {
      routineId,
      identifier: touch.identifier,
      startX: touch.clientX,
      startY: touch.clientY,
      started: false,
    };
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLButtonElement>) => {
    const touchDrag = touchDragRef.current;
    if (!touchDrag) return;

    if (event.touches.length !== 1) {
      clearDragState();
      return;
    }

    const touch = Array.from(event.touches).find(item => item.identifier === touchDrag.identifier);
    if (!touch) {
      clearDragState();
      return;
    }

    if (!touchDrag.started) {
      const distance = Math.hypot(
        touch.clientX - touchDrag.startX,
        touch.clientY - touchDrag.startY
      );
      if (distance < TOUCH_DRAG_THRESHOLD) return;

      touchDrag.started = true;
      draggedRoutineIdRef.current = touchDrag.routineId;
      setDraggedRoutineId(touchDrag.routineId);
    }

    const targetId = getRoutineIdAtPoint(touch.clientX, touch.clientY);
    setDragOverRoutine(
      targetId && displayRoutines.some(routine => routine.id === targetId) ? targetId : null
    );
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLButtonElement>) => {
    const touchDrag = touchDragRef.current;
    if (!touchDrag) return;

    const touch = Array.from(event.changedTouches).find(
      item => item.identifier === touchDrag.identifier
    );
    const targetId = touch ? getRoutineIdAtPoint(touch.clientX, touch.clientY) : null;
    const draggedId = touchDrag.started ? touchDrag.routineId : null;
    touchDragRef.current = null;

    if (draggedId && targetId && displayRoutines.some(routine => routine.id === targetId)) {
      void saveRoutineOrder(draggedId, targetId);
    } else {
      clearDragState();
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
                data-routine-id={routine.id}
                className={`${styles.listItem} ${
                  dragOverRoutineId === routine.id ? styles.dropTarget : ''
                }`}
                onDragOver={event => {
                  if (canDragRoutines && draggedRoutineIdRef.current) {
                    event.preventDefault();
                    setDragOverRoutine(routine.id);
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
                        if (touchDragRef.current) {
                          event.preventDefault();
                          return;
                        }
                        draggedRoutineIdRef.current = routine.id;
                        setDraggedRoutineId(routine.id);
                        setDragOverRoutine(routine.id);
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', routine.id);
                      }}
                      onDragEnd={clearDragState}
                      onTouchStart={event => handleTouchStart(event, routine.id)}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={handleTouchEnd}
                      onTouchCancel={clearDragState}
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
      ) : null}

      <DailyReflectionSection selectedDate={selectedDate} onOpenJournal={onOpenReflectionJournal} />

      {displayRoutines.length === 0 ? (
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
      ) : null}
    </section>
  );
};
