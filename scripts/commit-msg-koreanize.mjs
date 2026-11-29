/**
 * git filter-branch --msg-filter 에서 stdin으로 받은 커밋 메시지를 한글화.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const mapPath = join(dir, 'commit-messages-ko-map.json');
const {
  byFullMessage = {},
  bySubject = {},
  bySubjectFull = {},
} = JSON.parse(readFileSync(mapPath, 'utf8'));

const chunks = [];
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => chunks.push(c));
process.stdin.on('end', () => {
  const raw = chunks.join('');
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const trimmed = normalized.trimEnd();
  const subject = trimmed.split('\n')[0]?.trim() ?? '';

  let out =
    byFullMessage[trimmed] ??
    byFullMessage[normalized] ??
    bySubjectFull[subject] ??
    bySubject[subject];

  if (!out) {
    out = translateByPattern(subject) ?? trimmed;
  }

  process.stdout.write(out.endsWith('\n') ? out : `${out}\n`);
});

function translateByPattern(subject) {
  if (/^Merge branch 'main' of /i.test(subject)) {
    return '병합: origin/main 동기화';
  }
  if (subject === 'Update routine challenger data') {
    return 'chore: 루틴 챌린저 데이터 갱신';
  }
  if (subject === 'first commit') {
    return '초기 커밋';
  }
  return null;
}