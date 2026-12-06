import { DAILY_REFLECTION_POLICY } from '@routine-challenger/data';
import { DailyReflection } from '@routine-challenger/types';

export type DailyReflectionAccess = 'editable' | 'readonly' | 'unavailable';

export function getDailyReflectionAccess(date: string, today: string): DailyReflectionAccess {
  if (date > today) return 'unavailable';
  if (date === today) return 'editable';
  return 'readonly';
}

export function sortDailyReflectionsByDateDesc(reflections: DailyReflection[]): DailyReflection[] {
  return [...reflections].sort((a, b) => b.date.localeCompare(a.date));
}

export function normalizeDailyReflectionContent(raw: string): string {
  return raw.replace(/\r\n/g, '\n').trim();
}

export function validateDailyReflectionContent(
  raw: string
): { ok: true } | { ok: false; message: string } {
  const content = normalizeDailyReflectionContent(raw);
  if (!content) {
    return { ok: false, message: '소감 내용을 입력해 주세요.' };
  }
  if (content.length > DAILY_REFLECTION_POLICY.hardMaxLength) {
    return {
      ok: false,
      message: `소감은 ${DAILY_REFLECTION_POLICY.hardMaxLength}자 이내로 작성해 주세요.`,
    };
  }
  return { ok: true };
}

export function assertCanSaveDailyReflection(date: string, today: string): void {
  const access = getDailyReflectionAccess(date, today);
  if (access !== 'editable') {
    throw new Error('오늘 날짜의 소감만 작성·수정할 수 있습니다.');
  }
}

export function buildDailyReflection(params: {
  date: string;
  rawContent: string;
  existing?: DailyReflection;
  nowIso?: string;
}): DailyReflection {
  const content = normalizeDailyReflectionContent(params.rawContent);
  const validation = validateDailyReflectionContent(content);
  if (!validation.ok) {
    throw new Error(validation.message);
  }
  const now = params.nowIso ?? new Date().toISOString();
  if (params.existing) {
    return {
      ...params.existing,
      content,
      updatedAt: now,
    };
  }
  return {
    date: params.date,
    content,
    createdAt: now,
    updatedAt: now,
  };
}
