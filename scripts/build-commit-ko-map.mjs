import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { KO_BY_HASH } from './commit-msg-ko-by-hash.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
const log = execSync('git log main --format=%H%x00%B%x00', {
  encoding: 'utf8',
  maxBuffer: 32 * 1024 * 1024,
});

const byFullMessage = {};
const bySubject = {};

for (const block of log.split('\0\0').filter(Boolean)) {
  const [hash, ...rest] = block.split('\0');
  const body = rest.join('\0');
  if (!hash || body === undefined) continue;

  const short = hash.slice(0, 7);
  const ko = KO_BY_HASH[short];
  if (!ko) continue;

  const normalized = body.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const trimmed = normalized.trimEnd();
  byFullMessage[trimmed] = ko;
  byFullMessage[normalized] = ko;
  const subject = trimmed.split('\n')[0]?.trim();
  if (subject) bySubject[subject] = ko;
}

bySubject['Update routine challenger data'] = 'chore: 루틴 챌린저 데이터 갱신';
bySubject['first commit'] = '초기 커밋';

const out = { byFullMessage, bySubject };
writeFileSync(
  join(dir, 'commit-messages-ko-map.json'),
  JSON.stringify(out, null, 2),
  'utf8',
);
console.log('Wrote commit-messages-ko-map.json');
console.log('Mapped commits:', Object.keys(KO_BY_HASH).length);