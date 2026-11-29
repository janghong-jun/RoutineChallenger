package com.routinechallenger.app;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.content.ContextCompat;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends BridgeActivity {
    private static final long MIN_SPLASH_MS = 3_000L;
    private static final long SPLASH_EXIT_FADE_MS = 450L;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        long launchTime = System.currentTimeMillis();
        SplashScreen splashScreen = SplashScreen.installSplashScreen(this);
        AtomicBoolean keepSplash = new AtomicBoolean(true);
        splashScreen.setKeepOnScreenCondition(keepSplash::get);
        splashScreen.setOnExitAnimationListener(splashViewProvider -> {
            View iconView = splashViewProvider.getIconView();
            Runnable finish = splashViewProvider::remove;
            if (iconView != null) {
                iconView
                    .animate()
                    .alpha(0f)
                    .setDuration(SPLASH_EXIT_FADE_MS)
                    .setInterpolator(new AccelerateDecelerateInterpolator())
                    .withEndAction(finish)
                    .start();
            } else {
                finish.run();
            }
        });

        // 상단 상태표시줄·하단 내비게이션(제스처) 영역에 WebView를 그리지 않음
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        super.onCreate(savedInstanceState);

        int barColor = ContextCompat.getColor(this, R.color.status_bar);
        getWindow().setNavigationBarColor(barColor);
        getWindow().setStatusBarColor(barColor);

        WindowInsetsControllerCompat insetsController =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (insetsController != null) {
            insetsController.setAppearanceLightStatusBars(true);
            insetsController.setAppearanceLightNavigationBars(true);
        }

        // 웹뷰 로딩 완료 시점과 최소 3초 보장을 동기화하여 흰/검은 화면 깜빡임 방지
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.setWebViewClient(new WebViewClient() {
                @Override
                public void onPageFinished(WebView view, String url) {
                    super.onPageFinished(view, url);
                    long elapsedTime = System.currentTimeMillis() - launchTime;
                    long remainingTime = Math.max(0L, MIN_SPLASH_MS - elapsedTime);

                    new Handler(Looper.getMainLooper()).postDelayed(() -> {
                        keepSplash.set(false);
                    }, remainingTime);
                }
            });
        }
    }
}
