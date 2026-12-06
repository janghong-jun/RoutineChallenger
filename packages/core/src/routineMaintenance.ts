import {
  AppDataSnapshot,
  Routine,
  RoutineCategory,
  UserRoutineTemplate,
} from '@routine-challenger/types';

const CATEGORY_DEFAULT_ICON: Record<RoutineCategory, string> = {
  EXERCISE: 'dumbbell',
  LEARNING: 'book-open',
  SELF_CARE: 'leaf',
  HABIT: 'repeat',
};

function routineTemplateKey(
  item: Pick<UserRoutineTemplate, 'title' | 'category' | 'targetType' | 'targetValue'>
): string {
  return `${item.category}\0${item.title.trim()}\0${item.targetType}\0${item.targetValue}`;
}

function routineToUserTemplate(routine: Routine, now: string): UserRoutineTemplate {
  const templateId = `user_tpl_${routine.id.replace(/^routine_/, '')}_${Date.now()}`;
  return {
    templateId,
    title: routine.title,
    description: routine.description,
    iconName: routine.iconName ?? CATEGORY_DEFAULT_ICON[routine.category],
    category: routine.category,
    difficultyLevel: 1,
    targetType: routine.targetType,
    targetValue: routine.targetValue,
    targetUnit: routine.targetUnit,
    frequencyType: routine.frequencyType,
    targetDaysOfWeek: [...routine.targetDaysOfWeek],
    createdAt: routine.createdAt,
    updatedAt: now,
  };
}

/** 기존 전체 중단 상태를 과거 기록을 보존하는 날짜별 상태로 전환한다. */
export function normalizeLegacyRoutineStatuses(routines: Routine[], today: string): Routine[] {
  const now = new Date().toISOString();
  return routines.map(routine => {
    if (routine.status === 'PAUSED') {
      return { ...routine, status: 'ACTIVE', updatedAt: now };
    }
    if (routine.status === 'DELETED') {
      return {
        ...routine,
        status: 'ACTIVE',
        deletedFromDate: routine.deletedFromDate ?? today,
        updatedAt: now,
      };
    }
    return routine;
  });
}

/**
 * ACTIVE인데 종료일이 지난 루틴은 종료일을 해제해 오늘·이후에도 스케줄되게 한다.
 * (데모·백업 JSON에 하루짜리 endDate가 박혀 있는 경우 등)
 */
export function reopenActiveRoutinesPastEndDate(routines: Routine[], today: string): Routine[] {
  return routines.map(routine => {
    if (
      routine.status !== 'ACTIVE' ||
      routine.deletedFromDate ||
      !routine.endDate ||
      routine.endDate >= today
    ) {
      return routine;
    }
    const { endDate: _removed, ...rest } = routine;
    return {
      ...rest,
      endDate: undefined,
      updatedAt: new Date().toISOString(),
    };
  });
}

/** 등록된 루틴 중 아직 내 템플릿에 없는 설정을 템플릿 목록에 보강한다. */
export function backfillUserRoutineTemplates(
  routines: Routine[],
  templates: UserRoutineTemplate[]
): UserRoutineTemplate[] {
  const knownKeys = new Set(templates.map(t => routineTemplateKey(t)));
  const merged = [...templates];
  const now = new Date().toISOString();

  for (const routine of routines) {
    if (routine.status === 'DELETED') {
      continue;
    }
    const key = routineTemplateKey(routine);
    if (knownKeys.has(key)) {
      continue;
    }
    merged.push(routineToUserTemplate(routine, now));
    knownKeys.add(key);
  }

  return merged;
}

export function migrateAppDataSnapshot(snapshot: AppDataSnapshot): AppDataSnapshot {
  const dailyReflections = snapshot.dailyReflections ?? [];
  if (snapshot.schemaVersion >= 4) {
    return { ...snapshot, dailyReflections };
  }
  return {
    ...snapshot,
    schemaVersion: 4,
    dailyReflections,
  };
}

export function normalizeAppDataSnapshot(
  snapshot: AppDataSnapshot,
  today: string
): AppDataSnapshot {
  const migrated = migrateAppDataSnapshot(snapshot);
  const routines = reopenActiveRoutinesPastEndDate(
    normalizeLegacyRoutineStatuses(migrated.routines, today),
    today
  );
  const userRoutineTemplates = backfillUserRoutineTemplates(
    routines,
    migrated.userRoutineTemplates ?? []
  );
  return {
    ...migrated,
    routines,
    userRoutineTemplates,
  };
}

export function activeRoutinesEndDateWasReopened(before: Routine[], after: Routine[]): boolean {
  return before.some((routine, index) => routine.endDate && !after[index]?.endDate);
}
