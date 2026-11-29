# Routine Challenger — 프로젝트 리포트

최종 갱신: **2026-11-29**

## 진행 현황 요약

| Phase | 내용                                              | 상태                          |
| ----- | ------------------------------------------------- | ----------------------------- |
| 1     | 웹 개발 환경, 모노레포, 공통 타입·스토리지·상태   | 완료                          |
| 2     | 웹 UI, DateNavigator·DatePicker, 키보드 접근성    | 완료 (후속 UI 다듬기 지속)    |
| 3     | EXP 정산, 타이틀·공휴일, 중복 정산 방지·테스트    | 완료                          |
| 4     | 일일 마감·누락 복구, 미완료 루틴 안내(토스트)     | 완료                          |
| 5     | 기간별 통계, 연간 월별 달성률 차트, JSON 백업     | 완료                          |
| 6     | Vitest·Playwright E2E, 정적 빌드, GitHub Pages CI | 진행 중 (원격 배포 확인 대기) |
| 7     | Android(Expo WebView 스캐폴드만)                  | 웹 안정화 후 본 개발          |

## 산출물 맵 (참고)

| 영역                           | 경로                                                                 |
| ------------------------------ | -------------------------------------------------------------------- |
| 코어·테스트                    | `packages/core/`                                                     |
| 스토리지(IndexedDB v2, 템플릿) | `packages/storage/`                                                  |
| UI 토큰·아이콘·뱃지            | `packages/ui/`                                                       |
| 미완료 토스트                  | `apps/web/src/hooks/usePendingRoutineToast.ts`, `reminderPlanner.ts` |
| 날짜 피커                      | `apps/web/src/components/DateNavigator/`                             |
| 루틴 만들기 모달               | `apps/web/src/components/CreateRoutineModal/`                        |
| rem 스케일(좁은 뷰포트)        | `apps/web/src/app/globals.css`                                       |
| 디자인 토큰                    | `apps/web/src/styles/variables.scss`                                 |

---

## Day 01 — 2026-11-27 ~ 11-28

**기획·환경**

- 서비스 방향(EXP·타이틀·휴식일 정책) 정리
- pnpm + Turborepo 모노레포, TypeScript strict, ESLint/Prettier

**백엔드 없는 앱 골격**

- `@routine-challenger/types` · `data` · `core` · `storage`(IndexedDB) · `store`(RTK)
- Vitest 24건, Repository 패턴
- Next.js 대시보드 1차: 테마, 차트, 주간 스트릭, 루틴 체크, 모달, 타이틀 갤러리
- 정적 export·GitHub Actions(CI/Pages) 초안

**이슈**

- JSON BOM(PowerShell), pnpm esbuild allowlist

---

## Day 02 — 2026-11-28 전후

**디자인·UI 전면 개편**

- 중립 회색 + 잉크 버튼 + 초록 포인트 1색
- 이모지 → SVG `Icon`, 루틴 목록·통계·모달·바텀시트 스타일
- DateNavigator: 바텀시트/앵커 분리, 키보드 탐색·Escape·포커스 복귀
- KWCAG: `useModalAccessibility`, skip link, `:focus-visible`, `prefers-reduced-motion`

**이슈**

- 미디어쿼리 `rem` = UA 16px 기준 → 일부는 `px` 명시
- `apps/web` 단독 `pnpm dev` workspace 오류 가능(루트 실행 권장)
- 미사용 `page.module.css` 잔존

---

## Day 03 — 2026-11-29

### 기능·검증

**Phase 3 — 경험치**

- `expSettlement` 분리, RoutineCard 연동
- 중복 지급 방지, 취소 역정산·0 하한, 재완료 이력·대표 타이틀 보존 테스트

**Phase 4 — 마감·안내**

- `planDayCloseSettlements`, `koreaTime`
- 23:00 폴링/OS `Notification` 제거 → **첫 진입·새로고침 시 미완료 루틴 토스트**(3초, 닫기)
- `packages/core/src/reminderPlanner.ts` — 메시지·대상 루틴 목록만

**Phase 5 — 통계**

- `statsCalculator`, JSON import/export
- 연간 히트맵 → 월별 달성률 막대(무예정 달 구분), core 테스트 40건 수준

**Phase 6 — QA·배포**

- Playwright 스모크, CI `pnpm test`, 로컬 `next build` 성공
- GitHub Pages 실제 push 검증은 미확인

**Phase 7 준비**

- `apps/android` Expo WebView 쉘, SQLite 스텁, `docs/android-hybrid.md`

### UI·UX 후속 (Day 03 오후)

**DateNavigator / react-datepicker**

- 날짜 셀: 호버·포커스·선택 색 분리, 선택=초록, 오늘=숫자 아래 붉은 점(`dayLabel` 기준 `position`)
- 고정 `4.2rem` 제거 → 주 단위 flex·`aspect-ratio` 반응형
- 달력 열릴 때 `lockPageScroll()`(모달과 refcount 공유)
- 토큰: `--cal-day-gap`, `--cal-day-dot-size`, `--cal-day-dot-space`, `--radius-datepicker*`

**전역 타이포**

- `html` 62.5% (360px+), `max-width: 320 / 300 / 280px` 에서 비율 축소(주석에 px 환산)

**루틴 만들기 — 직접 만들기**

- IndexedDB `user_routine_templates`, export/import, 템플릿 탭(내 템플릿·추천)·편집·삭제
- 목표 형태 라벨(`TARGET_TYPE_METADATA`), 모달 a11y(`initialFocusRef`, 탭 키보드)
- **아이콘 피커**: 카테고리 색 그룹(운동→학습→자기관리→생활습관), 아이콘별 테마 색·의미 라벨(화면 표시)
- `ROUTINE_ICON_PICKER_GROUPS`, `getRoutineIconPickerLabel` (`packages/ui/src/Icon.tsx`)
- 그룹별 `iconPickerGrid` **가로 스크롤** (`nowrap`, `overflow-x: auto`)

### 미완·한계

- 웹 푸시/백그라운드 알림 없음(정책상 진입 시 토스트만)
- Phase 6: 원격 Pages 배포·E2E 확대는 추가 작업
- Android 본기능·SQLite·알림은 Phase 7 본격 착수 전

### 다음에 보면 좋은 것

- GitHub Pages 배포 한 번 확인
- 좁은 단말(280px)에서 모달·피커 실기 테스트
- REPORTS / `AGENTS.md`와 기능 추가 시 동기화
