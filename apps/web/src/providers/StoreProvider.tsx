'use client';

import React, { useState, useEffect } from 'react';
import { Provider } from 'react-redux';
import {
  makeStore,
  AppStore,
  setRoutines,
  setRecords,
  setExpHistory,
  setUserProfile,
  setStreaks,
  setDayDifficulties,
  setDayOrders,
  setDailyReflections,
  setError,
  goToToday,
} from '@routine-challenger/store';
import { getStorageContainer } from '@routine-challenger/storage';
import {
  HolidayService,
  calculateStreaks,
  defaultExpCalculator,
  planDayCloseSettlements,
  profileWithExp,
  reopenActiveRoutinesPastEndDate,
  normalizeLegacyRoutineStatuses,
  backfillUserRoutineTemplates,
  normalizeAppDataSnapshot,
  parseAppDataSnapshot,
} from '@routine-challenger/core';
import { getKoreaTodayDateString } from '@routine-challenger/store';
import { hasInitialSeedBeenLoaded, markInitialSeedLoaded } from '@/lib/initialDataSeed';

let initQueue: Promise<void> = Promise.resolve();

interface StoreProviderProps {
  children: React.ReactNode;
  initialToday: string;
}

export function StoreProvider({ children, initialToday }: StoreProviderProps) {
  const [store] = useState<AppStore>(() => makeStore(initialToday));

  useEffect(() => {
    store.dispatch(goToToday());

    // 테마 설정 복원
    const savedTheme = localStorage.getItem('rc_theme');
    localStorage.removeItem('rc_github_token');
    const theme = savedTheme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);

    // IndexedDB 데이터 로드 및 초기화
    async function initData() {
      const storage = getStorageContainer();

      try {
        let [routines, records, expHistory] = await Promise.all([
          storage.routines.getAll(),
          storage.records.getAll(),
          storage.exp.getAll(),
        ]);

        let profile = await storage.userProfile.get();
        const isStorageEmpty =
          routines.length === 0 && records.length === 0 && expHistory.length === 0 && !profile;

        if (isStorageEmpty && !hasInitialSeedBeenLoaded()) {
          const response = await fetch('/data/routine-challenger.json', { cache: 'no-store' });
          if (response.ok) {
            const snapshotUnknown: unknown = await response.json();
            const seedValidation = parseAppDataSnapshot(snapshotUnknown);
            if (!seedValidation.ok) {
              throw new Error('초기 JSON 데이터의 형식이 올바르지 않습니다.');
            }
            const snapshot = seedValidation.snapshot;
            if (
              snapshot.routines.length > 0 ||
              snapshot.records.length > 0 ||
              snapshot.expHistory.length > 0 ||
              snapshot.userProfile ||
              snapshot.customHolidays.length > 0
            ) {
              await storage.importSnapshot(
                normalizeAppDataSnapshot(snapshot, getKoreaTodayDateString())
              );
              markInitialSeedLoaded();
              [routines, records, expHistory] = await Promise.all([
                storage.routines.getAll(),
                storage.records.getAll(),
                storage.exp.getAll(),
              ]);
              profile = await storage.userProfile.get();
            }
          }
        }

        if (!profile) {
          profile = {
            id: 'current_user_profile',
            totalExp: 0,
            selectedTitleId: 'first_step',
            unlockedTitleIds: ['first_step'],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          await storage.userProfile.save(profile);
        }

        const today = getKoreaTodayDateString();
        const routinesBeforeReopen = routines;
        routines = reopenActiveRoutinesPastEndDate(
          normalizeLegacyRoutineStatuses(routines, today),
          today
        );
        for (let i = 0; i < routinesBeforeReopen.length; i++) {
          const before = routinesBeforeReopen[i];
          const after = routines[i];
          if (before !== after && after) {
            await storage.routines.update(after);
          }
        }

        const savedTemplates = await storage.userRoutineTemplates.getAll();
        const mergedTemplates = backfillUserRoutineTemplates(routines, savedTemplates);
        for (const template of mergedTemplates) {
          if (!savedTemplates.some(item => item.templateId === template.templateId)) {
            await storage.userRoutineTemplates.create(template);
          }
        }

        const customHolidays = await storage.holidays.getAll();
        const holidayService = new HolidayService();
        customHolidays
          .filter(holiday => holiday.isCustom)
          .forEach(holiday => {
            holidayService.addCustomHoliday(holiday);
          });

        const dayClose = planDayCloseSettlements({
          calculator: defaultExpCalculator,
          routines,
          records,
          history: expHistory,
          today: getKoreaTodayDateString(),
          isHoliday: date => holidayService.isHoliday(date),
          currentBalance: profile.totalExp,
        });

        if (dayClose.settlements.length > 0) {
          for (const settlement of dayClose.settlements) {
            await storage.records.save(settlement.record);
            await storage.exp.add(settlement.history);
          }

          const closedRecordIds = new Set(
            dayClose.settlements.map(settlement => settlement.record.id)
          );
          records = [
            ...records.filter(record => !closedRecordIds.has(record.id)),
            ...dayClose.settlements.map(settlement => settlement.record),
          ];
          expHistory = [
            ...expHistory,
            ...dayClose.settlements.map(settlement => settlement.history),
          ];
          profile = profileWithExp(
            profile,
            dayClose.nextBalance,
            profile.unlockedTitleIds,
            new Date().toISOString()
          );
          await storage.userProfile.save(profile);
        }

        const dayDifficulties = await storage.routineDayDifficulties.getAll();
        const dayOrders = await storage.routineDayOrders.getAll();
        const dailyReflections = await storage.dailyReflections.getAll();

        store.dispatch(setRoutines(routines));
        store.dispatch(setRecords(records));
        store.dispatch(setExpHistory(expHistory));
        store.dispatch(setUserProfile(profile));
        store.dispatch(setDayDifficulties(dayDifficulties));
        store.dispatch(setDayOrders(dayOrders));
        store.dispatch(setDailyReflections(dailyReflections));
        store.dispatch(setError(null));

        // 스트릭 계산
        const completedDates = records.filter(r => r.completed).map(r => r.date);
        const todayStr = getKoreaTodayDateString();
        const streakResult = calculateStreaks(completedDates, todayStr);
        store.dispatch(setStreaks(streakResult));
      } catch (err) {
        console.error('Failed to initialize data from IndexedDB:', err);
        store.dispatch(
          setError(
            err instanceof Error ? err.message : '기기 저장소에서 앱 데이터를 불러오지 못했습니다.'
          )
        );
      }
    }

    initQueue = initQueue.then(initData, initData);
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
