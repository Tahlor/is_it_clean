package com.taylorarchibald.isitclean;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.camera.core.Camera;
import androidx.camera.core.CameraInfo;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.ImageCapture;
import androidx.camera.core.ImageCaptureException;
import androidx.camera.core.Preview;
import androidx.camera.core.ZoomState;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.google.common.util.concurrent.ListenableFuture;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Locale;

/**
 * Hardware capture fallback for WebViews that expose only a basic camera.
 * Returns a single JPEG to the existing web capture/registration flow.
 */
public class LensCameraActivity extends ComponentActivity {
    private static final int CAMERA_PERMISSION = 15;
    private PreviewView previewView;
    private TextView status;
    private LinearLayout lenses, zooms;
    private Button shutter;
    private ProcessCameraProvider provider;
    private Camera camera;
    private ImageCapture imageCapture;
    private String lensKey = "rear-default";
    private float selectedZoom = 1f;
    private boolean capturing;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.BLACK);
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, insets) -> {
            androidx.core.graphics.Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });
        LinearLayout top = new LinearLayout(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        Button cancel = button("Cancel");
        cancel.setOnClickListener(v -> finish());
        top.addView(cancel);
        status = new TextView(this);
        status.setTextColor(Color.WHITE);
        status.setGravity(Gravity.CENTER);
        status.setText("Opening camera…");
        top.addView(status, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        root.addView(top);

        previewView = new PreviewView(this);
        previewView.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);
        previewView.setScaleType(PreviewView.ScaleType.FIT_CENTER);
        root.addView(previewView, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));

        lenses = strip(root);
        zooms = strip(root);
        shutter = button("Take photo");
        shutter.setEnabled(false);
        shutter.setOnClickListener(v -> takePhoto());
        root.addView(shutter);
        setContentView(root);
        ViewCompat.requestApplyInsets(root);

        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) startCamera();
        else requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMERA_PERMISSION);
    }

    private Button button(String label) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        return b;
    }

    private LinearLayout strip(LinearLayout root) {
        HorizontalScrollView scroll = new HorizontalScrollView(this);
        scroll.setFillViewport(true);
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER);
        scroll.addView(row, new HorizontalScrollView.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root.addView(scroll);
        return row;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == CAMERA_PERMISSION) {
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) startCamera();
            else { Toast.makeText(this, "Camera permission is required.", Toast.LENGTH_LONG).show(); finish(); }
        }
    }

    private void startCamera() {
        ListenableFuture<ProcessCameraProvider> future = ProcessCameraProvider.getInstance(this);
        future.addListener(() -> {
            if (isFinishing() || isDestroyed()) return;
            try {
                provider = future.get();
                ArrayList<CameraInfo> all = new ArrayList<>(provider.getAvailableCameraInfos());
                ArrayList<CameraInfo> rear = new ArrayList<>(CameraSelector.DEFAULT_BACK_CAMERA.filter(all));
                lenses.removeAllViews();
                if (!rear.isEmpty()) addLens("Rear", CameraSelector.DEFAULT_BACK_CAMERA, "rear-default");
                // Only offer additional cameras the device actually exposes.
                for (int i = 1; i < rear.size(); i++) {
                    final CameraInfo info = rear.get(i);
                    addLens("Rear " + (i + 1), new CameraSelector.Builder()
                            .addCameraFilter(infos -> infos.contains(info)
                                    ? Collections.singletonList(info) : Collections.emptyList()).build(), "rear-" + i);
                }
                if (provider.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA))
                    addLens("Front", CameraSelector.DEFAULT_FRONT_CAMERA, "front");
                String saved = getPreferences(MODE_PRIVATE).getString("lens", "rear-default");
                for (int i = 0; i < lenses.getChildCount(); i++) {
                    if (saved.equals(lenses.getChildAt(i).getTag())) {
                        lenses.getChildAt(i).performClick();
                        return;
                    }
                }
                bind(rear.isEmpty() ? CameraSelector.DEFAULT_FRONT_CAMERA : CameraSelector.DEFAULT_BACK_CAMERA,
                        rear.isEmpty() ? "front" : "rear-default");
            } catch (Exception e) { status.setText("Camera unavailable. Cancel and use the gallery."); }
        }, ContextCompat.getMainExecutor(this));
    }

    private void addLens(String label, CameraSelector selector, String key) {
        Button b = button(label);
        b.setTag(key);
        b.setOnClickListener(v -> { if (!capturing) bind(selector, key); });
        lenses.addView(b);
    }

    private void bind(CameraSelector selector, String key) {
        shutter.setEnabled(false);
        zooms.removeAllViews();
        if (camera != null) camera.getCameraInfo().getZoomState().removeObservers(this);
        try {
            provider.unbindAll();
            Preview preview = new Preview.Builder().build();
            imageCapture = new ImageCapture.Builder()
                    .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY).build();
            preview.setSurfaceProvider(previewView.getSurfaceProvider());
            camera = provider.bindToLifecycle(this, selector, preview, imageCapture);
            lensKey = key;
            for (int i = 0; i < lenses.getChildCount(); i++)
                lenses.getChildAt(i).setSelected(key.equals(lenses.getChildAt(i).getTag()));
            Camera bound = camera;
            ZoomState initial = bound.getCameraInfo().getZoomState().getValue();
            if (initial != null) {
                float desired = getPreferences(MODE_PRIVATE).getFloat("zoom-" + key, initial.getMinZoomRatio());
                populateZooms(initial);
                setZoom(Math.max(initial.getMinZoomRatio(), Math.min(initial.getMaxZoomRatio(), desired)));
            } else {
                shutter.setEnabled(true);
            }
            bound.getCameraInfo().getZoomState().observe(this, z -> {
                if (z == null || camera != bound) return;
                selectedZoom = z.getZoomRatio();
                if (zooms.getChildCount() == 0) populateZooms(z);
                status.setText(String.format(Locale.US, "%.2g×%s", selectedZoom,
                        selectedZoom < 1f ? " · Ultra-wide" : ""));
                for (int i = 0; i < zooms.getChildCount(); i++) {
                    Object tag = zooms.getChildAt(i).getTag();
                    if (tag instanceof Float) zooms.getChildAt(i).setSelected(Math.abs((Float) tag - selectedZoom) < .04f);
                }
            });
        } catch (Exception e) {
            imageCapture = null;
            status.setText("This camera is unavailable. Choose another lens.");
        }
    }

    private void populateZooms(ZoomState z) {
        zooms.removeAllViews();
        LinkedHashSet<Float> choices = new LinkedHashSet<>();
        choices.add(z.getMinZoomRatio());
        for (float v : new float[]{1f, 2f, 3f, 5f})
            if (v >= z.getMinZoomRatio() && v <= z.getMaxZoomRatio()) choices.add(v);
        for (float ratio : choices) {
            Button b = button(String.format(Locale.US, "%.2g×", ratio));
            b.setTag(ratio);
            b.setContentDescription(ratio < 1f ? "Ultra-wide " + b.getText() : b.getText());
            b.setOnClickListener(v -> { if (!capturing) setZoom(ratio); });
            zooms.addView(b);
        }
    }

    private void setZoom(float ratio) {
        if (camera == null) return;
        Camera bound = camera;
        shutter.setEnabled(false);
        ListenableFuture<Void> future = bound.getCameraControl().setZoomRatio(ratio);
        future.addListener(() -> {
            if (camera != bound || capturing || isDestroyed()) return;
            try { future.get(); }
            catch (Exception e) { status.setText("This zoom is unavailable."); }
            shutter.setEnabled(true);
        }, ContextCompat.getMainExecutor(this));
    }

    private void takePhoto() {
        if (imageCapture == null || capturing) return;
        capturing = true;
        shutter.setEnabled(false);
        File file;
        try {
            File dir = new File(getCacheDir(), "camera");
            if (!dir.exists() && !dir.mkdirs()) throw new IOException("Cache unavailable");
            File[] old = dir.listFiles();
            if (old != null) for (File f : old)
                if (System.currentTimeMillis() - f.lastModified() > 24 * 60 * 60 * 1000L) f.delete();
            file = File.createTempFile("capture-", ".jpg", dir);
        } catch (IOException e) {
            capturing = false; shutter.setEnabled(true); status.setText("Unable to save photo.");
            return;
        }

        imageCapture.setTargetRotation(previewView.getDisplay().getRotation());
        imageCapture.takePicture(new ImageCapture.OutputFileOptions.Builder(file).build(),
                ContextCompat.getMainExecutor(this), new ImageCapture.OnImageSavedCallback() {
            @Override
            public void onImageSaved(ImageCapture.OutputFileResults result) {
                getPreferences(MODE_PRIVATE).edit().putString("lens", lensKey)
                        .putFloat("zoom-" + lensKey, selectedZoom).apply();
                Intent data = new Intent();
                data.setData(FileProvider.getUriForFile(LensCameraActivity.this,
                        BuildConfig.APPLICATION_ID + ".fileprovider", file));
                data.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                setResult(RESULT_OK, data);
                finish();
            }

            @Override
            public void onError(ImageCaptureException error) {
                file.delete();
                capturing = false;
                shutter.setEnabled(true);
                status.setText("Capture failed. Try again.");
            }
        });
    }
}
