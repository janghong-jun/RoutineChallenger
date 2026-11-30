import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHolidayXml, registerHolidayYear, renderHolidayFile } from './sync-holidays.mjs';

const makeResponse = (
  items,
  totalCount = [...items.matchAll(/<item(?:\s[^>]*)?>/g)].length,
  resultCode = '00'
) =>
  `<response><header><resultCode>${resultCode}</resultCode><resultMsg>OK</resultMsg></header><body><items>${items}</items><totalCount>${totalCount}</totalCount></body></response>`;

test('parses official holidays and marks substitute holidays', () => {
  const newYearsDayXml = makeResponse(
    '<item><locdate>20280101</locdate><dateName>1월1일</dateName><isHoliday>Y</isHoliday></item>'
  );
  assert.deepEqual(parseHolidayXml(newYearsDayXml, 2028, 1), [
    { date: '2028-01-01', name: '신정', isSubstituted: false },
  ]);

  const xml = makeResponse(
    '<item><locdate>20280501</locdate><dateName>노동절</dateName><isHoliday>Y</isHoliday></item>' +
      '<item><locdate>20280502</locdate><dateName>대체공휴일 &amp; 공휴일</dateName><isHoliday>Y</isHoliday></item>' +
      '<item><locdate>20280503</locdate><dateName>일반일</dateName><isHoliday>N</isHoliday></item>'
  );

  assert.deepEqual(parseHolidayXml(xml, 2028, 5), [
    { date: '2028-05-01', name: '노동절', isSubstituted: false },
    { date: '2028-05-02', name: '대체공휴일 & 공휴일', isSubstituted: true },
  ]);
});

test('rejects API errors, inconsistent counts, and dates outside the requested month', () => {
  assert.throws(() => parseHolidayXml(makeResponse('', 0, '03'), 2028, 1), /API가/);
  assert.throws(
    () => parseHolidayXml(makeResponse('<item><locdate>20280101</locdate></item>', 2), 2028, 1),
    /항목 수/
  );
  assert.throws(
    () =>
      parseHolidayXml(
        makeResponse(
          '<item><locdate>20280201</locdate><dateName>신정</dateName><isHoliday>Y</isHoliday></item>'
        ),
        2028,
        1
      ),
    /요청한 연·월/
  );
});

test('renders a TypeScript year file and registers a new year in sorted order', () => {
  assert.equal(
    renderHolidayFile(2028, [{ date: '2028-05-01', name: '노동자의 날', isSubstituted: false }]),
    "import { Holiday } from '@routine-challenger/types';\n\nexport const HOLIDAYS_2028: Holiday[] = [\n  { date: '2028-05-01', name: '노동자의 날' },\n];\n"
  );

  const source = [
    "import { HOLIDAYS_2027 } from './2027';",
    '',
    'export const HOLIDAYS_BY_YEAR = {',
    '  2027: HOLIDAYS_2027,',
    '};',
    '',
    "export * from './2027';",
    '',
  ].join('\n');
  const registered = registerHolidayYear(source, 2028);

  assert.match(registered, /import \{ HOLIDAYS_2028 \} from '\.\/2028';/);
  assert.match(registered, /  2028: HOLIDAYS_2028,/);
  assert.match(registered, /export \* from '\.\/2028';/);
  assert.equal(registerHolidayYear(registered, 2028), registered);

  const windowsSource = source.replaceAll('\n', '\r\n');
  const windowsRegistered = registerHolidayYear(windowsSource, 2028);
  assert.ok(windowsRegistered.includes('\r\n'));
  assert.equal(windowsRegistered.replaceAll('\r\n', '').includes('\n'), false);
});
