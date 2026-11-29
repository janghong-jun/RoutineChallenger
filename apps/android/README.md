# Routine Challenger — React Native (Expo)

이 폴더는 **Android Studio 자바/코틀린 앱이 아니라** React Native + Expo 앱입니다.

```text
apps/android/
  App.tsx              # RN 진입점
  src/WebAppShell.tsx  # WebView 하이브리드
  metro.config.js      # 모노레포 연동
```

**실행 (Android Studio 불필요):**

1. `apps/android/.env`에 `EXPO_PUBLIC_WEB_APP_URL` (HTTPS 권장)
2. 루트에서 `pnpm dev:android` (일상 개발은 `pnpm dev` = 웹만)
3. 폰 **Expo Go**로 QR 스캔

자세한 절차: [docs/android-hybrid.md](../../docs/android-hybrid.md)
