/** 스크린리더용 날짜 문구 (ISO YYYY-MM-DD) */
export function formatDateLabelA11y(dateString: string): string {
  const [year, month, day] = dateString.split('-').map(Number);
  if (!year || !month || !day) {
    return dateString;
  }
  return `${year}년 ${month}월 ${day}일`;
}
