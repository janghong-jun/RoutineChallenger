package com.routinechallenger.app;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends BridgeActivity {
    private static final long MIN_SPLASH_MS = 3_000L; // 3초

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // 스플래시 화면 3초 유지
        SplashScreen splashScreen = SplashScreen.installSplashScreen(this);
        AtomicBoolean keepSplash = new AtomicBoolean(true);
        splashScreen.setKeepOnScreenCondition(keepSplash::get);

        new Handler(Looper.getMainLooper())
            .postDelayed(() -> keepSplash.set(false), MIN_SPLASH_MS);

        super.onCreate(savedInstanceState);

        // 상태표시줄 영역 회피를 위한 Edge-to-Edge 및 상단 인셋 패딩 설정
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        if (getBridge() != null && getBridge().getWebView() != null) {
            ViewCompat.setOnApplyWindowInsetsListener(getBridge().getWebView(), (v, windowInsets) -> {
                int statusBarHeight = windowInsets.getInsets(WindowInsetsCompat.Type.statusBars()).top;
                v.setPadding(v.getPaddingLeft(), statusBarHeight, v.getPaddingRight(), v.getPaddingBottom());
                return windowInsets;
            });
        }
    }
}
