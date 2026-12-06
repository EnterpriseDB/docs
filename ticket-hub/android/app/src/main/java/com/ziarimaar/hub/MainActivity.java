package com.ziarimaar.hub;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.view.Gravity;
import android.view.View;
import android.content.SharedPreferences;
import android.webkit.CookieManager;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.security.crypto.EncryptedSharedPreferences;
import androidx.security.crypto.MasterKeys;
import org.json.JSONObject;
import android.webkit.GeolocationPermissions;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * Ziar Imaar Hub for Android: the standalone website, shipped inside the app.
 * Pages load from https://appassets.androidplatform.net/assets/www/ (files in the APK), data comes
 * from the hub's Supabase database. Links to WhatsApp, phone, email, maps and other sites open in
 * their own apps. Files the hub saves (PDFs, Excel, backups) go to the phone's Downloads folder.
 */
public class MainActivity extends AppCompatActivity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/www/index.html";

    private WebView web;
    private SwipeRefreshLayout swipe;
    private TextView offlineBar;
    private volatile boolean atTop = true;
    private int noteId = 100;
    private GeolocationPermissions.Callback geoCallback;
    private String geoOrigin;
    private ValueCallback<Uri[]> pendingFiles;
    private ActivityResultLauncher<Intent> pickFiles;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0A1F4D"));

        // layout: a small "no internet" bar above the page; pull down on the page to refresh
        offlineBar = new TextView(this);
        offlineBar.setText("No internet. Your changes are kept on this phone and sent when you are back online.");
        offlineBar.setTextColor(Color.WHITE);
        offlineBar.setBackgroundColor(Color.parseColor("#B42318"));
        offlineBar.setGravity(Gravity.CENTER);
        offlineBar.setPadding(24, 14, 24, 14);
        offlineBar.setTextSize(13);
        offlineBar.setVisibility(View.GONE);
        swipe = new SwipeRefreshLayout(this);
        swipe.addView(web);
        swipe.setColorSchemeColors(Color.parseColor("#0A1F4D"));
        swipe.setOnChildScrollUpCallback((parent, child) -> !atTop || web.getScrollY() > 0);
        swipe.setOnRefreshListener(() -> { web.reload(); swipe.postDelayed(() -> swipe.setRefreshing(false), 1500); });
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.addView(offlineBar, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        root.addView(swipe, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));
        setContentView(root);
        watchNetwork();
        createChannel();
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7);
        }

        pickFiles = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            if (pendingFiles == null) return;
            Uri[] uris = null;
            Intent data = result.getData();
            if (result.getResultCode() == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int n = data.getClipData().getItemCount();
                    uris = new Uri[n];
                    for (int i = 0; i < n; i++) uris[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    uris = new Uri[]{data.getData()};
                }
            }
            pendingFiles.onReceiveValue(uris);
            pendingFiles = null;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportMultipleWindows(false);   // window.open(...) arrives in shouldOverrideUrlLoading
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setUserAgentString(s.getUserAgentString() + " ZiarImaarHubApp/1");

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                swipe.setRefreshing(false);
                // tell the app whether the page is scrolled to the top (pull to refresh only works at the top)
                view.evaluateJavascript("(function(){if(window.__ziTopHook)return;window.__ziTopHook=1;var last=null;"
                        + "function top(){var el=last||document.scrollingElement;return !el||el.scrollTop<=0;}"
                        + "document.addEventListener('scroll',function(e){last=e.target===document?document.scrollingElement:e.target;"
                        + "try{ZiarAndroid.setAtTop(top());}catch(x){}},true);})();", null);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return false;
                openOutside(u);
                return true;
            }
        });

        s.setGeolocationEnabled(true);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                // location is only used to stamp photos and signatures with the site position
                if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                        || ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    callback.invoke(origin, true, false);
                } else {
                    geoCallback = callback; geoOrigin = origin;
                    ActivityCompat.requestPermissions(MainActivity.this, new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 8);
                }
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pendingFiles != null) pendingFiles.onReceiveValue(null);
                pendingFiles = callback;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                String[] types = params.getAcceptTypes();
                String type = "*/*";
                if (types != null && types.length == 1 && types[0] != null && types[0].contains("/")) type = types[0];
                pick.setType(type);
                if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                Intent chooser = Intent.createChooser(pick, "Choose a file");
                if (type.startsWith("image/") || "*/*".equals(type)) {
                    chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{new Intent(MediaStore.ACTION_IMAGE_CAPTURE)});
                }
                try {
                    pickFiles.launch(chooser);
                } catch (ActivityNotFoundException e) {
                    pendingFiles = null;
                    return false;
                }
                return true;
            }
        });

        web.addJavascriptInterface(new Bridge(), "ZiarAndroid");

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (web.canGoBack()) web.goBack();
                else finish();
            }
        });

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == 8 && geoCallback != null) {
            boolean ok = false;
            for (int r : results) if (r == PackageManager.PERMISSION_GRANTED) ok = true;
            geoCallback.invoke(geoOrigin, ok, false);
            geoCallback = null;
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();   // keep the sign-in when the phone closes the app
    }

    private void watchNetwork() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return;
        Network now = cm.getActiveNetwork();
        NetworkCapabilities caps = now == null ? null : cm.getNetworkCapabilities(now);
        setOffline(caps == null || !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET));
        cm.registerDefaultNetworkCallback(new ConnectivityManager.NetworkCallback() {
            @Override public void onAvailable(Network n) { setOffline(false); }
            @Override public void onLost(Network n) { setOffline(true); }
        });
    }

    private void setOffline(boolean off) {
        runOnUiThread(() -> offlineBar.setVisibility(off ? View.VISIBLE : View.GONE));
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel("hub", "Hub alerts", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("New tickets, visits ready for review, jobs and billing days");
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    private void openOutside(Uri u) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, u);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "No app on this phone can open this link.", Toast.LENGTH_LONG).show();
        }
    }

    // ---- fingerprint / face sign-in: the PIN is kept encrypted (Android Keystore) and only given back after a match
    private static final int BIO = BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.BIOMETRIC_WEAK;

    private SharedPreferences bioPrefs() throws Exception {
        String key = MasterKeys.getOrCreate(MasterKeys.AES256_GCM_SPEC);
        return EncryptedSharedPreferences.create("ziar_bio", key, this,
                EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
                EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM);
    }

    private void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    private void prompt(String title, String sub, Runnable onOk, String failMsg, boolean enrolling) {
        runOnUiThread(() -> {
            BiometricPrompt bp = new BiometricPrompt(this, ContextCompat.getMainExecutor(this), new BiometricPrompt.AuthenticationCallback() {
                @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { onOk.run(); }
                @Override public void onAuthenticationError(int code, CharSequence msg) {
                    if (enrolling) js("window.__ziBioEnrolled&&window.__ziBioEnrolled(false)");
                    else if (code != BiometricPrompt.ERROR_NEGATIVE_BUTTON && code != BiometricPrompt.ERROR_USER_CANCELED && code != BiometricPrompt.ERROR_CANCELED)
                        js("window.__ziBioFail&&window.__ziBioFail(" + JSONObject.quote(failMsg + " (" + msg + ")") + ")");
                }
            });
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(title).setSubtitle(sub).setNegativeButtonText(enrolling ? "Not now" : "Use PIN")
                    .setAllowedAuthenticators(BIO).build();
            try { bp.authenticate(info); } catch (Exception e) { if (enrolling) js("window.__ziBioEnrolled&&window.__ziBioEnrolled(false)"); }
        });
    }

    /** Called from the website: downloads, notifications, scroll position and fingerprint / face sign-in. */
    private class Bridge {
        @JavascriptInterface
        public boolean bioAvailable() {
            return BiometricManager.from(MainActivity.this).canAuthenticate(BIO) == BiometricManager.BIOMETRIC_SUCCESS;
        }

        @JavascriptInterface
        public boolean bioEnrolled(String uid) {
            try { return bioPrefs().contains("pin_" + uid); } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public void bioForget(String uid) {
            try { bioPrefs().edit().remove("pin_" + uid).apply(); } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void bioEnroll(String uid, String pin) {
            if (uid == null || pin == null || !pin.matches("\\d{6,8}")) return;
            prompt("Turn on fingerprint / face sign-in", "Next time you open the hub, use your fingerprint or face instead of the PIN", () -> {
                try { bioPrefs().edit().putString("pin_" + uid, pin).apply(); js("window.__ziBioEnrolled&&window.__ziBioEnrolled(true)"); }
                catch (Exception e) { js("window.__ziBioEnrolled&&window.__ziBioEnrolled(false)"); }
            }, "", true);
        }

        @JavascriptInterface
        public void bioUnlock(String uid) {
            prompt("Sign in to Ziar Imaar Hub", "Use your fingerprint or face", () -> {
                try {
                    String pin = bioPrefs().getString("pin_" + uid, null);
                    if (pin == null) { js("window.__ziBioFail&&window.__ziBioFail('Enter your PIN this time.')"); return; }
                    js("window.__ziBio&&window.__ziBio(" + JSONObject.quote(pin) + ")");
                } catch (Exception e) { js("window.__ziBioFail&&window.__ziBioFail('Enter your PIN this time.')"); }
            }, "Fingerprint / face did not work, enter your PIN", false);
        }

        @JavascriptInterface
        public void setAtTop(boolean top) { atTop = top; }

        @JavascriptInterface
        public void notify(String title, String body, String tag) {
            if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
            Intent open = new Intent(MainActivity.this, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(MainActivity.this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            NotificationCompat.Builder b = new NotificationCompat.Builder(MainActivity.this, "hub")
                    .setSmallIcon(R.mipmap.ic_launcher)
                    .setContentTitle(title)
                    .setContentText(body)
                    .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setAutoCancel(true)
                    .setContentIntent(pi);
            int id = tag == null || tag.isEmpty() ? noteId++ : tag.hashCode();
            try { NotificationManagerCompat.from(MainActivity.this).notify(id, b.build()); } catch (SecurityException ignored) { }
        }

        @JavascriptInterface
        public String saveFile(String name, String mime, String base64) {
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                String safe = name == null || name.trim().isEmpty() ? "download" : name.replaceAll("[\\\\/:*?\"<>|]", "_");
                String type = mime == null || mime.isEmpty() ? "application/octet-stream" : mime;
                Uri saved;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, type);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Ziar Imaar");
                    saved = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (saved == null) return "Could not create the file";
                    try (OutputStream o = getContentResolver().openOutputStream(saved)) {
                        if (o == null) return "Could not write the file";
                        o.write(bytes);
                    }
                } else {
                    File dir = new File(getExternalFilesDir(null), "Download");
                    if (!dir.exists() && !dir.mkdirs()) return "Could not create the folder";
                    File f = new File(dir, safe);
                    try (FileOutputStream o = new FileOutputStream(f)) { o.write(bytes); }
                    saved = FileProvider.getUriForFile(MainActivity.this, "com.ziarimaar.hub.files", f);
                }
                final Uri open = saved;
                final String label = safe;
                runOnUiThread(() -> {
                    Toast.makeText(MainActivity.this, "Saved to Downloads: " + label, Toast.LENGTH_LONG).show();
                    try {
                        Intent i = new Intent(Intent.ACTION_VIEW);
                        i.setDataAndType(open, type);
                        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(i);
                    } catch (ActivityNotFoundException ignored) {
                        // saved; no app to open it
                    }
                });
                return "ok";
            } catch (Exception e) {
                return "Could not save the file: " + e.getMessage();
            }
        }
    }
}
