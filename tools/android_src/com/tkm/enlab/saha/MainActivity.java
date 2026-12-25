package com.tkm.enlab.saha;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Iterator;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

public class MainActivity extends Activity {
    private static final String DB_FILENAME = "enlab_offline_db_v3_clean.json";
    private static final String DB_BACKUP_FILENAME = "enlab_offline_db_v3_clean.json.bak";
    private static final String DIAG_LOG_FILENAME = "enlab_error_log.jsonl";
    private static final String DIAG_TXT_FILENAME = "hata_kayitlari.txt";
    private static final String PREF_DIAG_TXT_URI = "diag_txt_uri";
    private static final long MAX_DIAG_LOG_BYTES = 256 * 1024;
    private static final long MAX_DIAG_TXT_BYTES = 512 * 1024;
    private static final String DIAG_TXT_HEADER = "=== Hizli Rapor - Hata Kayitlari ===\n";
    private static final int FILE_CHOOSER_RESULT_CODE = 1001;
    private static final String PREFS_UI = "enlab_ui_prefs";
    private static final String PREF_UI_THEME = "ui_theme";
    private static final int COLOR_LIGHT_BAR = Color.parseColor("#ffffff");
    private static final int COLOR_DARK_BAR = Color.parseColor("#0f172a");

    private final ExecutorService dbWriteExecutor = Executors.newSingleThreadExecutor();
    private final ExecutorService netExecutor = Executors.newCachedThreadPool();
    private final AtomicReference<String> pendingDbWrite = new AtomicReference<>(null);
    private volatile boolean lastDbWriteOk = true;

