#!/usr/bin/env node
/**
 * next export(out) HTML에서 TalkBack이 읽는 빈 hidden 스트리밍 셸을 제거한다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'apps', 'web', 'out');

/** @type {Array<[RegExp, string]>} */
const replacements = [
  [/<div hidden=""><!--\$--><!--\/\$--><\/div>/g, ''],
  [/<!--\$--><!--\/\$-->/g, ''],
  [/<!--\$!--><template data-dgst=""><\/template><!--\/\$-->/g, ''],
];

function stripFile(filePath) {
  const before = fs.readFileSync(filePath, 'utf8');
  let next = before;
  for (const [pattern, replacement] of replacements) {
    next = next.replace(pattern, replacement);
  }
  if (next !== before) {
    fs.writeFileSync(filePath, next, 'utf8');
    return true;
  }
  return false;
}

function walkHtml(dir) {
  if (!fs.existsSync(dir)) {
    console.warn(`strip-next-streaming-markers: out 없음 (${dir}) — 건너뜀`);
    return 0;
  }
  let count = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      count += walkHtml(full);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      if (stripFile(full)) {
        count += 1;
        console.log(`strip-next-streaming-markers: ${path.relative(root, full)}`);
      }
    }
  }
  return count;
}

const changed = walkHtml(outDir);
console.log(`strip-next-streaming-markers: ${changed}개 HTML 파일 정리`);
