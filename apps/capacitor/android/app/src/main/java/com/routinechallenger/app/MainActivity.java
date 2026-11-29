package com.routinechallenger.app;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends BridgeActivity {
    private static final long MIN_SPLASH_MS = 3_000L;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splashScreen = SplashScreen.installSplashScreen(this);
        AtomicBoolean keepSplash = new AtomicBoolean(true);
        splashScreen.setKeepOnScreenCondition(keepSplash::get);
        new Handler(Looper.getMainLooper())
            .postDelayed(() -> keepSplash.set(false), MIN_SPLASH_MS);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        super.onCreate(savedInstanceState);
    }
}