package com.routinechallenger.app;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends BridgeActivity {
    private static final long MIN_SPLASH_MS = 3_000L;
    private static final long SPLASH_EXIT_FADE_MS = 450L;

    private int safeInsetTop;
    private int safeInsetBottom;
    private int safeInsetLeft;
    private int safeInsetRight;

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

        super.onCreate(savedInstanceState);

        // edge-to-edge: 내비 바·제스처 영역(표시/숨김) insets를 WebView CSS 변수로 전달
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        int barColor = ContextCompat.getColor(this, R.color.status_bar);
        getWindow().setNavigationBarColor(barColor);
        getWindow().setStatusBarColor(barColor);

        WindowInsetsControllerCompat insetsController =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (insetsController != null) {
            insetsController.setAppearanceLightStatusBars(true);
            insetsController.setAppearanceLightNavigationBars(true);
        }

        attachSafeAreaInsetForwarding();

        // 웹뷰 로딩 완료 시점과 최소 3초 보장을 동기화하여 흰/검은 화면 깜빡임 방지
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.setWebViewClient(
                new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        super.onPageFinished(view, url);
                        pushSafeAreaCss(view, safeInsetTop, safeInsetBottom, safeInsetLeft, safeInsetRight);

                        long elapsedTime = System.currentTimeMillis() - launchTime;
                        long remainingTime = Math.max(0L, MIN_SPLASH_MS - elapsedTime);
                        new Handler(Looper.getMainLooper())
                            .postDelayed(() -> keepSplash.set(false), remainingTime);
                    }
                }
            );
        }
    }

    private void attachSafeAreaInsetForwarding() {
        View decor = getWindow().getDecorView();
        ViewCompat.setOnApplyWindowInsetsListener(
            decor,
            (v, windowInsets) -> {
                Insets systemBars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
                Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                int bottom = Math.max(systemBars.bottom, ime.bottom);
                safeInsetTop = systemBars.top;
                safeInsetBottom = bottom;
                safeInsetLeft = systemBars.left;
                safeInsetRight = systemBars.right;

                if (getBridge() != null && getBridge().getWebView() != null) {
                    pushSafeAreaCss(
                        getBridge().getWebView(),
                        safeInsetTop,
                        safeInsetBottom,
                        safeInsetLeft,
                        safeInsetRight
                    );
                }
                return windowInsets;
            }
        );
        ViewCompat.requestApplyInsets(decor);
    }

    private void pushSafeAreaCss(WebView webView, int top, int bottom, int left, int right) {
        String script =
            String.format(
                Locale.US,
                "(function(){var r=document.documentElement;"
                    + "r.style.setProperty('--rc-inset-top','%dpx');"
                    + "r.style.setProperty('--rc-inset-bottom','%dpx');"
                    + "r.style.setProperty('--rc-inset-left','%dpx');"
                    + "r.style.setProperty('--rc-inset-right','%dpx');"
                    + "r.dataset.nativeApp='true';})();",
                top,
                bottom,
                left,
                right
            );

        webView.post(() -> webView.evaluateJavascript(script, null));
    }
}
