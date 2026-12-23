package com.taylorarchibald.isitclean;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.ClipData;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final int CAMERA_PERMISSION_REQUEST = 1001;
    private static final int FILE_CHOOSER_REQUEST = 1002;
    private static final int SYSTEM_CAPTURE_PERMISSION_REQUEST = 1003;
    private static final int SYSTEM_CAPTURE_REQUEST = 1004;

    private WebView webView;
    private PermissionRequest pendingWebPermission;
    private ValueCallback<Uri[]> filePathCallback;
    private Uri cameraOutputUri;
    private File cameraOutputFile;

    private int insetTopPx = 0;
    private int insetRightPx = 0;
    private int insetBottomPx = 0;
    private int insetLeftPx = 0;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(247, 246, 241));
        setContentView(webView);

        // Bridge Android edge-to-edge system bar insets to CSS variables for API 35+ WebViews.
        webView.setOnApplyWindowInsetsListener((View v, WindowInsets insets) -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()
                );
                insetTopPx = bars.top;
                insetRightPx = bars.right;
                insetBottomPx = bars.bottom;
                insetLeftPx = bars.left;
            } else {
                insetTopPx = insets.getSystemWindowInsetTop();
                insetRightPx = insets.getSystemWindowInsetRight();
                insetBottomPx = insets.getSystemWindowInsetBottom();
                insetLeftPx = insets.getSystemWindowInsetLeft();
            }
            injectSafeAreaInsets();
            return insets;
        });

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUserAgentString(
                settings.getUserAgentString() + " IsItCleanAndroid/" + BuildConfig.VERSION_NAME
        );

        webView.addJavascriptInterface(new NativeBridge(), "IsItCleanNative");

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                injectSafeAreaInsets();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri target = request.getUrl();
                Uri home = Uri.parse(BuildConfig.WEB_APP_URL);
                String targetHost = target.getHost();
                String homeHost = home.getHost();
                if (targetHost != null && homeHost != null && targetHost.equalsIgnoreCase(homeHost)) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, target));
                } catch (Exception ignored) {
                    // Keep app alive if no handler exists for an external URL.
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> handleWebPermission(request));
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (request == pendingWebPermission) pendingWebPermission = null;
            }

            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams params
            ) {
                finishFileChooser(null);
                clearCaptureOutput(false);
                filePathCallback = callback;
                if (params.isCaptureEnabled()) {
                    // Android's installed camera, not a third-party camera view.
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        launchSystemCamera();
                    } else {
                        requestPermissions(new String[]{Manifest.permission.CAMERA}, SYSTEM_CAPTURE_PERMISSION_REQUEST);
                    }
                } else {
                    try {
                        startActivityForResult(params.createIntent(), FILE_CHOOSER_REQUEST);
                    } catch (Exception e) {
                        finishFileChooser(null);
                        Toast.makeText(MainActivity.this, "Could not open photo picker.", Toast.LENGTH_SHORT).show();
                    }
                }
                return true;
            }
        });

        webView.loadUrl(BuildConfig.WEB_APP_URL);
        checkForUpdatesAsync(false);
    }

    private void injectSafeAreaInsets() {
        if (webView == null) return;
        float density = getResources().getDisplayMetrics().density;
        if (density <= 0f) density = 1f;
        int top = Math.round(insetTopPx / density);
        int right = Math.round(insetRightPx / density);
        int bottom = Math.round(insetBottomPx / density);
        int left = Math.round(insetLeftPx / density);
        String js = String.format(
                Locale.US,
                "(function(){var r=document.documentElement.style;" +
                        "r.setProperty('--safe-area-inset-top','%dpx');" +
                        "r.setProperty('--safe-area-inset-right','%dpx');" +
                        "r.setProperty('--safe-area-inset-bottom','%dpx');" +
                        "r.setProperty('--safe-area-inset-left','%dpx');})();",
                top, right, bottom, left
        );
        webView.post(() -> {
            if (webView != null) webView.evaluateJavascript(js, null);
        });
    }

    private class NativeBridge {
        @JavascriptInterface
        public String getVersionName() {
            return BuildConfig.VERSION_NAME;
        }

        @JavascriptInterface
        public int getVersionCode() {
            return BuildConfig.VERSION_CODE;
        }

        @JavascriptInterface
        public void checkForUpdates() {
            runOnUiThread(() -> checkForUpdatesAsync(true));
        }
    }

    private void checkForUpdatesAsync(boolean userInitiated) {
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(BuildConfig.UPDATE_MANIFEST_URL);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                conn.setUseCaches(false);
                if (conn.getResponseCode() != 200) {
                    if (userInitiated) {
                        runOnUiThread(() -> Toast.makeText(
                                MainActivity.this,
                                "You're on v" + BuildConfig.VERSION_NAME + " (build " + BuildConfig.VERSION_CODE + ").",
                                Toast.LENGTH_SHORT
                        ).show());
                    }
                    return;
                }
                String body = readStreamToString(conn.getInputStream());
                JSONObject json = new JSONObject(body);
                int remoteCode = json.optInt("versionCode", 0);
                String remoteName = json.optString("versionName", "");
                String downloadUrl = json.optString("downloadUrl", "");
                String expectedSha = json.optString("sha256", "").trim().toLowerCase(Locale.US);
                String notes = json.optString("notes", "");

                if (remoteCode > BuildConfig.VERSION_CODE && downloadUrl.startsWith("https://")) {
                    runOnUiThread(() -> promptUpdate(remoteName, remoteCode, notes, downloadUrl, expectedSha));
                } else if (userInitiated) {
                    runOnUiThread(() -> Toast.makeText(
                            MainActivity.this,
                            "Up to date: v" + BuildConfig.VERSION_NAME + " (build " + BuildConfig.VERSION_CODE + ")",
                            Toast.LENGTH_SHORT
                    ).show());
                }
            } catch (Exception e) {
                if (userInitiated) {
                    runOnUiThread(() -> Toast.makeText(
                            MainActivity.this,
                            "Could not check for updates right now.",
                            Toast.LENGTH_SHORT
                    ).show());
                }
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    private void promptUpdate(
            String remoteName,
            int remoteCode,
            String notes,
            String downloadUrl,
            String expectedSha
    ) {
        if (isFinishing() || isDestroyed()) return;
        String message = "Version v" + remoteName + " (build " + remoteCode + ") is available.";
        if (!notes.isEmpty()) {
            message += "\n\n" + notes;
        }
        new AlertDialog.Builder(this)
                .setTitle("Update available")
                .setMessage(message)
                .setPositiveButton("Download & Install", (d, w) -> downloadAndInstallApk(downloadUrl, expectedSha))
                .setNegativeButton("Later", null)
                .show();
    }

    private void downloadAndInstallApk(String downloadUrl, String expectedSha) {
        Toast.makeText(this, "Downloading update…", Toast.LENGTH_SHORT).show();
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                File dir = new File(getCacheDir(), "updates");
                if (!dir.exists()) dir.mkdirs();
                File apkFile = new File(dir, "is-it-clean-update.apk");

                URL url = new URL(downloadUrl);
                conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(30000);
                if (conn.getResponseCode() != 200) {
                    throw new Exception("HTTP " + conn.getResponseCode());
                }

                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(apkFile)) {
                    byte[] buf = new byte[16384];
                    int len;
                    while ((len = in.read(buf)) > 0) {
                        digest.update(buf, 0, len);
                        out.write(buf, 0, len);
                    }
                }

                if (!expectedSha.isEmpty()) {
                    String actualSha = bytesToHex(digest.digest());
                    if (!actualSha.equalsIgnoreCase(expectedSha)) {
                        apkFile.delete();
                        throw new Exception("Checksum mismatch");
                    }
                }

                Uri apkUri = FileProvider.getUriForFile(
                        MainActivity.this,
                        BuildConfig.APPLICATION_ID + ".fileprovider",
                        apkFile
                );
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(() -> startActivity(installIntent));
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(
                        MainActivity.this,
                        "Update download failed: " + e.getMessage(),
                        Toast.LENGTH_LONG
                ).show());
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    private static String readStreamToString(InputStream in) throws Exception {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int len;
        while ((len = in.read(buf)) > 0) baos.write(buf, 0, len);
        return new String(baos.toByteArray(), StandardCharsets.UTF_8);
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) sb.append(String.format(Locale.US, "%02x", b));
        return sb.toString();
    }

    private void handleWebPermission(PermissionRequest request) {
        boolean wantsVideo = false;
        for (String resource : request.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) {
                wantsVideo = true;
                break;
            }
        }
        if (!wantsVideo) {
            request.deny();
            return;
        }
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            return;
        }
        pendingWebPermission = request;
        requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMERA_PERMISSION_REQUEST);
    }

    private void finishFileChooser(Uri[] results) {
        ValueCallback<Uri[]> callback = filePathCallback;
        filePathCallback = null;
        if (callback != null) callback.onReceiveValue(results);
    }

    private void clearCaptureOutput(boolean keepFile) {
        if (cameraOutputUri != null) {
            revokeUriPermission(cameraOutputUri, Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        }
        if (!keepFile && cameraOutputFile != null) cameraOutputFile.delete();
        cameraOutputUri = null;
        cameraOutputFile = null;
    }

    private void launchSystemCamera() {
        if (filePathCallback == null) return;
        try {
            File dir = new File(getCacheDir(), "camera");
            if (!dir.isDirectory() && !dir.mkdirs()) throw new IllegalStateException("Camera cache unavailable");
            File[] stale = dir.listFiles();
            if (stale != null) {
                long cutoff = System.currentTimeMillis() - 86400000L;
                for (File file : stale) {
                    if (file.isFile() && file.lastModified() < cutoff) file.delete();
                }
            }
            cameraOutputFile = File.createTempFile("capture-", ".jpg", dir);
            cameraOutputUri = FileProvider.getUriForFile(this, BuildConfig.APPLICATION_ID + ".fileprovider", cameraOutputFile);
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            // A URI is needed for the original-resolution image, rather than a thumbnail.
            intent.putExtra(MediaStore.EXTRA_OUTPUT, cameraOutputUri);
            intent.setClipData(ClipData.newRawUri("Photo", cameraOutputUri));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            startActivityForResult(intent, SYSTEM_CAPTURE_REQUEST);
        } catch (Exception e) {
            clearCaptureOutput(false);
            finishFileChooser(null);
            Toast.makeText(this, "Could not open your camera app. Take a photo in Camera and import it instead.", Toast.LENGTH_LONG).show();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == SYSTEM_CAPTURE_REQUEST) {
            boolean captured = resultCode == RESULT_OK && cameraOutputUri != null
                    && cameraOutputFile != null && cameraOutputFile.length() > 0;
            Uri[] results = captured ? new Uri[]{cameraOutputUri} : null;
            // The OEM camera can return RESULT_OK with a null Intent; use our output file.
            clearCaptureOutput(captured);
            finishFileChooser(results);
            if (resultCode == RESULT_OK && !captured) {
                Toast.makeText(this, "No full-size photo returned. Import it from your gallery instead.", Toast.LENGTH_LONG).show();
            }
        } else if (requestCode == FILE_CHOOSER_REQUEST) {
            finishFileChooser(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == SYSTEM_CAPTURE_PERMISSION_REQUEST) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                launchSystemCamera();
            } else {
                finishFileChooser(null);
                Toast.makeText(this, "Camera permission denied. You can import a photo instead.", Toast.LENGTH_LONG).show();
            }
            return;
        }
        if (requestCode != CAMERA_PERMISSION_REQUEST || pendingWebPermission == null) return;

        PermissionRequest request = pendingWebPermission;
        pendingWebPermission = null;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        } else {
            request.deny();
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
        finishFileChooser(null);
        clearCaptureOutput(false);
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
