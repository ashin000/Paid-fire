package io.ashin000.lastshore.kumari;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.webkit.JavascriptInterface;
import java.io.IOException;
import android.app.AlertDialog;
import android.graphics.Color;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;

@SuppressWarnings("deprecation")
public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://last-shore.ashinravindran4.workers.dev";
    private static final String ASSETS = ORIGIN + "/bundle/";

    public final class Invite {
        @JavascriptInterface public void share(String code) {
            if (code == null || !code.matches("[A-HJ-NP-Z2-9]{6}")) return;
            runOnUiThread(() -> {
                Intent invite = new Intent(Intent.ACTION_SEND);
                invite.setType("text/plain");
                invite.putExtra(Intent.EXTRA_TEXT, "Join my Last Shore room · " + code + "\n" + ORIGIN + "/?room=" + code);
                startActivity(Intent.createChooser(invite, "Invite friends"));
            });
        }
        @JavascriptInterface public void copy(String code) {
            if (code == null || !code.matches("[A-HJ-NP-Z2-9]{6}")) return;
            runOnUiThread(() -> {
                ClipboardManager clipboard = getSystemService(ClipboardManager.class);
                if (clipboard != null) clipboard.setPrimaryClip(ClipData.newPlainText("Last Shore", ORIGIN + "/?room=" + code));
            });
        }
    }
    private WebView game;
    private boolean handlingBack;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        fullscreen();
        if (Build.VERSION.SDK_INT >= 33) {
            ModernBack.register(this);
        }
        startGame();
    }

    private static class ModernBack {
        static void register(final MainActivity activity) {
            activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, activity::back);
        }
    }

    private void startGame() {
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(7,23,35));
        game.setHorizontalScrollBarEnabled(false);
        game.setVerticalScrollBarEnabled(false);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setLongClickable(false);
        game.setHapticFeedbackEnabled(false);
        game.setOnLongClickListener(v -> true);
        game.setKeepScreenOn(true);
        WebSettings s = game.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setBlockNetworkLoads(false);
        game.addJavascriptInterface(new Invite(), "ShoreInvite");
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        game.setWebChromeClient(new WebChromeClient());
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String target = request.getUrl().toString();
                // Executable content always comes from the signed APK.
                if (target.startsWith(ASSETS)) {
                    String name = target.substring(ASSETS.length());
                    if (name.matches("[a-zA-Z0-9_-]+[.](html|css|js|png|jpg|svg|txt)")) {
                        String type = name.endsWith(".jpg") ? "image/jpeg" : name.endsWith(".png") ? "image/png" : name.endsWith(".svg") ? "image/svg+xml" :
                            name.endsWith(".js") ? "text/javascript" : name.endsWith(".css") ? "text/css" :
                            name.endsWith(".html") ? "text/html" : "text/plain";
                        try {
                            return new WebResourceResponse(type, type.startsWith("image/") ? null : "UTF-8", getAssets().open(name));
                        } catch (IOException missing) { /* Block network fallback. */ }
                    }
                }
                return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view == game && !isFinishing()) {
                    setContentView(new View(MainActivity.this));
                    game = null;
                    view.destroy();
                    new AlertDialog.Builder(MainActivity.this)
                        .setTitle("Last Shore")
                        .setMessage("Android stopped the game screen. Return to the lobby and try Performance mode in Settings.")
                        .setPositiveButton("Restart", (dialog, which) -> startGame())
                        .setNegativeButton("Exit", (dialog, which) -> finish())
                        .setCancelable(false).show();
                }
                return true;
            }
        });
        setContentView(game);
        game.requestFocus();
        game.loadUrl(ASSETS + "index.html");
    }

    private void fullscreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getDecorView().getWindowInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_FULLSCREEN |
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) fullscreen();
    }

    @Override protected void onPause() {
        if (game != null) {
            game.evaluateJavascript("window.lastShorePause && window.lastShorePause()", null);
            game.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        fullscreen();
        if (game != null) game.onResume();
    }

    @Override public void onBackPressed() { back(); }

    private void back() {
        if (handlingBack) return;
        if (game == null) { finish(); return; }
        handlingBack = true;
        game.evaluateJavascript("window.lastShoreBack && window.lastShoreBack()", response -> {
            handlingBack = false;
            if (!"true".equals(response) && !isFinishing()) finish();
        });
    }

    @Override protected void onDestroy() {
        if (game != null) {
            setContentView(new View(this));
            game.stopLoading();
            game.destroy();
            game = null;
        }
        super.onDestroy();
    }
}
