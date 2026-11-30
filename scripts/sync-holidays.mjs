import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiEndpoint =
  'https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo';

function decodeXml(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, entity => {
      const normalized = entity.toLowerCase();
      const namedEntities = {
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&apos;': "'",
      };

      if (normalized in namedEntities) return namedEntities[normalized];
      const codePoint = normalized.startsWith('&#x')
        ? Number.parseInt(normalized.slice(3, -1), 16)
        : Number.parseInt(normalized.slice(2, -1), 10);
      if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
        throw new Error('공휴일 API 응답에 잘못된 XML 문자가 있습니다.');
      }
      return String.fromCodePoint(codePoint);
    });
}

function readXmlTag(source, tagName) {
  const match = source.match(new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)</${tagName}>`));
  return match ? decodeXml(match[1].trim()) : undefined;
}

export function parseHolidayXml(xml, year, month) {
  const response = xml.replace(/^\uFEFF/, '');
  const resultCode = readXmlTag(response, 'resultCode');
  if (resultCode !== '00') {
    const resultMessage = readXmlTag(response, 'resultMsg');
    throw new Error(
      `공휴일 API가 ${year}-${String(month).padStart(2, '0')} 응답에 오류를 반환했습니다 (${resultCode ?? '코드 없음'}${resultMessage ? `: ${resultMessage}` : ''}).`
    );
  }

  const totalCountValue = readXmlTag(response, 'totalCount');
  const totalCount = Number(totalCountValue);
  if (!Number.isInteger(totalCount) || totalCount < 0) {
    throw new Error('공휴일 API 응답의 totalCount가 올바르지 않습니다.');
  }

  const itemBlocks = [...response.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)].map(
    match => match[1]
  );
  if (itemBlocks.length !== totalCount) {
    throw new Error(
      `공휴일 API 응답 항목 수가 일치하지 않습니다 (${year}-${String(month).padStart(2, '0')}).`
    );
  }

  const holidayNamesByDate = new Map();
  for (const item of itemBlocks) {
    const dateValue = readXmlTag(item, 'locdate');
    const isHoliday = readXmlTag(item, 'isHoliday');
    if (isHoliday !== 'Y') continue;

    const dateMatch = /^(\d{4})(\d{2})(\d{2})$/.exec(dateValue ?? '');
    if (!dateMatch || Number(dateMatch[1]) !== year || Number(dateMatch[2]) !== month) {
      throw new Error('공휴일 API 응답에 요청한 연·월과 다른 날짜가 포함되어 있습니다.');
    }

    const apiName = readXmlTag(item, 'dateName');
    if (!apiName) {
      throw new Error(`공휴일 API 응답에 ${dateValue}의 명칭이 없습니다.`);
    }
    const name = apiName === '1월1일' ? '신정' : apiName;

    const date = `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
    const names = holidayNamesByDate.get(date) ?? [];
    if (!names.includes(name)) names.push(name);
    holidayNamesByDate.set(date, names);
  }

  return [...holidayNamesByDate.entries()].map(([date, names]) => ({
    date,
    name: names.join(' · '),
    isSubstituted: names.some(name => name.includes('대체공휴일')),
  }));
}

export function renderHolidayFile(year, holidays) {
  const items = holidays
    .toSorted((left, right) => left.date.localeCompare(right.date))
    .map(holiday => {
      const safeName = holiday.name.replaceAll('\\', '\\\\').replaceAll("'", "\\'");
      const substituted = holiday.isSubstituted ? ', isSubstituted: true' : '';
      return `  { date: '${holiday.date}', name: '${safeName}'${substituted} },`;
    });

  return [
    "import { Holiday } from '@routine-challenger/types';",
    '',
    `export const HOLIDAYS_${year}: Holiday[] = [`,
    ...items,
    '];',
    '',
  ].join('\n');
}

function insertSortedYearLine(source, line, pattern, year) {
  const lineEnding = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = source.split(/\r?\n/);
  const entries = lines.flatMap((value, index) => {
    const match = value.match(pattern);
    return match ? [{ index, year: Number(match[1]) }] : [];
  });

  if (entries.length === 0) {
    throw new Error('공휴일 연도 목록의 형식이 예상과 달라 자동 등록할 수 없습니다.');
  }
  if (entries.some(entry => entry.year === year)) return source;

  const nextEntry = entries.find(entry => entry.year > year);
  const insertAt = nextEntry?.index ?? entries[entries.length - 1].index + 1;
  lines.splice(insertAt, 0, line);
  return lines.join(lineEnding);
}

export function registerHolidayYear(source, year) {
  let updated = insertSortedYearLine(
    source,
    `import { HOLIDAYS_${year} } from './${year}';`,
    /^import \{ HOLIDAYS_(\d{4}) \} from '\.\/\d{4}';$/,
    year
  );
  updated = insertSortedYearLine(
    updated,
    `  ${year}: HOLIDAYS_${year},`,
    /^  (\d{4}): HOLIDAYS_\d{4},$/,
    year
  );
  return insertSortedYearLine(
    updated,
    `export * from './${year}';`,
    /^export \* from '\.\/(\d{4})';$/,
    year
  );
}

async function fetchHolidayMonth(serviceKey, year, month) {
  const url = new URL(apiEndpoint);
  url.search = new URLSearchParams({
    ServiceKey: serviceKey,
    solYear: String(year),
    solMonth: String(month).padStart(2, '0'),
    numOfRows: '100',
    pageNo: '1',
  });

  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) {
    throw new Error(
      `공휴일 API 호출 실패: HTTP ${response.status} (${year}-${String(month).padStart(2, '0')}).`
    );
  }

  return parseHolidayXml(await response.text(), year, month);
}

async function writeIfChanged(filePath, content) {
  let existing;
  try {
    existing = await readFile(filePath, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  if (existing === content) return false;
  await writeFile(filePath, content, 'utf8');
  return true;
}

async function main() {
  const yearArgument = process.argv[2];
  if (!/^\d{4}$/.test(yearArgument ?? '')) {
    throw new Error('사용법: pnpm holidays:sync <연도> (예: pnpm holidays:sync 2028)');
  }

  const year = Number(yearArgument);
  if (year < 2000 || year > 2099) {
    throw new Error('공휴일 데이터 연도는 2000년부터 2099년까지 지정할 수 있습니다.');
  }

  const serviceKey = process.env.KASI_SERVICE_KEY?.trim();
  if (!serviceKey) {
    throw new Error('.env.local에 data.go.kr Decoding 키를 KASI_SERVICE_KEY로 설정하세요.');
  }

  const holidays = [];
  for (let month = 1; month <= 12; month++) {
    holidays.push(...(await fetchHolidayMonth(serviceKey, year, month)));
  }
  if (holidays.length === 0) {
    throw new Error(`${year}년 공휴일 응답이 비어 있어 기존 파일을 변경하지 않았습니다.`);
  }

  const yearFilePath = path.join(rootDirectory, 'data', 'holidays', `${year}.ts`);
  const indexFilePath = path.join(rootDirectory, 'data', 'holidays', 'index.ts');
  const indexSource = await readFile(indexFilePath, 'utf8');
  const updatedIndex = registerHolidayYear(indexSource, year);
  const yearFileChanged = await writeIfChanged(yearFilePath, renderHolidayFile(year, holidays));
  const indexChanged = await writeIfChanged(indexFilePath, updatedIndex);

  console.log(
    `${year}년 공휴일 ${holidays.length}건을 ${yearFileChanged || indexChanged ? '갱신했습니다' : '확인했습니다'}. API 키는 출력하거나 파일에 저장하지 않았습니다.`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
