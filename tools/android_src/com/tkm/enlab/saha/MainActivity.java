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
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final String DB_FILENAME = "enlab_offline_db_v3_clean.json";
    private static final int FILE_CHOOSER_RESULT_CODE = 1001;
    private static final String PREFS_UI = "enlab_ui_prefs";
    private static final String PREF_UI_THEME = "ui_theme";
    private static final int COLOR_LIGHT_BAR = Color.parseColor("#ffffff");
    private static final int COLOR_DARK_BAR = Color.parseColor("#0f172a");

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
        webView.loadUrl("file:///android_asset/index.html");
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
                    safeName = "TKM_Rapor_Foto_" + System.currentTimeMillis() + ".jpg";
                }

                String lower = safeName.toLowerCase();
                if (!lower.endsWith(".jpg") && !lower.endsWith(".jpeg") && !lower.endsWith(".png")) {
                    safeName = safeName + ".jpg";
                }

                String mimeType = "image/jpeg";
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
                    OutputStream os = resolver.openOutputStream(uri);
                    if (os == null) {
                        return false;
                    }
                    os.write(bytes);
                    os.flush();
                    os.close();
                } else {
                    File picturesDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES);
                    File targetDir = new File(picturesDir, "TKM_Rapor_Fotograflari");
                    if (!targetDir.exists()) {
                        targetDir.mkdirs();
                    }
                    File outFile = new File(targetDir, safeName);
                    FileOutputStream fos = new FileOutputStream(outFile);
                    fos.write(bytes);
                    fos.flush();
                    fos.close();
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

        @JavascriptInterface
        public boolean saveDatabase(String jsonContent) {
            if (jsonContent == null) {
                return false;
            }
            try {
                File dbFile = new File(context.getFilesDir(), DB_FILENAME);
                FileOutputStream fos = new FileOutputStream(dbFile, false);
                fos.write(jsonContent.getBytes(StandardCharsets.UTF_8));
                fos.flush();
                fos.close();
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String loadDatabase() {
            try {
                File dbFile = new File(context.getFilesDir(), DB_FILENAME);
                if (!dbFile.exists()) {
                    return "";
                }
                FileInputStream fis = new FileInputStream(dbFile);
                ByteArrayOutputStream baos = new ByteArrayOutputStream();
                byte[] buffer = new byte[8192];
                int len;
                while ((len = fis.read(buffer)) != -1) {
                    baos.write(buffer, 0, len);
                }
                fis.close();
                return new String(baos.toByteArray(), StandardCharsets.UTF_8);
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void shareJsonBackup(final String fileName, final String jsonContent) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        saveDatabase(jsonContent);
                        Intent intent = new Intent(Intent.ACTION_SEND);
                        intent.setType("text/plain");
                        intent.putExtra(Intent.EXTRA_SUBJECT, fileName != null ? fileName : "ENLAB_Saha_Yedek.json");
                        intent.putExtra(Intent.EXTRA_TEXT, jsonContent);
                        startActivity(Intent.createChooser(intent, "Saha Yedeğini Paylaş / Kaydet"));
                    } catch (Exception e) {
                        Toast.makeText(context, "Paylaşım başlatılamadı", Toast.LENGTH_SHORT).show();
                    }
                }
            });
        }
    }
}
