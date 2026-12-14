package com.routinechallenger.app;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.webkit.WebView;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import androidx.activity.OnBackPressedCallback;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import android.util.Log;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends BridgeActivity {
  private static final long MIN_SPLASH_MS = 3_000L;
  private static final long MAX_SPLASH_MS = 12_000L;
  private static final long SPLASH_EXIT_FADE_MS = 450L;
  private static final String TAG = "RoutineChallenger";

  // 뒤로가기 종료 안내: 토스트가 떠 있는 동안(이 시간) 한 번 더 누르면 종료
  private static final long BACK_EXIT_TOAST_MS = 2_000L;
  private static final String BACK_EXIT_MESSAGE = "뒤로가기를 한 번 더 누르면 종료됩니다.";

  private int safeInsetTop;
  private int safeInsetBottom;
  private int safeInsetBottomTappable;
  private int safeInsetIme;
  private int safeInsetLeft;
  private int safeInsetRight;
  private volatile boolean activityDestroyed;

  @Override
  protected void onCreate(Bundle savedInstanceState) {
    long launchTime = System.currentTimeMillis();
    SplashScreen splashScreen = SplashScreen.installSplashScreen(this);
    AtomicBoolean keepSplash = new AtomicBoolean(true);
    splashScreen.setKeepOnScreenCondition(keepSplash::get);
    splashScreen.setOnExitAnimationListener(splashViewProvider -> {
      Runnable finish = splashViewProvider::remove;
      View splashView;
      try {
        splashView = splashViewProvider.getView();
      } catch (RuntimeException e) {
        Log.w(TAG, "Failed to get splash view; removing it without animation.", e);
        finish.run();
        return;
      }

      if (splashView != null) {
        splashView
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

    registerPlugin(NotificationSettingsPlugin.class);
    super.onCreate(savedInstanceState);

    getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
      private final Handler handler = new Handler(Looper.getMainLooper());
      private android.app.Dialog customPopup = null;
      private boolean exitArmed = false; // 토스트가 떠 있는 상태 = 다음 뒤로가기에서 종료
      private final Runnable disarm = () -> {
        exitArmed = false;
        dismissPopup();
      };

      @Override
      public void handleOnBackPressed() {
        // 토스트가 떠 있는 상태에서 한 번 더 누르면 바로 종료 (시간 비교 없이 상태로 판정)
        if (exitArmed) {
          handler.removeCallbacks(disarm);
          exitArmed = false;
          dismissPopup();
          setEnabled(false);
          finish();
          return;
        }

        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null) {
          showExitToast();
          return;
        }

        webView.evaluateJavascript(
          "(function(){try{if(typeof window.__rcNativeBack==='function'){return window.__rcNativeBack();}}catch(e){}return false;})()",
          value -> {
            if (activityDestroyed) {
              return;
            }
            if ("true".equals(value)) {
              handler.removeCallbacks(disarm);
              exitArmed = false;
              dismissPopup();
              return;
            }

            if (webView.canGoBack()) {
              handler.removeCallbacks(disarm);
              exitArmed = false;
              dismissPopup();
              webView.goBack();
              return;
            }

            showExitToast();
          }
        );
      }

      private void showExitToast() {
        exitArmed = true;
        handler.removeCallbacks(disarm);
        dismissPopup();

        android.widget.TextView textView = new android.widget.TextView(MainActivity.this);
        textView.setText(BACK_EXIT_MESSAGE);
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
          dialog.getWindow().setBackgroundDrawable(
            new android.graphics.drawable.ColorDrawable(android.graphics.Color.TRANSPARENT)
          );
          android.view.WindowManager.LayoutParams params = dialog.getWindow().getAttributes();
          params.gravity = android.view.Gravity.BOTTOM | android.view.Gravity.CENTER_HORIZONTAL;
          params.y = (int) (24 * getResources().getDisplayMetrics().density);
          dialog.getWindow().setAttributes(params);
          dialog.getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_DIM_BEHIND);

          // 포커스·터치를 받지 않아 뒤로가기가 Activity로 바로 전달됨
          dialog.getWindow().addFlags(
            android.view.WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
              | android.view.WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
          );
        }
        dialog.setCancelable(false);
        customPopup = dialog;
        customPopup.show();

        // TalkBack 사용자에게 안내 문구를 음성으로 알림 (포커스는 가져가지 않음)
        textView.announceForAccessibility(BACK_EXIT_MESSAGE);

        handler.postDelayed(disarm, BACK_EXIT_TOAST_MS);
      }

      private void dismissPopup() {
        if (customPopup != null && customPopup.isShowing()) {
          customPopup.dismiss();
        }
      }
    });

    // edge-to-edge: 하단(내비바·키보드)은 네이티브가 처리하고, 상단·좌우 insets만 WebView CSS 변수로 전달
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

    int appBg = ContextCompat.getColor(this, R.color.app_background);
    getWindow().getDecorView().setBackgroundColor(appBg);
    if (getBridge() != null && getBridge().getWebView() != null) {
      getBridge().getWebView().setBackgroundColor(appBg);
    }

    attachSafeAreaInsetForwarding();

    new Handler(Looper.getMainLooper()).postDelayed(() -> {
      if (keepSplash.get()) {
        Log.e(TAG, "WebView did not finish loading before the splash timeout.");
        keepSplash.set(false);
      }
    }, MAX_SPLASH_MS);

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

          @Override
          public void onReceivedError(
            WebView view,
            WebResourceRequest request,
            WebResourceError error
          ) {
            super.onReceivedError(view, request, error);
            if (request.isForMainFrame()) {
              Log.e(
                TAG,
                "Main WebView frame failed to load: " + request.getUrl() + " (" + error.getErrorCode() + ")"
              );
              long elapsedTime = System.currentTimeMillis() - launchTime;
              long remainingTime = Math.max(0L, MIN_SPLASH_MS - elapsedTime);
              new Handler(Looper.getMainLooper())
                .postDelayed(() -> keepSplash.set(false), remainingTime);
            }
          }

          @Override
          public void onReceivedHttpError(
            WebView view,
            WebResourceRequest request,
            android.webkit.WebResourceResponse response
          ) {
            super.onReceivedHttpError(view, request, response);
            if (request.isForMainFrame()) {
              Log.e(
                TAG,
                "Main WebView frame returned HTTP " + response.getStatusCode() + ": " + request.getUrl()
              );
            }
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

  @Override
  public void onDestroy() {
    activityDestroyed = true;
    super.onDestroy();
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

    if (activityDestroyed) {
      return;
    }

    webView.post(() -> {
      if (activityDestroyed) {
        return;
      }

      try {
        webView.evaluateJavascript(script, null);
      } catch (IllegalStateException e) {
        Log.w(TAG, "Skipping safe-area update because the WebView is no longer available.", e);
      }
    });
  }
}
