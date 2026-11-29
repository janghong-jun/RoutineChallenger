/**
 * 현재 이력에서 영문 커밋 메시지를 추출해 byFullMessage 맵 후보를 출력 (검수 후 JSON에 반영)
 */
import { execSync } from 'node:child_process';

const log = execSync(
  'git log --format=%H%x00%B%x00 --reverse',
  { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
);

const englishHint =
  /^(feat|fix|docs|ci|refactor|chore|style|test|Merge|Update|Refactor|first commit)/i;

for (const block of log.split('\0\0').filter(Boolean)) {
  const [hash, ...bodyParts] = block.split('\0');
  const body = bodyParts.join('\0').trimEnd();
  if (!hash || !body) continue;
  const subject = body.split('\n')[0];
  const hasEnglish =
    englishHint.test(subject) &&
  !/[\u3131-\u318E\uAC00-\uD7A3]/.test(subject) ||
    subject === 'Update routine challenger data' ||
    subject === 'first commit' ||
    /^Merge branch/.test(subject) ||
    subject.startsWith('Refactor code');

  if (hasEnglish || subject.includes('DataModal') || subject.includes('implement period')) {
    console.log('---', hash.slice(0, 7), '---');
    console.log(body.slice(0, 200));
    console.log('');
  }
}