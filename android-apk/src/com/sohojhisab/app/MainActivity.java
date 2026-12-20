package com.sohojhisab.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {

    // Matches the project's authorized Firebase Auth domain so signInWithCredential & IndexedDB persist natively.
    private static final String VIRTUAL_HOST = "yodeling-amphora-tg33w.firebaseapp.com";
    private static final String START_URL = "https://" + VIRTUAL_HOST + "/index.html";
    private static final String AUTH_BRIDGE_URL =
            "https://ais-pre-5udxxwuhwisqfcb4pjvbcf-1019442351466.asia-east1.run.app/";

    private static final String PREFS_AUTH = "sohoj_hisab_auth";
    private static final String KEY_STATE = "pending_state";
    private static final String KEY_EXPIRY = "pending_expiry";
    private static final long AUTH_STATE_TTL_MS = 5L * 60L * 1000L;

    private static final String EXTRA_CUSTOM_TABS_SESSION = "android.support.customtabs.extra.SESSION";
    private static final String EXTRA_CUSTOM_TABS_TOOLBAR_COLOR = "android.support.customtabs.extra.TOOLBAR_COLOR";

    private WebView webView;
    private boolean pageLoaded = false;
    private boolean awaitingBrowserAuth = false;
    private String pendingIdToken = null;
    private String pendingAccessToken = null;
    private String pendingAuthError = null;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#E8F1FA"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(false);

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new LocalAssetWebViewClient());

        setContentView(webView);
        handleAuthIntent(getIntent());
        webView.loadUrl(START_URL);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthIntent(intent);
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
        // If user closed the Chrome Custom Tab manually without returning via deep link, clear busy spinner.
        if (awaitingBrowserAuth && pendingIdToken == null && pendingAccessToken == null && pendingAuthError == null) {
            awaitingBrowserAuth = false;
            clearPendingAuthState();
            deliverAuthErrorToWeb("CANCELLED");
        }
    }

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        if (webView != null && level >= TRIM_MEMORY_MODERATE) {
            webView.clearCache(false);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.stopLoading();
            webView.removeJavascriptInterface("AndroidBridge");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private void handleAuthIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri data = intent.getData();
        if (!"sohojhisab".equalsIgnoreCase(data.getScheme())
                || !"auth-callback".equalsIgnoreCase(data.getHost())) {
            return;
        }

        awaitingBrowserAuth = false;
        Map<String, String> params = parseFragmentParams(data.getEncodedFragment());
        if ("1".equals(params.get("cancelled"))) {
            clearPendingAuthState();
            deliverAuthErrorToWeb("CANCELLED");
            return;
        }

        String returnedState = params.get("state");
        String idToken = params.get("id_token");
        String accessToken = params.get("access_token");

        if (!consumeAndValidateState(returnedState)) {
            deliverAuthErrorToWeb("INVALID_STATE");
            return;
        }

        if ((idToken == null || idToken.isEmpty()) && (accessToken == null || accessToken.isEmpty())) {
            deliverAuthErrorToWeb("MISSING_TOKEN");
            return;
        }

        pendingIdToken = idToken != null ? idToken : "";
        pendingAccessToken = accessToken != null ? accessToken : "";
        pendingAuthError = null;
        flushPendingAuthToWeb();
    }

    private Map<String, String> parseFragmentParams(String encodedFragment) {
        Map<String, String> out = new HashMap<>();
        if (encodedFragment == null || encodedFragment.isEmpty()) return out;
        String[] pairs = encodedFragment.split("&");
        for (String pair : pairs) {
            int idx = pair.indexOf('=');
            if (idx <= 0) continue;
            try {
                String k = URLDecoder.decode(pair.substring(0, idx), "UTF-8");
                String v = URLDecoder.decode(pair.substring(idx + 1), "UTF-8");
                out.put(k, v);
            } catch (Exception ignored) {
                // Ignore malformed fragment pairs
            }
        }
        return out;
    }

    private String createAndStoreAuthState() {
        byte[] bytes = new byte[24];
        new SecureRandom().nextBytes(bytes);
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format(Locale.US, "%02x", b & 0xff));
        }
        String state = sb.toString();
        SharedPreferences prefs = getSharedPreferences(PREFS_AUTH, MODE_PRIVATE);
        prefs.edit()
                .putString(KEY_STATE, state)
                .putLong(KEY_EXPIRY, System.currentTimeMillis() + AUTH_STATE_TTL_MS)
                .apply();
        return state;
    }

    private boolean consumeAndValidateState(String candidate) {
        SharedPreferences prefs = getSharedPreferences(PREFS_AUTH, MODE_PRIVATE);
        String expected = prefs.getString(KEY_STATE, null);
        long expiry = prefs.getLong(KEY_EXPIRY, 0L);
        clearPendingAuthState();

        if (expected == null || candidate == null || System.currentTimeMillis() > expiry) {
            return false;
        }
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                candidate.getBytes(StandardCharsets.UTF_8)
        );
    }

    private void clearPendingAuthState() {
        getSharedPreferences(PREFS_AUTH, MODE_PRIVATE)
                .edit()
                .remove(KEY_STATE)
                .remove(KEY_EXPIRY)
                .apply();
    }

    private void flushPendingAuthToWeb() {
        if (!pageLoaded || webView == null) return;
        if (pendingIdToken != null || pendingAccessToken != null) {
            final String idTok = pendingIdToken != null ? pendingIdToken : "";
            final String accTok = pendingAccessToken != null ? pendingAccessToken : "";
            pendingIdToken = null;
            pendingAccessToken = null;
            final String js = "if (window.__sohojHisabCompleteApkLogin) {"
                    + "window.__sohojHisabCompleteApkLogin(" + JSONObject.quote(idTok) + ", " + JSONObject.quote(accTok) + ");"
                    + "} else {"
                    + "window.__sohojHisabPendingApkAuth = { idToken: " + JSONObject.quote(idTok)
                    + ", accessToken: " + JSONObject.quote(accTok) + " };"
                    + "}";
            runOnUiThread(() -> {
                if (webView != null) {
                    webView.evaluateJavascript(js, null);
                }
            });
        } else if (pendingAuthError != null) {
            final String err = pendingAuthError;
            pendingAuthError = null;
            deliverAuthErrorToWeb(err);
        }
    }

    private void deliverAuthErrorToWeb(String reason) {
        if (!pageLoaded || webView == null) {
            pendingAuthError = reason;
            return;
        }
        final String js = "if (window.__sohojHisabApkLoginError) {"
                + "window.__sohojHisabApkLoginError(" + JSONObject.quote(reason) + ");"
                + "}";
        runOnUiThread(() -> {
            if (webView != null) {
                webView.evaluateJavascript(js, null);
            }
        });
    }

    private class LocalAssetWebViewClient extends WebViewClient {
        @Override
        public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            pageLoaded = true;
            flushPendingAuthToWeb();
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (request == null || request.getUrl() == null) {
                return null;
            }
            Uri uri = request.getUrl();
            String path = uri.getPath();
            if ("https".equalsIgnoreCase(uri.getScheme())
                    && VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())
                    && (path == null || !path.startsWith("/__/auth/"))) {
                return serveAsset(path);
            }
            return super.shouldInterceptRequest(view, request);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (request == null || request.getUrl() == null) {
                return false;
            }
            Uri uri = request.getUrl();
            if ("https".equalsIgnoreCase(uri.getScheme()) && VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                return false;
            }
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                startActivity(intent);
            } catch (Exception ignored) {
                // Ignore unresolvable external intents
            }
            return true;
        }

        private WebResourceResponse serveAsset(String rawPath) {
            String relPath = rawPath == null ? "" : rawPath;
            while (relPath.startsWith("/")) {
                relPath = relPath.substring(1);
            }
            if (relPath.isEmpty()) {
                relPath = "index.html";
            }
            if (relPath.contains("..")) {
                return notFoundResponse();
            }

            InputStream stream = null;
            try {
                stream = getAssets().open("www/" + relPath);
            } catch (IOException e) {
                if (!relPath.contains(".")) {
                    try {
                        relPath = "index.html";
                        stream = getAssets().open("www/index.html");
                    } catch (IOException ignored) {
                        return notFoundResponse();
                    }
                } else {
                    return notFoundResponse();
                }
            }

            String mime = guessMimeType(relPath);
            String encoding = isTextMime(mime) ? "UTF-8" : null;
            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "*");
            headers.put("Cache-Control", "no-cache");
            return new WebResourceResponse(mime, encoding, 200, "OK", headers, stream);
        }

        private WebResourceResponse notFoundResponse() {
            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "*");
            return new WebResourceResponse(
                    "text/plain",
                    "UTF-8",
                    404,
                    "Not Found",
                    headers,
                    new ByteArrayInputStream("Not Found".getBytes(StandardCharsets.UTF_8))
            );
        }

        private String guessMimeType(String path) {
            String lower = path.toLowerCase(Locale.US);
            if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
            if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
            if (lower.endsWith(".css")) return "text/css";
            if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".webp")) return "image/webp";
            if (lower.endsWith(".ico")) return "image/x-icon";
            if (lower.endsWith(".woff2")) return "font/woff2";
            if (lower.endsWith(".woff")) return "font/woff";
            if (lower.endsWith(".ttf")) return "font/ttf";
            return "application/octet-stream";
        }

        private boolean isTextMime(String mime) {
            return mime.startsWith("text/")
                    || mime.equals("application/javascript")
                    || mime.equals("application/json")
                    || mime.equals("image/svg+xml");
        }
    }

    private class AndroidBridge {
        @JavascriptInterface
        public boolean startGoogleLogin() {
            try {
                final String state = createAndStoreAuthState();
                final Uri authUri = Uri.parse(AUTH_BRIDGE_URL)
                        .buildUpon()
                        .appendQueryParameter("apk_auth", "1")
                        .appendQueryParameter("state", state)
                        .build();

                runOnUiThread(() -> {
                    try {
                        awaitingBrowserAuth = true;
                        Intent intent = new Intent(Intent.ACTION_VIEW, authUri);
                        Bundle extras = new Bundle();
                        extras.putBinder(EXTRA_CUSTOM_TABS_SESSION, null);
                        intent.putExtras(extras);
                        intent.putExtra(EXTRA_CUSTOM_TABS_TOOLBAR_COLOR, Color.parseColor("#006BE6"));
                        startActivity(intent);
                    } catch (Exception e) {
                        awaitingBrowserAuth = false;
                        clearPendingAuthState();
                        deliverAuthErrorToWeb("LAUNCH_FAILED");
                    }
                });
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean saveCsv(String rawFilename, String content) {
            if (content == null) return false;
            String safeName = (rawFilename == null || rawFilename.trim().isEmpty())
                    ? "sohoj_hisab_report.csv"
                    : rawFilename.replaceAll("[^a-zA-Z0-9._-]", "_");

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                try {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Downloads.MIME_TYPE, "text/csv");
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);

                    ContentResolver resolver = getContentResolver();
                    Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) return false;

                    try (OutputStream out = resolver.openOutputStream(uri)) {
                        if (out == null) return false;
                        out.write(content.getBytes(StandardCharsets.UTF_8));
                        out.flush();
                    }
                    return true;
                } catch (Exception e) {
                    return shareCsvFallback(safeName, content);
                }
            }
            return shareCsvFallback(safeName, content);
        }

        private boolean shareCsvFallback(String filename, String content) {
            try {
                runOnUiThread(() -> {
                    Intent sendIntent = new Intent(Intent.ACTION_SEND);
                    sendIntent.setType("text/plain");
                    sendIntent.putExtra(Intent.EXTRA_SUBJECT, filename);
                    sendIntent.putExtra(Intent.EXTRA_TEXT, content);
                    startActivity(Intent.createChooser(sendIntent, "CSV শেয়ার বা সেভ করুন"));
                });
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }
}
