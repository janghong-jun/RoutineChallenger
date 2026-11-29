import { test, expect } from '@playwright/test';

test('대시보드가 로드되고 기본 영역을 표시한다', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Routine Challenger', level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: '날짜 선택', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: '루틴 목록' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '성장 지표' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '기간별 통계' })).toBeVisible();
});

test('헤더 데이터·테마 액션 버튼을 표시한다', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('button', { name: 'JSON 데이터 관리 열기' })).toBeVisible();
  await expect(page.getByRole('button', { name: '다크 모드로 전환' })).toBeVisible();
});
