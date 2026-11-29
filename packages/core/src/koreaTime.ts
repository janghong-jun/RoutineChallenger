/**
 * 대한민국 시간대(Asia/Seoul) 기준 날짜·시각 계산.
 * 한국은 서머타임이 없어 YYYY-MM-DD 경계가 UTC 달력 이동과 맞는다.
 */
export function getKoreaTodayDateString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find(part => part.type === 'year')?.value;
  const month = parts.find(part => part.type === 'month')?.value;
  const day = parts.find(part => part.type === 'day')?.value;

  if (!year || !month || !day) {
    return '';
  }

  return `${year}-${month}-${day}`;
}

export function getKoreaTimeParts(now: Date = new Date()): {
  date: string;
  hour: number;
  minute: number;
} {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const read = (type: string) => parts.find(part => part.type === type)?.value;

  const year = read('year');
  const month = read('month');
  const day = read('day');
  const hour = Number(read('hour') ?? '0');
  const minute = Number(read('minute') ?? '0');

  return {
    date: year && month && day ? `${year}-${month}-${day}` : getKoreaTodayDateString(now),
    hour,
    minute,
  };
}

export function shiftDateString(dateString: string, daysDelta: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) return getKoreaTodayDateString();

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(date.getTime())) return getKoreaTodayDateString();

  date.setUTCDate(date.getUTCDate() + daysDelta);
  return date.toISOString().slice(0, 10);
}
