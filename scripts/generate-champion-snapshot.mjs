/**
 * 모든 타이틀을 획득한 고EXP 데모용 AppDataSnapshot JSON 생성
 * 실행: node scripts/generate-champion-snapshot.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '../data/fixtures/all-titles-champion.snapshot.json');

const ALL_TITLE_IDS = [
  'first_step',
  'small_achiever',
  'steady_achiever',
  'habit_builder',
  'diligent_challenger',
  'unshakeable_will',
  'self_care_expert',
];

const profileCreated = '2026-08-21T09:00:00.000Z';

const routines = [
  {
    id: 'routine_champ_walk',
    title: '아침 걷기',
    description: '하루를 여는 20분 걷기',
    iconName: 'activity',
    category: 'EXERCISE',
    difficultyLevel: 3,
    targetType: 'TIME',
    targetValue: 20,
    targetUnit: '분',
    frequencyType: 'DAILY',
    targetDaysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    startDate: '2026-08-21',
    status: 'ACTIVE',
    createdAt: profileCreated,
    updatedAt: '2026-11-28T06:00:00.000Z',
  },
  {
    id: 'routine_champ_read',
    title: '기술 독서',
    description: '매일 30분 이상 독서',
    iconName: 'book-open',
    category: 'LEARNING',
    difficultyLevel: 3,
    targetType: 'TIME',
    targetValue: 30,
    targetUnit: '분',
    frequencyType: 'DAILY',
    targetDaysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    startDate: '2026-08-21',
    status: 'ACTIVE',
    createdAt: profileCreated,
    updatedAt: '2026-11-28T06:00:00.000Z',
  },
  {
    id: 'routine_champ_journal',
    title: '감사 일기',
    description: '하루를 정리하는 짧은 일기',
    iconName: 'pen',
    category: 'SELF_CARE',
    difficultyLevel: 2,
    targetType: 'COUNT',
    targetValue: 1,
    targetUnit: '회',
    frequencyType: 'DAILY',
    targetDaysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    startDate: '2026-08-21',
    status: 'ACTIVE',
    createdAt: profileCreated,
    updatedAt: '2026-11-28T06:00:00.000Z',
  },
  {
    id: 'routine_champ_plan',
    title: '다음날 3줄 계획',
    description: '밤에 내일 할 일 정리',
    iconName: 'calendar',
    category: 'HABIT',
    difficultyLevel: 2,
    targetType: 'COUNT',
    targetValue: 1,
    targetUnit: '회',
    frequencyType: 'DAILY',
    targetDaysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    startDate: '2026-08-21',
    status: 'ACTIVE',
    createdAt: profileCreated,
    updatedAt: '2026-11-28T06:00:00.000Z',
  },
];

function parseYmd(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function isWeekendRestDay(date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

/**
 * 약 100일간 4루틴 매일 실천(주말 20 EXP).
 * 마지막 기록은 어제(로드 시 마감 정산·헤더 스트릭과 맞추기 위함).
 */
const start = parseYmd('2026-08-21');
const end = parseYmd('2026-11-28');

const records = [];
const expHistory = [];
let balance = 0;
let expSeq = 0;

for (let cursor = new Date(start); cursor <= end; cursor = addDays(cursor, 1)) {
  const date = formatYmd(cursor);
  const holiday = isWeekendRestDay(cursor);
  const earnAmount = holiday ? 20 : 10;
  const earnType = holiday ? 'EARN_HOLIDAY' : 'EARN_NORMAL';

  for (const routine of routines) {
    const skipKey = `${date}_${routine.id}`;
    const completed = !['2026-09-03_routine_champ_plan', '2026-10-12_routine_champ_walk'].includes(
      skipKey
    );
    if (!completed) continue;

    const recordId = `${routine.id}_${date}`;
    const ts = `${date}T08:30:00.000Z`;

    balance += earnAmount;
    expSeq += 1;

    records.push({
      id: recordId,
      routineId: routine.id,
      date,
      completed: true,
      actualValue: routine.targetValue,
      expGained: earnAmount,
      expDeducted: 0,
      isHoliday: holiday,
      difficultyLevel: routine.difficultyLevel,
      targetValue: routine.targetValue,
      completedAt: ts,
    });

    expHistory.push({
      id: `exp_champ_${expSeq}`,
      routineId: routine.id,
      date,
      type: earnType,
      amount: earnAmount,
      balanceAfter: balance,
      reason: `${routine.title} 실천 완료`,
      timestamp: ts,
    });
  }
}

const userProfile = {
  id: 'current_user_profile',
  totalExp: balance,
  selectedTitleId: 'self_care_expert',
  unlockedTitleIds: [...ALL_TITLE_IDS],
  createdAt: profileCreated,
  updatedAt: '2026-11-28T12:00:00.000Z',
};

const userRoutineTemplates = [
  {
    templateId: 'user_tpl_champ_morning',
    title: '아침 루틴 세트',
    description: '걷기 + 일기',
    iconName: 'sun',
    category: 'EXERCISE',
    difficultyLevel: 1,
    targetType: 'TIME',
    targetValue: 20,
    targetUnit: '분',
    frequencyType: 'DAILY',
    targetDaysOfWeek: [1, 2, 3, 4, 5],
    createdAt: profileCreated,
    updatedAt: '2026-10-01T09:00:00.000Z',
  },
];

const snapshot = {
  schemaVersion: 4,
  routines,
  records,
  expHistory,
  userProfile,
  customHolidays: [],
  userRoutineTemplates,
  routineDayDifficulties: [],
  routineDayOrders: [],
  dailyReflections: [],
};

mkdirSync(dirname(OUT), { recursive: true });
const formattedSnapshot = await prettier.format(JSON.stringify(snapshot, null, 2), {
  filepath: OUT,
  parser: 'json',
});
writeFileSync(OUT, formattedSnapshot, 'utf8');

const completedDays = new Set(records.map(r => r.date)).size;
console.log(`Wrote ${OUT}`);
console.log(`records: ${records.length}, unique days: ${completedDays}, totalExp: ${balance}`);
