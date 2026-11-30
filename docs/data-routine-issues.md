# 데이터·루틴 스케줄 이슈 정리

최종 갱신: **2026-11-30**

Routine Challenger에서 **오늘·미래 날짜에 루틴이 안 보이거나**, **직접 만든 루틴이 내 템플릿에 없던** 경우의 원인·대응·운영 안내다.

## 증상

| 증상           | 사용자 관점                                                                   |
| -------------- | ----------------------------------------------------------------------------- |
| 오늘·이후 날짜 | DateNavigator에서 해당 일자를 골라도 루틴 목록이 비어 있음 (과거 날짜만 보임) |
| 직접 추가 탭   | 루틴 추가 → 직접 만들기 / 내 템플릿 목록에, 이미 등록해 둔 커스텀 루틴이 없음 |

통계·누적 실천일은 그대로인데 **당일 스케줄만 비는** 패턴이 전형적이다.

## 원인

### 1. ACTIVE 루틴에 과거 `endDate`가 남아 있음

스케줄 판정은 `packages/core/src/routineScheduler.ts`의 `isRoutineScheduledForDate`를 따른다.

- 루틴 상태가 `ACTIVE`가 아니면 제외
- `startDate`보다 이전이면 제외
- **`endDate`가 있고, 조회 날짜가 `endDate`보다 크면 제외** (`dateString > routine.endDate`)

데모·백업 JSON(`data/routine-challenger.json`, 사용자 내보내기 등)에 **상태는 ACTIVE인데 `endDate`가 어제(예: `2026-11-29`)로만 박혀 있는** 경우, **오늘(`2026-11-30`)부터는 스케줄 대상에서 빠진다.**  
종료일을 “그날까지만 하기”로 의도한 것이 아니라, 스냅샷 시점 데모용으로 넣었을 때 이 증상이 난다.

### 2. `userRoutineTemplates`가 비어 있음

직접 추가 탭은 IndexedDB의 **`userRoutineTemplates`** 를 읽는다. 루틴 본체는 `routines`에만 있고 템플릿 배열이 비어 있으면:

- 메인 화면에는 (종료일 문제만 없다면) 루틴 카드가 있을 수 있음
- **재등록용 내 템플릿**에는 같은 설정이 안 보임

가져오기만 했거나, 예전에 템플릿 저장 없이 커스텀을 만든 경우에 해당한다.

## 구현 대응

공통 로직: `packages/core/src/routineMaintenance.ts`

| 함수                              | 역할                                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| `reopenActiveRoutinesPastEndDate` | `ACTIVE`이고 `endDate < 오늘(한국)`이면 `endDate` 제거 → 오늘·이후 다시 스케줄            |
| `backfillUserRoutineTemplates`    | `DELETED`가 아닌 루틴 중, 제목·카테고리·목표 키로 템플릿에 없는 항목을 내 템플릿으로 추가 |
| `normalizeAppDataSnapshot`        | 위 두 가지를 스냅샷 전체에 적용 (가져오기·초기 시드용)                                    |

**호출 시점**

| 경로                        | 파일                                                                                                  |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| 앱 기동·IndexedDB 로드 직후 | `apps/web/src/providers/StoreProvider.tsx` (보정 후 DB·Redux 반영)                                    |
| JSON 가져오기               | `apps/web/src/components/DataModal/DataModal.tsx`                                                     |
| 커스텀 루틴 생성            | `apps/web/src/components/CreateRoutineModal/CreateRoutineModal.tsx` — 생성 시 **항상** 내 템플릿 저장 |

**검증:** `packages/core/test/core.test.ts` — `routineMaintenance` describe.

## 사용자·운영 안내

1. **웹을 새로고침** — 기동 시 자동 보정이 IndexedDB에 저장된다.
2. 보정이 안 되면 **데이터 → JSON 가져오기**로 같은 백업을 다시 넣는다 (`normalizeAppDataSnapshot` 적용).
3. 백업 파일을 볼 때: `routines[].endDate`가 모두 어제이고 `status: "ACTIVE"`이면 이 이슈와 동일 패턴이다.

## 설계 메모

- **의도된 종료:** 사용자가 루틴을 중단·종료하며 넣은 `endDate`는 그대로 존중한다. 자동 해제는 **`ACTIVE` + 종료일이 오늘보다 과거**인 경우만 (데모·잘못된 스냅샷 복구용).
- **스케줄 규칙 변경 없음:** 미래일 미리 “완료” 차단 등 기존 정책은 `routineScheduler`·UI 그대로.
- 시드 JSON의 데모 `endDate`는 로드 시 보정되지만, 새 스냅샷 작성 시 **ACTIVE 루틴에 불필요한 `endDate`를 넣지 않는 것**을 권장한다.

## 관련 문서

- [`REPORTS.md`](../REPORTS.md) — 2026-11-30 (루틴 스케줄·내 템플릿)
- [`AGENTS.md`](../AGENTS.md) — 루틴·데이터 저장 정책
