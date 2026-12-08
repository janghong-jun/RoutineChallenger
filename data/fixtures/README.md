# 스냅샷 픽스처

## `all-titles-champion.snapshot.json`

- **용도:** 모든 타이틀을 획득한 고EXP 데모 데이터 (앱 **데이터 가져오기** JSON)
- **내용:** 스키마 4, 카테고리별 루틴 4개, 약 100일 실천 기록, EXP 5,000+, 모든 `unlockedTitleIds`, 대표 타이틀 `self_care_expert`. 날짜별 계획·순서와 하루 소감은 빈 배열로 시작한다.
- **재생성:** 루트에서 `node scripts/generate-champion-snapshot.mjs`

가져오기 전 IndexedDB가 비어 있거나 기존 데이터 덮어쓰기 확인이 필요합니다.
