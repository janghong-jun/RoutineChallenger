package com.routinechallenger.app;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends BridgeActivity {
    private static final long MIN_SPLASH_MS = 3_000L;
    private static final long SPLASH_EXIT_FADE_MS = 450L;

    private int safeInsetTop;
    private int safeInsetBottom;
    private int safeInsetBottomTappable;
    private int safeInsetIme;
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

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            private long backPressedTime = 0L;
            private android.app.Dialog customPopup = null;

            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    if (backPressedTime + 2000 > System.currentTimeMillis()) {
                        if (customPopup != null && customPopup.isShowing()) {
                            customPopup.dismiss();
                        }
                        setEnabled(false);
                        finish();
                    } else {
                        backPressedTime = System.currentTimeMillis();

                        if (customPopup != null && customPopup.isShowing()) {
                            customPopup.dismiss();
                        }

                        android.widget.TextView textView = new android.widget.TextView(MainActivity.this);
                        textView.setText("뒤로가기를 한 번 더 누르면 종료됩니다.");
                        textView.setTextColor(android.graphics.Color.WHITE);
                        textView.setPadding(48, 32, 48, 32);
                        textView.setTextSize(14f);

                        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
                        bg.setColor(android.graphics.Color.parseColor("#CC000000"));
                        bg.setCornerRadius(24f);
                        textView.setBackground(bg);

                        android.app.Dialog dialog = new android.app.Dialog(MainActivity.this);
                        dialog.requestWindowFeature(android.view.Window.FEATURE_NO_TITLE);
                        dialog.setContentView(textView);
                        if (dialog.getWindow() != null) {
                            dialog.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(android.graphics.Color.TRANSPARENT));
                            android.view.WindowManager.LayoutParams params = dialog.getWindow().getAttributes();
                            params.gravity = android.view.Gravity.BOTTOM | android.view.Gravity.CENTER_HORIZONTAL;
                            params.y = (int) (100 * getResources().getDisplayMetrics().density);
                            dialog.getWindow().setAttributes(params);
                            dialog.getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_DIM_BEHIND);
                        }
                        dialog.setCancelable(true);
                        customPopup = dialog;
                        customPopup.show();

                        new Handler(Looper.getMainLooper()).postDelayed(() -> {
                            if (customPopup != null && customPopup.isShowing()) {
                                customPopup.dismiss();
                            }
                        }, 2000L);
                    }
                }
            }
        });

        // edge-to-edge: 내비 바·제스처 영역(표시/숨김) insets를 WebView CSS 변수로 전달
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) {
            getWindow().setNavigationBarContrastEnforced(false);
        }

        WindowInsetsControllerCompat insetsController =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (insetsController != null) {
            insetsController.setAppearanceLightStatusBars(true);
            insetsController.setAppearanceLightNavigationBars(true);
        }

        int appBg = ContextCompat.getColor(this, R.color.status_bar); // 앱 배경색 리소스로 교체
        getWindow().getDecorView().setBackgroundColor(appBg);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(appBg);
        }

        attachSafeAreaInsetForwarding();

        // 웹뷰 로딩 완료 시점과 최소 3초 보장을 동기화하여 흰/검은 화면 깜빡임 방지
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().setWebViewClient(
                new BridgeWebViewClient(getBridge()) {
                    @Override
                    public void onPageFinished(WebView view, String url) {
                        super.onPageFinished(view, url);
                        pushSafeAreaCss(
                            view,
                            safeInsetTop,
                            safeInsetBottom,
                            safeInsetBottomTappable,
                            safeInsetIme,
                            safeInsetLeft,
                            safeInsetRight
                        );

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
                Insets safeDrawing = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                Insets navBars = windowInsets.getInsets(WindowInsetsCompat.Type.navigationBars());
                Insets tappable = windowInsets.getInsets(WindowInsetsCompat.Type.tappableElement());
                Insets imeInsets = windowInsets.getInsets(WindowInsetsCompat.Type.ime());

                // 하단: 네이티브가 처리 (내비바 또는 키보드 높이만큼 띄우고 색으로 채움)
                View content = findViewById(android.R.id.content);
                content.setBackgroundColor(ContextCompat.getColor(this, R.color.nav_bar_bg));
                content.setPadding(0, 0, 0, Math.max(navBars.bottom, imeInsets.bottom));

                // 상단/좌우만 웹으로 전달, 하단은 0 (이중 적용 방지)
                safeInsetTop = safeDrawing.top;
                safeInsetBottom = 0;
                safeInsetBottomTappable = tappable.bottom;
                safeInsetIme = 0;
                safeInsetLeft = safeDrawing.left;
                safeInsetRight = safeDrawing.right;

                if (getBridge() != null && getBridge().getWebView() != null) {
                    pushSafeAreaCss(
                        getBridge().getWebView(),
                        safeInsetTop,
                        safeInsetBottom,
                        safeInsetBottomTappable,
                        safeInsetIme,
                        safeInsetLeft,
                        safeInsetRight
                    );
                }
                return windowInsets;
            }
        );
        ViewCompat.requestApplyInsets(decor);
    }

    private void pushSafeAreaCss(
        WebView webView,
        int top,
        int bottom,
        int bottomTappable,
        int ime,
        int left,
        int right
    ) {
        float density = getResources().getDisplayMetrics().density;
        String navigationMode = bottomTappable > 0 ? "buttons" : "gesture";
        String script =
            String.format(
                Locale.US,
                "(function(){var r=document.documentElement;"
                    + "r.style.setProperty('--rc-inset-top','%.2fpx');"
                    + "r.style.setProperty('--rc-inset-bottom','%.2fpx');"
                    + "r.style.setProperty('--rc-inset-bottom-tappable','%.2fpx');"
                    + "r.style.setProperty('--rc-inset-ime','%.2fpx');"
                    + "r.style.setProperty('--rc-inset-left','%.2fpx');"
                    + "r.style.setProperty('--rc-inset-right','%.2fpx');"
                    + "r.dataset.navMode='%s';"
                    + "r.dataset.nativeApp='true';})();",
                top / density,
                bottom / density,
                bottomTappable / density,
                ime / density,
                left / density,
                right / density,
                navigationMode
            );

        webView.post(() -> webView.evaluateJavascript(script, null));
    }
}
