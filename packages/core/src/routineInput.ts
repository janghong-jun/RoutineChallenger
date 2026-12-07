import { ROUTINE_INPUT_POLICY } from '@routine-challenger/data';

export function validateRoutineTitle(raw: string): { ok: true } | { ok: false; message: string } {
  const title = raw.trim();
  if (!title) {
    return { ok: false, message: '루틴 이름을 입력해 주세요.' };
  }
  if (title.length > ROUTINE_INPUT_POLICY.titleMaxLength) {
    return {
      ok: false,
      message: `루틴 이름은 ${ROUTINE_INPUT_POLICY.titleMaxLength}자 이내로 입력해 주세요.`,
    };
  }
  return { ok: true };
}

export function validateRoutineDescription(
  raw: string | undefined
): { ok: true } | { ok: false; message: string } {
  if (raw === undefined || raw === '') {
    return { ok: true };
  }
  const description = raw.trim();
  if (description.length > ROUTINE_INPUT_POLICY.descriptionMaxLength) {
    return {
      ok: false,
      message: `설명은 ${ROUTINE_INPUT_POLICY.descriptionMaxLength}자 이내로 입력해 주세요.`,
    };
  }
  return { ok: true };
}

export function validateRoutineTargetUnit(
  raw: string
): { ok: true } | { ok: false; message: string } {
  const unit = raw.trim();
  if (!unit) {
    return { ok: false, message: '단위를 입력해 주세요.' };
  }
  if (unit.length > ROUTINE_INPUT_POLICY.targetUnitMaxLength) {
    return {
      ok: false,
      message: `단위는 ${ROUTINE_INPUT_POLICY.targetUnitMaxLength}자 이내로 입력해 주세요.`,
    };
  }
  return { ok: true };
}