    private ValueCallback<Uri[]> filePathCallback;
    private Uri pendingCameraUri;
    private FrameLayout rootLayout;
    private WebView webView;
    private String currentTheme = "light";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            SharedPreferences prefs = getSharedPreferences(PREFS_UI, MODE_PRIVATE);
            String saved = prefs.getString(PREF_UI_THEME, "light");
            currentTheme = "dark".equalsIgnoreCase(saved) ? "dark" : "light";
        } catch (Exception ignored) {
            currentTheme = "light";
        }

        int initialColor = "dark".equals(currentTheme) ? COLOR_DARK_BAR : COLOR_LIGHT_BAR;

        rootLayout = new FrameLayout(this);
        rootLayout.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        rootLayout.setFitsSystemWindows(true);
        rootLayout.setBackgroundColor(initialColor);

        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        webView.setBackgroundColor(initialColor);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        configureWebView(webView);
        rootLayout.addView(webView);
        setContentView(rootLayout);

        applySystemBarsTheme(currentTheme);
        installCrashHandler();
        ensureDiagnosticTxtFilesAsync();
        webView.loadUrl("file:///android_asset/index.html");
    }

    private void installCrashHandler() {
        try {
            final Thread.UncaughtExceptionHandler previousHandler = Thread.getDefaultUncaughtExceptionHandler();
            Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
                @Override
                public void uncaughtException(Thread thread, Throwable throwable) {
                    try {
                        flushPendingDbWriteSync();
                        JSONObject obj = new JSONObject();
                        obj.put("cat", "native_crash");
                        obj.put("msg", String.valueOf(throwable != null ? throwable.toString() : "Uncaught exception"));
                        if (thread != null) {
                            obj.put("route", thread.getName());
                        }
                        if (throwable != null) {
                            StackTraceElement[] st = throwable.getStackTrace();
                            if (st != null && st.length > 0) {
                                StringBuilder sb = new StringBuilder();
                                int maxFrames = Math.min(st.length, 3);
                                for (int i = 0; i < maxFrames; i++) {
                                    if (i > 0) sb.append('\n');
                                    sb.append(st[i].toString());
                                }
                                obj.put("stack", sb.toString());
                            }
                        }
                        appendDiagnosticLineSync(obj.toString());
                    } catch (Exception ignored) {
                    }
                    if (previousHandler != null) {
                        previousHandler.uncaughtException(thread, throwable);
                    }
                }
            });
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void onPause() {
        try {
            if (webView != null) {
                webView.evaluateJavascript("if(typeof flushPendingAutoSave==='function') flushPendingAutoSave();", null);
            }
        } catch (Exception ignored) {
        }
        flushPendingDbWriteSync();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        flushPendingDbWriteSync();
        try {
            dbWriteExecutor.shutdown();
            netExecutor.shutdownNow();
        } catch (Exception ignored) {
        }
        super.onDestroy();
    }

    private void flushPendingDbWriteSync() {
        try {
            Future<?> fut = dbWriteExecutor.submit(new Runnable() {
                @Override
                public void run() {
                    String latest = pendingDbWrite.getAndSet(null);
                    if (latest != null) {
                        boolean ok = writeDatabaseSync(latest);
                        lastDbWriteOk = ok;
                        if (!ok) {
                            appendDiagnosticLineSync("{\"cat\":\"storage\",\"msg\":\"writeDatabaseSync_failed_flush\"}");
                        }
                    }
                }
            });
            fut.get(2, TimeUnit.SECONDS);
        } catch (Exception ignored) {
            String leftover = pendingDbWrite.getAndSet(null);
            if (leftover != null) {
                lastDbWriteOk = writeDatabaseSync(leftover);
            }
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applySystemBarsTheme(currentTheme);
        }
    }

    @SuppressWarnings("deprecation")
    private void applySystemBarsTheme(String theme) {
        boolean isDark = "dark".equalsIgnoreCase(theme);
        currentTheme = isDark ? "dark" : "light";
        int barColor = isDark ? COLOR_DARK_BAR : COLOR_LIGHT_BAR;

        try {
            getSharedPreferences(PREFS_UI, MODE_PRIVATE)
                    .edit()
                    .putString(PREF_UI_THEME, currentTheme)
                    .apply();
        } catch (Exception ignored) {
        }

        if (rootLayout != null) {
            rootLayout.setBackgroundColor(barColor);
        }
        if (webView != null) {
            webView.setBackgroundColor(barColor);
        }

        try {
            Window window = getWindow();
            if (window == null) {
                return;
            }
            View decorView = window.getDecorView();
            if (decorView != null) {
                decorView.setBackgroundColor(barColor);
            }

            window.clearFlags(
                    WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS
                            | WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
            );
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.setStatusBarColor(barColor);
            window.setNavigationBarColor(barColor);

            if (Build.VERSION.SDK_INT >= 28) {
                WindowManager.LayoutParams lp = window.getAttributes();
                if (lp != null) {
                    lp.layoutInDisplayCutoutMode = (Build.VERSION.SDK_INT >= 30)
                            ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                            : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                    window.setAttributes(lp);
                }
            }

            if (Build.VERSION.SDK_INT >= 29) {
                window.setStatusBarContrastEnforced(false);
                window.setNavigationBarContrastEnforced(false);
            }

            if (Build.VERSION.SDK_INT >= 30) {
                WindowInsetsController controller = window.getInsetsController();
                if (controller != null) {
                    int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                            | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    controller.setSystemBarsAppearance(isDark ? 0 : mask, mask);
                }
            } else if (decorView != null) {
                int flags = decorView.getSystemUiVisibility();
                if (isDark) {
                    flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    if (Build.VERSION.SDK_INT >= 26) {
                        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    }
                } else {
                    flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    if (Build.VERSION.SDK_INT >= 26) {
                        flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    }
                }
                decorView.setSystemUiVisibility(flags);
            }
        } catch (Exception ignored) {
        }
    }

    @SuppressWarnings("deprecation")
    private void configureWebView(WebView wv) {
        WebSettings settings = wv.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        settings.setBlockNetworkLoads(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setLoadWithOverviewMode(false);
        settings.setUseWideViewPort(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setDefaultTextEncodingName("utf-8");

        wv.addJavascriptInterface(new AndroidBridge(this), "AndroidBridge");

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url != null && (url.startsWith("file://") || url.startsWith("http://localhost"))) {
                    return false;
                }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            if (rootLayout != null && view != null) {
                                rootLayout.removeView(view);
                            }
                            if (view != null) {
                                view.destroy();
                            }
                            int barColor = "dark".equals(currentTheme) ? COLOR_DARK_BAR : COLOR_LIGHT_BAR;
                            WebView newWv = new WebView(MainActivity.this);
                            newWv.setLayoutParams(new FrameLayout.LayoutParams(
                                    ViewGroup.LayoutParams.MATCH_PARENT,
                                    ViewGroup.LayoutParams.MATCH_PARENT
                            ));
                            newWv.setBackgroundColor(barColor);
                            newWv.setOverScrollMode(View.OVER_SCROLL_NEVER);
                            newWv.setVerticalScrollBarEnabled(false);
                            newWv.setHorizontalScrollBarEnabled(false);
                            configureWebView(newWv);
                            webView = newWv;
                            if (rootLayout != null) {
                                rootLayout.addView(newWv);
                            }
                            applySystemBarsTheme(currentTheme);
                            newWv.loadUrl("file:///android_asset/index.html");
                            appendDiagnosticLine("{\"cat\":\"webview\",\"msg\":\"render_process_gone\"}");
                        } catch (Exception ignored) {
                        }
                    }
                });
                return true;
            }
        });

        wv.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView webView,
                    ValueCallback<Uri[]> filePathCallbackArg,
                    FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                cleanupPendingCameraUri();
                filePathCallback = filePathCallbackArg;

                boolean captureEnabled = fileChooserParams != null && fileChooserParams.isCaptureEnabled();
                boolean wantsImage = false;
                if (fileChooserParams != null && fileChooserParams.getAcceptTypes() != null) {
                    String[] acceptTypes = fileChooserParams.getAcceptTypes();
                    if (acceptTypes.length == 0) {
                        wantsImage = true;
                    } else {
                        for (String t : acceptTypes) {
                            if (t == null || t.trim().isEmpty() || t.toLowerCase().contains("image")) {
                                wantsImage = true;
                                break;
                            }
                        }
                    }
                } else {
                    wantsImage = true;
                }

                if (captureEnabled && wantsImage) {
                    try {
                        Intent cameraIntent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        Uri photoUri = createCameraOutputUri();
                        if (photoUri != null) {
                            pendingCameraUri = photoUri;
                            cameraIntent.putExtra(MediaStore.EXTRA_OUTPUT, photoUri);
                            cameraIntent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            cameraIntent.setClipData(ClipData.newRawUri("", photoUri));
                        }
                        startActivityForResult(cameraIntent, FILE_CHOOSER_RESULT_CODE);
                        return true;
                    } catch (Exception ignored) {
                        cleanupPendingCameraUri();
                    }
                }

                try {
                    Intent intent = fileChooserParams.createIntent();
                    if (fileChooserParams.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    }
                    startActivityForResult(intent, FILE_CHOOSER_RESULT_CODE);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "Dosya seçici açılamadı", Toast.LENGTH_SHORT).show();
                    return true;
                }
            }
        });
    }

    private Uri createCameraOutputUri() {
        try {
            String fileName = "TKM_Cam_" + System.currentTimeMillis() + ".jpg";
            ContentValues values = new ContentValues();
            values.put(MediaStore.Images.Media.DISPLAY_NAME, fileName);
            values.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            if (Build.VERSION.SDK_INT >= 29) {
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/TKM_Rapor_Fotograflari");
            }
            return getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
        } catch (Exception ignored) {
            return null;
        }
    }

    private void cleanupPendingCameraUri() {
        if (pendingCameraUri != null) {
            try {
                getContentResolver().delete(pendingCameraUri, null, null);
            } catch (Exception ignored) {
            }
            pendingCameraUri = null;
        }
    }

    private boolean hasUriContent(Uri uri) {
        if (uri == null) {
            return false;
        }
        InputStream is = null;
        try {
            is = getContentResolver().openInputStream(uri);
            return is != null && is.read() != -1;
        } catch (Exception ignored) {
            return false;
        } finally {
            if (is != null) {
                try {
                    is.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private Uri saveBitmapToCacheUri(Bitmap bmp) {
        if (bmp == null) {
            return null;
        }
        FileOutputStream fos = null;
        try {
            File outFile = new File(getCacheDir(), "tkm_cam_" + System.currentTimeMillis() + ".jpg");
            fos = new FileOutputStream(outFile);
            bmp.compress(Bitmap.CompressFormat.JPEG, 92, fos);
            fos.flush();
            return Uri.fromFile(outFile);
        } catch (Exception ignored) {
            return null;
        } finally {
            if (fos != null) {
                try {
                    fos.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_RESULT_CODE) {
            Uri capturedUri = pendingCameraUri;
            pendingCameraUri = null;
            if (filePathCallback != null) {
                Uri[] results = null;
                if (resultCode == Activity.RESULT_OK) {
                    if (capturedUri != null && hasUriContent(capturedUri)) {
                        results = new Uri[]{capturedUri};
                    } else {
                        if (capturedUri != null) {
                            try {
                                getContentResolver().delete(capturedUri, null, null);
                            } catch (Exception ignored) {
                            }
                        }
                        if (data != null) {
                            ClipData clipData = data.getClipData();
                            if (clipData != null && clipData.getItemCount() > 0) {
                                results = new Uri[clipData.getItemCount()];
                                for (int i = 0; i < clipData.getItemCount(); i++) {
                                    results[i] = clipData.getItemAt(i).getUri();
                                }
                            } else {
                                String dataString = data.getDataString();
                                if (dataString != null) {
                                    results = new Uri[]{Uri.parse(dataString)};
                                } else if (data.getData() != null) {
                                    results = new Uri[]{data.getData()};
                                } else if (data.getExtras() != null && data.getExtras().get("data") instanceof Bitmap) {
                                    Uri thumbUri = saveBitmapToCacheUri((Bitmap) data.getExtras().get("data"));
                                    if (thumbUri != null) {
                                        results = new Uri[]{thumbUri};
                                    }
                                }
                            }
                        }
                    }
                } else if (capturedUri != null) {
                    try {
                        getContentResolver().delete(capturedUri, null, null);
                    } catch (Exception ignored) {
                    }
                }
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            } else if (capturedUri != null && resultCode != Activity.RESULT_OK) {
                try {
                    getContentResolver().delete(capturedUri, null, null);
                } catch (Exception ignored) {
                }
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            handleBackNavigation();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBackNavigation();
    }

    @SuppressWarnings("deprecation")
    private void handleBackNavigation() {
        if (webView != null) {
            webView.evaluateJavascript(
                    "(function(){ return (window.handleAndroidBackButton && window.handleAndroidBackButton()) || 'HANDLED'; })()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if (value != null && value.contains("EXIT")) {
                                finish();
                            }
                        }
                    }
            );
        } else {
            super.onBackPressed();
        }
    }

    private boolean copyFileSafe(File src, File dst) {
        FileInputStream in = null;
        FileOutputStream out = null;
        try {
            in = new FileInputStream(src);
            out = new FileOutputStream(dst, false);
            byte[] buffer = new byte[8192];
            int len;
            while ((len = in.read(buffer)) != -1) {
                out.write(buffer, 0, len);
            }
            out.flush();
            try {
                out.getFD().sync();
            } catch (Exception ignored) {
            }
            return true;
        } catch (Exception e) {
            return false;
        } finally {
            if (in != null) {
                try {
                    in.close();
                } catch (Exception ignored) {
                }
            }
            if (out != null) {
                try {
                    out.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private String readFileToString(File file) {
        if (file == null || !file.exists() || file.length() == 0) {
            return "";
        }
        FileInputStream fis = null;
        try {
            fis = new FileInputStream(file);
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int len;
            while ((len = fis.read(buffer)) != -1) {
                baos.write(buffer, 0, len);
            }
            return new String(baos.toByteArray(), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "";
        } finally {
            if (fis != null) {
                try {
                    fis.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private boolean writeDatabaseSync(String jsonContent) {
        if (jsonContent == null) {
            return false;
        }
        File filesDir = getFilesDir();
        File dbFile = new File(filesDir, DB_FILENAME);
        File bakFile = new File(filesDir, DB_BACKUP_FILENAME);
        File tmpFile = new File(filesDir, DB_FILENAME + ".tmp");
        FileOutputStream fos = null;
        try {
            fos = new FileOutputStream(tmpFile, false);
            fos.write(jsonContent.getBytes(StandardCharsets.UTF_8));
            fos.flush();
            try {
                fos.getFD().sync();
            } catch (Exception ignored) {
            }
            fos.close();
            fos = null;

            if (dbFile.exists() && dbFile.length() > 10) {
                copyFileSafe(dbFile, bakFile);
            }

            if (!tmpFile.renameTo(dbFile)) {
                if (dbFile.exists()) {
                    dbFile.delete();
                }
                if (!tmpFile.renameTo(dbFile)) {
                    tmpFile.delete();
                    return false;
                }
            }
            return true;
        } catch (Exception e) {
            try {
                tmpFile.delete();
            } catch (Exception ignored) {
            }
            return false;
        } finally {
            if (fos != null) {
                try {
                    fos.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private String getDeviceSummary() {
        try {
            String mfg = Build.MANUFACTURER != null ? Build.MANUFACTURER : "";
            String mdl = Build.MODEL != null ? Build.MODEL : "";
            String rel = Build.VERSION.RELEASE != null ? Build.VERSION.RELEASE : "";
            return (mfg + " " + mdl).trim() + " (Android " + rel + ", SDK " + Build.VERSION.SDK_INT + ")";
        } catch (Exception ignored) {
            return "Android";
        }
    }

    private String formatDiagnosticTxtLine(String jsonLine) {
        String ts = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(new Date());
        try {
            JSONObject obj = new JSONObject(jsonLine);
            String cat = obj.optString("cat", "runtime");
            String errType = obj.optString("errType", "");
            String route = obj.optString("route", "");
            String tpl = obj.optString("tpl", "");
            String tab = obj.optString("tab", "");
            String msg = obj.optString("msg", "").replace('\n', ' ').replace('\r', ' ');
            String src = obj.optString("src", "");
            int line = obj.optInt("line", 0);
            int col = obj.optInt("col", 0);
            String mod = obj.optString("mod", "");
            int modLine = obj.optInt("modLine", 0);
            String stack = obj.optString("stack", "");
            org.json.JSONArray trailArr = obj.optJSONArray("trail");

            StringBuilder sb = new StringBuilder();
            sb.append("------------------------------------------------------------\n");
            sb.append("Zaman    : ").append(ts).append('\n');
            sb.append("Cihaz    : ").append(getDeviceSummary()).append('\n');
            sb.append("Kategori : ").append(cat);
            if (!errType.isEmpty()) {
                sb.append(" | Tur: ").append(errType);
            }
            sb.append('\n');

            if (!mod.isEmpty() && modLine > 0) {
                sb.append("Konum    : src/js/").append(mod).append(" : satir ").append(modLine);
                if (col > 0) {
                    sb.append(", sutun ").append(col);
                }
                if (line > 0) {
                    sb.append(" (app.js:").append(line).append(')');
                }
                sb.append('\n');
            } else if (!src.isEmpty() || line > 0) {
                sb.append("Konum    : ").append(src.isEmpty() ? "?" : src);
                if (line > 0) {
                    sb.append(" : satir ").append(line);
                    if (col > 0) {
                        sb.append(", sutun ").append(col);
                    }
                }
                sb.append('\n');
            }

            if (!route.isEmpty() || !tpl.isEmpty() || !tab.isEmpty()) {
                sb.append("Ekran    : ");
                boolean needSep = false;
                if (!route.isEmpty()) {
                    sb.append(route);
                    needSep = true;
                }
                if (!tpl.isEmpty()) {
                    if (needSep) sb.append(" | ");
                    sb.append("Sablon: ").append(tpl);
                    needSep = true;
                }
                if (!tab.isEmpty()) {
                    if (needSep) sb.append(" | ");
                    sb.append("Sekme: ").append(tab);
                }
                sb.append('\n');
            }

            sb.append("Mesaj    : ").append(msg).append('\n');

            if (trailArr != null && trailArr.length() > 0) {
                sb.append("Son Islem: ");
                for (int i = 0; i < trailArr.length(); i++) {
                    if (i > 0) sb.append(" -> ");
                    sb.append(trailArr.optString(i, ""));
                }
                sb.append('\n');
            }

            if (!stack.isEmpty()) {
                sb.append("Yigin    :\n");
                String[] lines = stack.split("\\r?\\n");
                int added = 0;
                for (int i = 0; i < lines.length && added < 8; i++) {
                    String s = lines[i].trim();
                    if (!s.isEmpty()) {
                        sb.append("  ").append(s).append('\n');
                        added++;
                    }
                }
            }
            return sb.toString();
        } catch (Exception ignored) {
            return "------------------------------------------------------------\n"
                    + "Zaman    : " + ts + "\n"
                    + "Cihaz    : " + getDeviceSummary() + "\n"
                    + "Mesaj    : " + jsonLine.replace('\n', ' ').replace('\r', ' ') + "\n";
        }
    }

    private void appendToTextFile(File file, String text, boolean ensureHeader) {
        if (file == null) {
            return;
        }
        FileOutputStream fos = null;
        try {
            File parent = file.getParentFile();
            if (parent != null && !parent.exists()) {
                parent.mkdirs();
            }
            if (file.exists() && file.length() > MAX_DIAG_TXT_BYTES) {
                File prev = new File(parent, file.getName().replace(".txt", "") + ".onceki.txt");
                if (prev.exists()) {
                    prev.delete();
                }
                file.renameTo(prev);
            }
            boolean needsHeader = ensureHeader && (!file.exists() || file.length() == 0);
            if (!needsHeader && (text == null || text.isEmpty())) {
                return;
            }
            fos = new FileOutputStream(file, true);
            if (needsHeader) {
                fos.write(DIAG_TXT_HEADER.getBytes(StandardCharsets.UTF_8));
            }
            if (text != null && !text.isEmpty()) {
                fos.write(text.getBytes(StandardCharsets.UTF_8));
            }
            fos.flush();
        } catch (Exception ignored) {
        } finally {
            if (fos != null) {
                try {
                    fos.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

    @SuppressWarnings("deprecation")
    private void syncAppTxtToPublicDownloads(File sourceTxtFile) {
        try {
            byte[] payload;
            if (sourceTxtFile != null && sourceTxtFile.exists() && sourceTxtFile.length() > 0) {
                String txt = readFileToString(sourceTxtFile);
                if (txt == null || txt.isEmpty()) {
                    txt = DIAG_TXT_HEADER;
                }
                payload = txt.getBytes(StandardCharsets.UTF_8);
            } else {
                payload = DIAG_TXT_HEADER.getBytes(StandardCharsets.UTF_8);
            }

            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver resolver = getContentResolver();
                SharedPreferences prefs = getSharedPreferences(PREFS_UI, MODE_PRIVATE);
                String savedUriStr = prefs.getString(PREF_DIAG_TXT_URI, "");
                if (savedUriStr != null && !savedUriStr.isEmpty()) {
                    Uri existingUri = null;
                    try {
                        existingUri = Uri.parse(savedUriStr);
                    } catch (Exception ignored) {
                    }
                    if (existingUri != null) {
                        OutputStream os = null;
                        try {
                            try {
                                os = resolver.openOutputStream(existingUri, "wt");
                            } catch (Exception wtErr) {
                                os = resolver.openOutputStream(existingUri, "w");
                            }
                            if (os != null) {
                                os.write(payload);
                                os.flush();
                                return;
                            }
                        } catch (Exception ignored) {
                        } finally {
                            if (os != null) {
                                try {
                                    os.close();
                                } catch (Exception ignored) {
                                }
                            }
                        }
                    }
                }

                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, DIAG_TXT_FILENAME);
                values.put(MediaStore.MediaColumns.MIME_TYPE, "text/plain");
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/HizliRapor");
                Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    return;
                }
                prefs.edit().putString(PREF_DIAG_TXT_URI, uri.toString()).apply();
                OutputStream os = null;
                try {
                    os = resolver.openOutputStream(uri, "w");
                    if (os != null) {
                        os.write(payload);
                        os.flush();
                    }
                } catch (Exception e) {
                    try {
                        resolver.delete(uri, null, null);
                    } catch (Exception ignored) {
                    }
                    prefs.edit().remove(PREF_DIAG_TXT_URI).apply();
                } finally {
                    if (os != null) {
                        try {
                            os.close();
                        } catch (Exception ignored) {
                        }
                    }
                }
            } else {
                File dlDir = new File(
                        Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                        "HizliRapor"
                );
                if (!dlDir.exists()) {
                    dlDir.mkdirs();
                }
                File dst = new File(dlDir, DIAG_TXT_FILENAME);
                if (sourceTxtFile != null && sourceTxtFile.exists()) {
                    copyFileSafe(sourceTxtFile, dst);
                } else {
                    appendToTextFile(dst, "", true);
                }
            }
        } catch (Exception ignored) {
        }
    }

    private File getPrimaryDiagnosticTxtFile() {
        File extDir = getExternalFilesDir(null);
        return new File(extDir != null ? extDir : getFilesDir(), DIAG_TXT_FILENAME);
    }

    private void ensureDiagnosticTxtFilesAsync() {
        try {
            dbWriteExecutor.execute(new Runnable() {
                @Override
                public void run() {
                    try {
                        File appTxt = getPrimaryDiagnosticTxtFile();
                        appendToTextFile(appTxt, "", true);
                        syncAppTxtToPublicDownloads(appTxt);
                    } catch (Exception ignored) {
                    }
                }
            });
        } catch (Exception ignored) {
        }
    }

    private void appendDiagnosticLineSync(String jsonLine) {
        if (jsonLine == null || jsonLine.trim().isEmpty()) {
            return;
        }
        FileOutputStream fos = null;
        try {
            File filesDir = getFilesDir();
            File logFile = new File(filesDir, DIAG_LOG_FILENAME);
            if (logFile.exists() && logFile.length() > MAX_DIAG_LOG_BYTES) {
                File prevFile = new File(filesDir, DIAG_LOG_FILENAME + ".prev");
                if (prevFile.exists()) {
                    prevFile.delete();
                }
                logFile.renameTo(prevFile);
            }
            fos = new FileOutputStream(logFile, true);
            String line = jsonLine.replace('\n', ' ').replace('\r', ' ') + "\n";
            fos.write(line.getBytes(StandardCharsets.UTF_8));
            fos.flush();
        } catch (Exception ignored) {
        } finally {
            if (fos != null) {
                try {
                    fos.close();
                } catch (Exception ignored) {
                }
            }
        }

        try {
            String txtEntry = formatDiagnosticTxtLine(jsonLine);
            File appTxt = getPrimaryDiagnosticTxtFile();
            appendToTextFile(appTxt, txtEntry, true);
            syncAppTxtToPublicDownloads(appTxt);
        } catch (Exception ignored) {
        }
    }

    private void appendDiagnosticLine(final String jsonLine) {
        if (jsonLine == null || jsonLine.trim().isEmpty()) {
            return;
        }
        try {
            dbWriteExecutor.execute(new Runnable() {
                @Override
                public void run() {
                    appendDiagnosticLineSync(jsonLine);
                }
            });
        } catch (Exception ignored) {
        }
    }

    public class AndroidBridge {
        private final Context context;

        public AndroidBridge(Context context) {
            this.context = context;
        }

        @JavascriptInterface
        public void setSystemBarsTheme(final String theme) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    applySystemBarsTheme(theme);
                }
            });
        }

        @JavascriptInterface
        public void printA4Report(final String jobName) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                        if (printManager == null || webView == null) {
                            Toast.makeText(context, "Yazdırma servisine ulaşılamadı", Toast.LENGTH_SHORT).show();
                            return;
                        }
                        String resolvedName = (jobName != null && !jobName.trim().isEmpty())
                                ? jobName.trim()
                                : "TKM_A4_Periyodik_Kontrol_Raporu";
                        PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(resolvedName);
                        PrintAttributes attributes = new PrintAttributes.Builder()
                                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                .setResolution(new PrintAttributes.Resolution("pdf", "PDF", 300, 300))
                                .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                                .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                                .build();
                        printManager.print(resolvedName, adapter, attributes);
                    } catch (Exception e) {
                        appendDiagnosticLine("{\"cat\":\"print\",\"msg\":\"" + String.valueOf(e.getMessage()).replace("\"", "'") + "\"}");
                        Toast.makeText(context, "PDF oluşturma hatası: " + e.getMessage(), Toast.LENGTH_LONG).show();
                    }
                }
            });
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public boolean savePhotoToGallery(String base64Data, String fileName) {
            if (base64Data == null || base64Data.isEmpty()) {
                return false;
            }
            try {
                boolean isPng = base64Data.toLowerCase().startsWith("data:image/png");
                int commaIdx = base64Data.indexOf(',');
                if (commaIdx >= 0) {
                    base64Data = base64Data.substring(commaIdx + 1);
                }
                byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                if (bytes == null || bytes.length == 0) {
                    return false;
                }

                String safeName;
                if (fileName != null && !fileName.trim().isEmpty()) {
                    safeName = fileName.trim().replaceAll("[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ._-]", "_");
                } else {
                    safeName = "TKM_Rapor_Foto_" + System.currentTimeMillis() + (isPng ? ".png" : ".jpg");
                }

                String lower = safeName.toLowerCase();
                if (!lower.endsWith(".jpg") && !lower.endsWith(".jpeg") && !lower.endsWith(".png")) {
                    safeName = safeName + (isPng ? ".png" : ".jpg");
                }
                if (safeName.toLowerCase().endsWith(".png")) {
                    isPng = true;
                }

                String mimeType = isPng ? "image/png" : "image/jpeg";
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentResolver resolver = context.getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/TKM_Rapor_Fotograflari");
                    Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) {
                        return false;
                    }
                    OutputStream os = null;
                    try {
                        os = resolver.openOutputStream(uri);
                        if (os == null) {
                            try {
                                resolver.delete(uri, null, null);
                            } catch (Exception ignored) {
                            }
                            return false;
                        }
                        os.write(bytes);
                        os.flush();
                    } catch (Exception e) {
                        try {
                            resolver.delete(uri, null, null);
                        } catch (Exception ignored) {
                        }
                        return false;
                    } finally {
                        if (os != null) {
                            try {
                                os.close();
                            } catch (Exception ignored) {
                            }
                        }
                    }
                } else {
                    File picturesDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES);
                    File targetDir = new File(picturesDir, "TKM_Rapor_Fotograflari");
                    if (!targetDir.exists()) {
                        targetDir.mkdirs();
                    }
                    File outFile = new File(targetDir, safeName);
                    FileOutputStream fos = null;
                    try {
                        fos = new FileOutputStream(outFile);
                        fos.write(bytes);
                        fos.flush();
                    } finally {
                        if (fos != null) {
                            try {
                                fos.close();
                            } catch (Exception ignored) {
                            }
                        }
                    }
                    MediaScannerConnection.scanFile(
                            context,
                            new String[]{outFile.getAbsolutePath()},
                            new String[]{mimeType},
                            null
                    );
                }
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @SuppressWarnings("deprecation")
        private Uri saveBackupToDownloads(String jsonContent, String fileName) {
            if (jsonContent == null) {
                return null;
            }
            byte[] bytes = jsonContent.getBytes(StandardCharsets.UTF_8);
            String safeName;
            if (fileName != null && !fileName.trim().isEmpty()) {
                safeName = fileName.trim().replaceAll("[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ._-]", "_");
            } else {
                safeName = "Hizli_Rapor_Yedek_" + System.currentTimeMillis() + ".json";
            }
            if (!safeName.toLowerCase().endsWith(".json")) {
                safeName = safeName + ".json";
            }

            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver resolver = context.getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                values.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/HizliRapor_Yedekler");
                Uri uri = null;
                OutputStream os = null;
                try {
                    uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) {
                        return null;
                    }
                    os = resolver.openOutputStream(uri);
                    if (os == null) {
                        resolver.delete(uri, null, null);
                        return null;
                    }
                    os.write(bytes);
                    os.flush();
                    return uri;
                } catch (Exception e) {
                    if (uri != null) {
                        try {
                            resolver.delete(uri, null, null);
                        } catch (Exception ignored) {
                        }
                    }
                    return null;
                } finally {
                    if (os != null) {
                        try {
                            os.close();
                        } catch (Exception ignored) {
                        }
                    }
                }
            } else {
                File baseDir = new File(
                        Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                        "HizliRapor_Yedekler"
                );
                if (!baseDir.exists() && !baseDir.mkdirs()) {
                    File extDocs = context.getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS);
                    if (extDocs != null) {
                        baseDir = new File(extDocs, "HizliRapor_Yedekler");
                        baseDir.mkdirs();
                    }
                }
                File outFile = new File(baseDir, safeName);
                FileOutputStream fos = null;
                try {
                    fos = new FileOutputStream(outFile, false);
                    fos.write(bytes);
                    fos.flush();
                    MediaScannerConnection.scanFile(
                            context,
                            new String[]{outFile.getAbsolutePath()},
                            new String[]{"application/json"},
                            null
                    );
                    return Uri.fromFile(outFile);
                } catch (Exception e) {
                    File extDocs = context.getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS);
                    if (extDocs != null) {
                        File fallbackDir = new File(extDocs, "HizliRapor_Yedekler");
                        fallbackDir.mkdirs();
                        File fallbackFile = new File(fallbackDir, safeName);
                        FileOutputStream ffos = null;
                        try {
                            ffos = new FileOutputStream(fallbackFile, false);
                            ffos.write(bytes);
                            ffos.flush();
                            return Uri.fromFile(fallbackFile);
                        } catch (Exception ignored) {
                            return null;
                        } finally {
                            if (ffos != null) {
                                try {
                                    ffos.close();
                                } catch (Exception ignored) {
                                }
                            }
                        }
                    }
                    return null;
                } finally {
                    if (fos != null) {
                        try {
                            fos.close();
                        } catch (Exception ignored) {
                        }
                    }
                }
            }
        }

        @JavascriptInterface
        public boolean exportBackupFile(final String jsonContent, final String fileName) {
            try {
                Uri uri = saveBackupToDownloads(jsonContent, fileName);
                return uri != null;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean saveDatabase(String jsonContent) {
            if (jsonContent == null) {
                return false;
            }
            pendingDbWrite.set(jsonContent);
            try {
                dbWriteExecutor.execute(new Runnable() {
                    @Override
                    public void run() {
                        String latest = pendingDbWrite.getAndSet(null);
                        if (latest != null) {
                            boolean ok = writeDatabaseSync(latest);
                            lastDbWriteOk = ok;
                            if (!ok) {
                                appendDiagnosticLineSync("{\"cat\":\"storage\",\"msg\":\"writeDatabaseSync_failed\"}");
                            }
                        }
                    }
                });
            } catch (Exception e) {
                String latest = pendingDbWrite.getAndSet(null);
                if (latest != null) {
                    lastDbWriteOk = writeDatabaseSync(latest);
                }
            }
            return lastDbWriteOk;
        }

        @JavascriptInterface
        public String loadDatabase() {
            String pending = pendingDbWrite.get();
            if (pending != null && pending.trim().startsWith("{")) {
                return pending;
            }
            File filesDir = context.getFilesDir();
            File dbFile = new File(filesDir, DB_FILENAME);
            String primary = readFileToString(dbFile);
            if (primary != null && primary.trim().startsWith("{")) {
                return primary;
            }
            File bakFile = new File(filesDir, DB_BACKUP_FILENAME);
            String backup = readFileToString(bakFile);
            if (backup != null && backup.trim().startsWith("{")) {
                return backup;
            }
            return "";
        }

        @JavascriptInterface
        public void logDiagnostic(final String jsonLine) {
            appendDiagnosticLine(jsonLine);
        }

        @JavascriptInterface
        public String getDiagnostics() {
            File logFile = new File(context.getFilesDir(), DIAG_LOG_FILENAME);
            return readFileToString(logFile);
        }

        @JavascriptInterface
        public void nativeFetchAsync(
                final String reqId,
                final String urlStr,
                final String method,
                final String headersJson,
                final String bodyData,
                final boolean isBase64,
                final int timeoutMs
        ) {
            netExecutor.execute(new Runnable() {
                @Override
                public void run() {
                    HttpURLConnection conn = null;
                    InputStream respStream = null;
                    OutputStream reqOut = null;
                    try {
                        URL url = new URL(urlStr);
                        conn = (HttpURLConnection) url.openConnection();
                        String resolvedMethod = (method != null && !method.trim().isEmpty())
                                ? method.trim().toUpperCase(Locale.US)
                                : "GET";
                        int effTimeout = timeoutMs > 0 ? Math.min(timeoutMs, 120000) : 20000;
                        conn.setRequestMethod(resolvedMethod);
                        conn.setInstanceFollowRedirects(true);
                        conn.setConnectTimeout(effTimeout);
                        conn.setReadTimeout(effTimeout);
                        conn.setUseCaches(false);

                        boolean hasUserAgent = false;
                        if (headersJson != null && !headersJson.trim().isEmpty()) {
                            JSONObject hObj = new JSONObject(headersJson);
                            Iterator<String> keys = hObj.keys();
                            while (keys.hasNext()) {
                                String k = keys.next();
                                String v = hObj.optString(k, "");
                                if (k != null && !k.isEmpty()) {
                                    if ("user-agent".equalsIgnoreCase(k)) {
                                        hasUserAgent = true;
                                    }
                                    conn.setRequestProperty(k, v);
                                }
                            }
                        }
                        if (!hasUserAgent) {
                            conn.setRequestProperty("User-Agent", "HizliRapor-Android/1.0");
                        }

                        if (bodyData != null && !bodyData.isEmpty()
                                && ("POST".equals(resolvedMethod) || "PUT".equals(resolvedMethod) || "PATCH".equals(resolvedMethod))) {
                            byte[] bodyBytes = isBase64
                                    ? Base64.decode(bodyData, Base64.DEFAULT)
                                    : bodyData.getBytes(StandardCharsets.UTF_8);
                            conn.setDoOutput(true);
                            conn.setFixedLengthStreamingMode(bodyBytes.length);
                            reqOut = conn.getOutputStream();
                            reqOut.write(bodyBytes);
                            reqOut.flush();
                            reqOut.close();
                            reqOut = null;
                        }

                        final int status = conn.getResponseCode();
                        String ctHeader = conn.getContentType();
                        final String contentType = ctHeader != null ? ctHeader : "text/plain; charset=utf-8";

                        respStream = (status >= 400) ? conn.getErrorStream() : conn.getInputStream();
                        String bodyStr = "";
                        if (respStream != null) {
                            ByteArrayOutputStream baos = new ByteArrayOutputStream();
                            byte[] buf = new byte[8192];
                            int len;
                            while ((len = respStream.read(buf)) != -1) {
                                baos.write(buf, 0, len);
                            }
                            bodyStr = new String(baos.toByteArray(), StandardCharsets.UTF_8);
                        }
                        final String finalBody = bodyStr;

                        runOnUiThread(new Runnable() {
                            @Override
                            public void run() {
                                try {
                                    if (webView != null) {
                                        webView.evaluateJavascript(
                                                "window.__enlabNativeFetchResolve && window.__enlabNativeFetchResolve("
                                                        + JSONObject.quote(reqId) + ","
                                                        + status + ","
                                                        + JSONObject.quote(contentType) + ","
                                                        + JSONObject.quote(finalBody) + ")",
                                                null
                                        );
                                    }
                                } catch (Exception ignored) {
                                }
                            }
                        });
                    } catch (final Throwable t) {
                        final String errName = t.getClass().getSimpleName();
                        final String errMsg = t.getMessage() != null ? t.getMessage() : String.valueOf(t);
                        try {
                            JSONObject logObj = new JSONObject();
                            logObj.put("cat", "native_net");
                            logObj.put("errType", errName);
                            logObj.put("msg", (method != null ? method : "GET") + " " + urlStr + " -> " + errName + ": " + errMsg);
                            appendDiagnosticLine(logObj.toString());
                        } catch (Exception ignored) {
                        }
                        runOnUiThread(new Runnable() {
                            @Override
                            public void run() {
                                try {
                                    if (webView != null) {
                                        webView.evaluateJavascript(
                                                "window.__enlabNativeFetchReject && window.__enlabNativeFetchReject("
                                                        + JSONObject.quote(reqId) + ","
                                                        + JSONObject.quote(errName) + ","
                                                        + JSONObject.quote(errMsg) + ")",
                                                null
                                        );
                                    }
                                } catch (Exception ignored) {
                                }
                            }
                        });
                    } finally {
                        if (reqOut != null) {
                            try {
                                reqOut.close();
                            } catch (Exception ignored) {
                            }
                        }
                        if (respStream != null) {
                            try {
                                respStream.close();
                            } catch (Exception ignored) {
                            }
                        }
                        if (conn != null) {
                            try {
                                conn.disconnect();
                            } catch (Exception ignored) {
                            }
                        }
                    }
                }
            });
        }

        @JavascriptInterface
        public void shareJsonBackup(final String fileName, final String jsonContent) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        String safeText = jsonContent != null ? jsonContent : "";
                        byte[] contentBytes = safeText.getBytes(StandardCharsets.UTF_8);
                        if (contentBytes.length > 200 * 1024) {
                            Uri savedUri = saveBackupToDownloads(safeText, fileName);
                            if (savedUri != null && "content".equals(savedUri.getScheme())) {
                                Intent intent = new Intent(Intent.ACTION_SEND);
                                intent.setType("application/json");
                                intent.putExtra(Intent.EXTRA_SUBJECT, fileName != null ? fileName : "ENLAB_Saha_Yedek.json");
                                intent.putExtra(Intent.EXTRA_STREAM, savedUri);
                                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                intent.setClipData(ClipData.newRawUri("", savedUri));
                                Toast.makeText(context, "Yedek İndirilenler/HizliRapor_Yedekler klasörüne kaydedildi", Toast.LENGTH_SHORT).show();
                                startActivity(Intent.createChooser(intent, "Saha Yedeğini Paylaş / Kaydet"));
                            } else if (savedUri != null) {
                                Toast.makeText(context, "Yedek İndirilenler/HizliRapor_Yedekler klasörüne kaydedildi", Toast.LENGTH_LONG).show();
                            } else {
                                Toast.makeText(context, "Büyük yedek dosyası kaydedilemedi", Toast.LENGTH_SHORT).show();
                            }
                            return;
                        }
                        Intent intent = new Intent(Intent.ACTION_SEND);
                        intent.setType("text/plain");
                        intent.putExtra(Intent.EXTRA_SUBJECT, fileName != null ? fileName : "ENLAB_Saha_Yedek.json");
                        intent.putExtra(Intent.EXTRA_TEXT, safeText);
                        startActivity(Intent.createChooser(intent, "Saha Yedeğini Paylaş / Kaydet"));
                    } catch (Exception e) {
                        Toast.makeText(context, "Paylaşım başlatılamadı", Toast.LENGTH_SHORT).show();
                    }
                }
            });
        }
    }
}
