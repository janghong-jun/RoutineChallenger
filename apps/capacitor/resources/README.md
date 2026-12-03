# Capacitor 브랜드 리소스

웹 헤더 로고(진행 링 + 체크)와 동일한 디자인입니다.

- 벡터: `android/app/src/main/res/drawable/rc_brand_mark.xml`
- 런처·스플래시 재생성(PNG): 저장소 루트에서  
  `powershell -ExecutionPolicy Bypass -File scripts\rasterize-capacitor-icons.ps1`
- APK 반영: Android Studio에서 `apps/capacitor/android` 프로젝트를 열고 **Build → Build APK(s)** 실행

색상: 배경 `#F5F6F8`, 포인트 `#0D9668`, 링 `#D5D9E0`, 체크 `#101418`

## 스플래시 애니메이션 미리보기 (APK 빌드 전)

브라우저에서 `splash-preview.html`을 열면 **AVD와 같은 순서**(호 그리기 → 체크 → 페이드)를 볼 수 있습니다.

```text
apps/capacitor/resources/splash-preview.html
```

PowerShell: `Invoke-Item .\apps\capacitor\resources\splash-preview.html`

실기 확인: Android Studio에서 APK를 빌드해 설치·실행합니다. 중앙 아이콘은 **288dp 슬롯 안 108dp** 그래픽, 하단 이름은 **200×80dp** 브랜딩 캔버스 안 작은 워드마크(API 31+).

워드마크 벡터 재생성(Windows, Segoe UI → path):

```text
python scripts/generate-splash-branding-wordmark.py
```
