package com.taylorarchibald.isitclean;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.annotation.OptIn;
import androidx.camera.camera2.interop.Camera2CameraInfo;
import androidx.camera.camera2.interop.Camera2Interop;
import androidx.camera.camera2.interop.ExperimentalCamera2Interop;
import androidx.camera.core.Camera;
import androidx.camera.core.CameraInfo;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.CameraState;
import androidx.camera.core.ImageCapture;
import androidx.camera.core.ImageCaptureException;
import androidx.camera.core.Preview;
import androidx.camera.core.UseCaseGroup;
import androidx.camera.core.ViewPort;
import androidx.camera.core.ZoomState;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.google.common.util.concurrent.ListenableFuture;
import org.json.JSONObject;
import java.io.File;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Locale;

/** Native, same-lens guided photography. Reference and capture share a visible viewport. */
@OptIn(markerClass = ExperimentalCamera2Interop.class)
public class LensCameraActivity extends ComponentActivity {
    private static final int PERMISSION = 15;
    private PreviewView preview;
    private FrameLayout host, frame;
    private ImageView ghost;
    private Bitmap reference, outline;
    private TextView status, tip;
    private LinearLayout lenses, zooms;
    private Button shutter, unlock, outlineButton;
    private ProcessCameraProvider provider;
    private Camera camera;
    private ImageCapture capture;
    private final ArrayList<Lens> choices = new ArrayList<>();
    private Lens active;
    private JSONObject settings;
    private String savedKey = "";
    private float savedZoom = 1f, currentZoom = 1f;
    private boolean locked, zoomReady, capturing, streamReady, edges;
    private float opacity = .40f;
    private double desiredFocal, desiredEquivalent;

    private static class Lens {
        final CameraInfo info;
        final String logicalId, physicalId, key, label;
        final double focal, equivalent;
        Lens(CameraInfo info,String logicalId,String physicalId,String label,double focal,double equivalent) {
            this.info=info; this.logicalId=logicalId; this.physicalId=physicalId;
            this.key=logicalId + "|" + (physicalId == null ? "" : physicalId);
            this.label=label; this.focal=focal; this.equivalent=equivalent;
        }
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        try { settings = new JSONObject(getIntent().getStringExtra("settings")); }
        catch (Exception ex) { settings = new JSONObject(); }
        savedKey=settings.optString("key","");
        savedZoom=(float)settings.optDouble("zoom",1);
        desiredFocal=settings.optDouble("focalMm",0);
        desiredEquivalent=settings.optDouble("equivalentMm",0);
        String path=getIntent().getStringExtra("referencePath");
        if (path != null) reference=BitmapFactory.decodeFile(path);
        boolean after=settings.optBoolean("after");
        if (after && reference==null) {
            Toast.makeText(this,"Before photo could not be loaded. Guided capture cancelled.",Toast.LENGTH_LONG).show();
            finish(); return;
        }
        locked=after && !savedKey.isEmpty();

        LinearLayout root=new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL); root.setBackgroundColor(Color.rgb(12,18,15));
        ViewCompat.setOnApplyWindowInsetsListener(root,(view,insets)->{
            androidx.core.graphics.Insets bars=insets.getInsets(WindowInsetsCompat.Type.systemBars()|WindowInsetsCompat.Type.displayCutout());
            view.setPadding(bars.left,bars.top,bars.right,bars.bottom); return insets;
        });
        LinearLayout top=new LinearLayout(this); top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(10),dp(6),dp(10),dp(6));
        Button close=pillButton("✕"); close.setOnClickListener(v->finish()); top.addView(close);
        status=text("Opening camera…"); status.setGravity(Gravity.CENTER);
        top.addView(status,new LinearLayout.LayoutParams(0,dp(44),1));
        if (reference!=null) {
            outlineButton=pillButton("Edges"); outlineButton.setOnClickListener(v->toggleOutline()); top.addView(outlineButton);
        }
        root.addView(top);
        host=new FrameLayout(this); frame=new FrameLayout(this);
        host.addView(frame,new FrameLayout.LayoutParams(1,1,Gravity.CENTER));
        preview=new PreviewView(this);
        preview.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);
        preview.setScaleType(PreviewView.ScaleType.FILL_CENTER);
        frame.addView(preview,new FrameLayout.LayoutParams(-1,-1));
        ghost=new ImageView(this); ghost.setScaleType(ImageView.ScaleType.FIT_XY);
        ghost.setImageBitmap(reference); ghost.setAlpha(opacity); ghost.setVisibility(reference!=null?View.VISIBLE:View.GONE);
        frame.addView(ghost,new FrameLayout.LayoutParams(-1,-1));
        root.addView(host,new LinearLayout.LayoutParams(-1,0,1));
        host.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->fitFrame());
        preview.getPreviewStreamState().observe(this,s->{streamReady=s==PreviewView.StreamState.STREAMING; updateShutter();});

        if (reference!=null) {
            LinearLayout controls=new LinearLayout(this); controls.setGravity(Gravity.CENTER_VERTICAL);
            controls.setPadding(dp(12),dp(6),dp(12),dp(2));
            SeekBar alpha=new SeekBar(this); alpha.setMax(100); alpha.setProgress(40);
            alpha.setContentDescription("Overlay opacity");
            alpha.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
                public void onProgressChanged(SeekBar b,int p,boolean fromUser) {opacity=p/100f;ghost.setAlpha(opacity);}
                public void onStartTrackingTouch(SeekBar b) {}
                public void onStopTrackingTouch(SeekBar b) {}
            });
            controls.addView(alpha,new LinearLayout.LayoutParams(0,dp(40),1));
            Button peek=pillButton("Hold A");
            peek.setOnTouchListener((v,event)->{
                int action=event.getActionMasked();
                if(action==MotionEvent.ACTION_DOWN){ghost.setImageBitmap(reference);ghost.setAlpha(1);v.setPressed(true);return true;}
                if(action==MotionEvent.ACTION_UP||action==MotionEvent.ACTION_CANCEL){ghost.setImageBitmap(edges?outline:reference);ghost.setAlpha(opacity);v.setPressed(false);return true;}
                return true;
            });
            controls.addView(peek); root.addView(controls);
        }

        tip=text(reference==null?"Choose lens & zoom, then tap shutter.":"Align with the overlay, then tap shutter.");
        tip.setGravity(Gravity.CENTER); tip.setTextSize(12); tip.setTextColor(Color.argb(200,220,235,224));
        tip.setPadding(dp(12),dp(4),dp(12),dp(4)); root.addView(tip);
        lenses=strip(root); zooms=strip(root);
        unlock=pillButton("🔒 Same lens · Tap to unlock"); unlock.setVisibility(locked?View.VISIBLE:View.GONE);
        unlock.setOnClickListener(v->{locked=false;unlock.setVisibility(View.GONE);updateControls();refreshStatus();});
        LinearLayout.LayoutParams unlockLp=new LinearLayout.LayoutParams(-2,-2); unlockLp.gravity=Gravity.CENTER_HORIZONTAL;
        unlockLp.topMargin=dp(4);
        root.addView(unlock, unlockLp);

        FrameLayout shutterWrap=new FrameLayout(this);
        shutterWrap.setPadding(0,dp(10),0,dp(14));
        shutter=new Button(this);
        shutter.setText("");
        shutter.setContentDescription(reference==null?"Take photo":"Take aligned photo");
        GradientDrawable shutterBg=new GradientDrawable();
        shutterBg.setShape(GradientDrawable.OVAL);
        shutterBg.setColor(Color.rgb(245,252,247));
        shutterBg.setStroke(dp(4),Color.rgb(190,249,204));
        shutter.setBackground(shutterBg);
        shutter.setEnabled(false);
        shutter.setOnClickListener(v->takePhoto());
        shutterWrap.addView(shutter,new FrameLayout.LayoutParams(dp(68),dp(68),Gravity.CENTER));
        root.addView(shutterWrap,new LinearLayout.LayoutParams(-1,-2));
        setContentView(root); ViewCompat.requestApplyInsets(root);
        if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)startCamera();
        else requestPermissions(new String[]{Manifest.permission.CAMERA},PERMISSION);
    }

    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private TextView text(String value){TextView t=new TextView(this);t.setTextColor(Color.WHITE);t.setTextSize(14);t.setText(value);return t;}
    private Button button(String value){return pillButton(value);}
    private Button pillButton(String value){
        Button b=new Button(this);b.setText(value);b.setAllCaps(false);b.setTextSize(12);
        b.setTextColor(Color.WHITE);b.setPadding(dp(12),dp(6),dp(12),dp(6));
        b.setMinHeight(dp(34));b.setMinimumHeight(dp(34));b.setMinWidth(0);b.setMinimumWidth(0);
        stylePill(b,false);
        return b;
    }
    private void stylePill(View v, boolean active){
        GradientDrawable d=new GradientDrawable();d.setCornerRadius(dp(999));
        d.setColor(active?Color.rgb(190,249,204):Color.argb(46,255,255,255));
        d.setStroke(dp(1),active?Color.rgb(190,249,204):Color.argb(70,255,255,255));
        v.setBackground(d);
        if(v instanceof Button)((Button)v).setTextColor(active?Color.rgb(10,35,18):Color.WHITE);
    }
    private LinearLayout strip(LinearLayout root){
        HorizontalScrollView scroll=new HorizontalScrollView(this);scroll.setFillViewport(true);
        LinearLayout row=new LinearLayout(this);row.setGravity(Gravity.CENTER);
        scroll.addView(row,new HorizontalScrollView.LayoutParams(-2,-2));root.addView(scroll);return row;
    }
    private void fitFrame(){
        int w=host.getWidth(),h=host.getHeight();if(w<2||h<2)return;
        float ratio=reference!=null?(float)reference.getWidth()/reference.getHeight():(w>h?4f/3f:3f/4f);
        int fw=Math.min(w,Math.round(h*ratio)),fh=Math.min(h,Math.round(w/ratio));
        ViewGroup.LayoutParams old=frame.getLayoutParams();
        if(old.width!=fw||old.height!=fh)frame.setLayoutParams(new FrameLayout.LayoutParams(fw,fh,Gravity.CENTER));
    }

    private void toggleOutline(){
        if(reference==null)return;
        if(outline==null)outline=makeOutline(reference);
        edges=!edges; ghost.setImageBitmap(edges?outline:reference);
        outlineButton.setText(edges?"Ghost":"Outline");
    }
    private static Bitmap makeOutline(Bitmap source){
        int w=Math.max(1,Math.min(640,source.getWidth())),h=Math.max(1,Math.round(source.getHeight()*(float)w/source.getWidth()));
        Bitmap small=Bitmap.createScaledBitmap(source,w,h,true);
        int[] in=new int[w*h],out=new int[w*h],gray=new int[w*h];small.getPixels(in,0,w,0,0,w,h);
        for(int i=0;i<in.length;i++){int p=in[i];gray[i]=(77*Color.red(p)+150*Color.green(p)+29*Color.blue(p))>>8;}
        for(int y=1;y<h-1;y++)for(int x=1;x<w-1;x++){int i=y*w+x;
            int dx=gray[i+1]-gray[i-1],dy=gray[i+w]-gray[i-w];
            if(Math.abs(dx)+Math.abs(dy)>35)out[i]=Color.argb(255,72,255,233);
        }
        Bitmap b=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);b.setPixels(out,0,w,0,0,w,h);return b;
    }

    @Override public void onRequestPermissionsResult(int r,String[] p,int[] grants){
        super.onRequestPermissionsResult(r,p,grants);
        if(r==PERMISSION){if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)startCamera();else finish();}
    }

    private double[] optics(CameraManager manager,String id){
        try{
            CameraCharacteristics c=manager.getCameraCharacteristics(id);
            float[] f=c.get(CameraCharacteristics.LENS_INFO_AVAILABLE_FOCAL_LENGTHS);
            SizeF sz=c.get(CameraCharacteristics.SENSOR_INFO_PHYSICAL_SIZE);
            if(f!=null&&f.length>0&&f[0]>0){
                double eq=sz==null?0:43.2666*f[0]/Math.hypot(sz.getWidth(),sz.getHeight());
                return new double[]{f[0],eq};
            }
        }catch(Exception ignored){}
        return new double[]{0,0};
    }
    private String opticalLabel(double mm){
        if(mm<=0)return "Lens";
        if(mm<=18)return "UW ("+Math.round(mm)+"mm)";
        if(mm<=35)return "Wide ("+Math.round(mm)+"mm)";
        return "Tele ("+Math.round(mm)+"mm)";
    }

    private void startCamera(){
        ListenableFuture<ProcessCameraProvider> future=ProcessCameraProvider.getInstance(this);
        future.addListener(()->{
            if(isFinishing()||isDestroyed())return;
            try{
                provider=future.get(); choices.clear(); lenses.removeAllViews();
                CameraManager manager=(CameraManager)getSystemService(Context.CAMERA_SERVICE);
                for(CameraInfo info:provider.getAvailableCameraInfos()){
                    Camera2CameraInfo ci=Camera2CameraInfo.from(info);String id=ci.getCameraId();
                    Integer facing=ci.getCameraCharacteristic(CameraCharacteristics.LENS_FACING);
                    boolean rear=facing!=null&&facing==CameraCharacteristics.LENS_FACING_BACK;
                    boolean front=facing!=null&&facing==CameraCharacteristics.LENS_FACING_FRONT;
                    if(!rear&&!front)continue;
                    double[] op=optics(manager,id);
                    choices.add(new Lens(info,id,null,rear?"Main":"Front",op[0],op[1]));
                    if(rear&&Build.VERSION.SDK_INT>=28){
                        try{
                            for(String physical:manager.getCameraCharacteristics(id).getPhysicalCameraIds()){
                                double[] o=optics(manager,physical);
                                choices.add(new Lens(info,id,physical,opticalLabel(o[1]),o[0],o[1]));
                            }
                        }catch(Exception ignored){}
                    }
                }
                if(choices.isEmpty()){status.setText("No camera available");return;}
                for(Lens lens:choices){
                    Button b=button(lens.label);b.setTag(lens.key);b.setOnClickListener(v->{if(!locked&&!capturing)bind(lens,1f);});
                    LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-2,-2);lp.setMargins(dp(4),dp(2),dp(4),dp(2));
                    lenses.addView(b,lp);
                }
                Lens first=null;
                for(Lens l:choices)if(l.key.equals(savedKey)){first=l;break;}
                if(first==null&&locked){
                    locked=false;unlock.setVisibility(View.GONE);
                    tip.setText("Saved camera unavailable. Select a matching lens manually, or go back and use phone Camera.");
                }
                if(first==null&&desiredFocal>0){
                    double best=.16;
                    for(Lens l:choices)if(l.physicalId!=null&&l.focal>0){
                        double score=Math.abs(l.focal-desiredFocal)/desiredFocal;
                        if(desiredEquivalent>0&&l.equivalent>0)score+=Math.abs(l.equivalent-desiredEquivalent)/desiredEquivalent*.25;
                        if(score<best){first=l;best=score;}
                    }
                }
                if(first==null&&reference==null){
                    String pref=getPreferences(MODE_PRIVATE).getString("key","");
                    for(Lens l:choices)if(l.key.equals(pref)){first=l;savedZoom=getPreferences(MODE_PRIVATE).getFloat("zoom",1);break;}
                }
                if(first==null){
                    for(Lens l:choices)if(l.physicalId==null&&l.label.equals("Main")){first=l;break;}
                    if(first==null)first=choices.get(0);
                }
                final Lens selected=first;
                final float zoom=selected.key.equals(savedKey)||reference==null?savedZoom:1f;
                preview.post(()->bindWhenReady(selected,zoom,0));
            }catch(Exception e){status.setText("Camera unavailable. Back to phone Camera.");}
        },ContextCompat.getMainExecutor(this));
    }

    private void bindWhenReady(Lens lens,float zoom,int tries){
        if(isFinishing()||isDestroyed())return;
        if(preview.getViewPort()==null&&tries<40){preview.postDelayed(()->bindWhenReady(lens,zoom,tries+1),50);return;}
        bind(lens,zoom);
    }
    private void bind(Lens lens,float requested){
        if(provider==null)return;
        zoomReady=false;streamReady=false;updateShutter();
        if(camera!=null){camera.getCameraInfo().getZoomState().removeObservers(this);camera.getCameraInfo().getCameraState().removeObservers(this);}
        try{
            provider.unbindAll();
            Preview.Builder pb=new Preview.Builder();
            ImageCapture.Builder cb=new ImageCapture.Builder().setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY);
            if(lens.physicalId!=null&&Build.VERSION.SDK_INT>=28){
                new Camera2Interop.Extender<>(pb).setPhysicalCameraId(lens.physicalId);
                new Camera2Interop.Extender<>(cb).setPhysicalCameraId(lens.physicalId);
            }
            Preview pv=pb.build();pv.setSurfaceProvider(preview.getSurfaceProvider());
            capture=cb.build();
            CameraSelector selector=new CameraSelector.Builder().addCameraFilter(infos->{
                for(CameraInfo i:infos)if(Camera2CameraInfo.from(i).getCameraId().equals(lens.logicalId))return Collections.singletonList(i);
                return Collections.emptyList();
            }).build();
            ViewPort vp=preview.getViewPort();
            if(vp==null)throw new IllegalStateException("Preview not laid out");
            UseCaseGroup group=new UseCaseGroup.Builder().addUseCase(pv).addUseCase(capture).setViewPort(vp).build();
            camera=provider.bindToLifecycle(this,selector,group);
            active=lens;
            Camera bound=camera;
            ZoomState z=bound.getCameraInfo().getZoomState().getValue();
            if(z==null)throw new IllegalStateException("Camera zoom unavailable");
            currentZoom=z.getZoomRatio();
            // Physical Camera2 selection is the optical lens; use 1x relative zoom by default.
            float wanted=Math.max(z.getMinZoomRatio(),Math.min(z.getMaxZoomRatio(),requested));
            if(locked&&Math.abs(wanted-requested)>.025f){locked=false;unlock.setVisibility(View.GONE);tip.setText("Saved zoom unavailable; select a matching view manually.");}
            populateZooms(z);updateControls();
            bound.getCameraInfo().getZoomState().observe(this,value->{if(camera==bound&&value!=null){currentZoom=value.getZoomRatio();refreshStatus();updateControls();}});
            bound.getCameraInfo().getCameraState().observe(this,value->{
                if(camera==bound&&value.getError()!=null){zoomReady=false;updateShutter();status.setText("Camera unavailable. Unlock or choose another lens.");}
            });
            setZoom(wanted);
        }catch(Exception e){
            camera=null;capture=null;active=null;zoomReady=false;locked=false;unlock.setVisibility(View.GONE);updateControls();updateShutter();
            status.setText("Lens unavailable. Choose another lens or go back.");
        }
    }
    private void populateZooms(ZoomState z){
        zooms.removeAllViews();LinkedHashSet<Float> vals=new LinkedHashSet<>();
        if(active!=null&&active.physicalId==null&&z.getMinZoomRatio()<.99f)vals.add(z.getMinZoomRatio());
        for(float x:new float[]{1,2,3,5})if(x>=z.getMinZoomRatio()&&x<=z.getMaxZoomRatio())vals.add(x);
        if(vals.isEmpty())vals.add(z.getMinZoomRatio());
        if(locked&&savedZoom>=z.getMinZoomRatio()&&savedZoom<=z.getMaxZoomRatio())vals.add(savedZoom);
        for(float ratio:vals){
            Button b=button(String.format(Locale.US,"%.2g×",ratio));b.setTag(ratio);
            b.setOnClickListener(v->{if(!locked&&!capturing)setZoom(ratio);});
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-2,-2);lp.setMargins(dp(4),dp(2),dp(4),dp(2));
            zooms.addView(b,lp);
        }
    }
    private void updateControls(){
        for(int i=0;i<lenses.getChildCount();i++){View b=lenses.getChildAt(i);boolean selected=active!=null&&active.key.equals(b.getTag());b.setSelected(selected);b.setEnabled(!locked&&!capturing);stylePill(b,selected);b.setAlpha(locked&&!selected?0.45f:1f);}
        for(int i=0;i<zooms.getChildCount();i++){View b=zooms.getChildAt(i);boolean selected=Math.abs((Float)b.getTag()-currentZoom)<.04f;b.setSelected(selected);b.setEnabled(!locked&&!capturing);stylePill(b,selected);b.setAlpha(locked&&!selected?0.45f:1f);}
        unlock.setEnabled(!capturing);
    }
    private void refreshStatus(){
        if(active!=null)status.setText(active.label+" · "+String.format(Locale.US,"%.2g×",currentZoom)+(locked?" · Same settings":""));
    }
    private void setZoom(float ratio){
        if(camera==null)return;Camera bound=camera;
        zoomReady=false;updateShutter();
        ListenableFuture<Void> f=bound.getCameraControl().setZoomRatio(ratio);
        f.addListener(()->{
            if(camera!=bound||isDestroyed())return;
            try{f.get();zoomReady=true;refreshStatus();}
            catch(Exception e){zoomReady=false;locked=false;unlock.setVisibility(View.GONE);updateControls();status.setText("Zoom unavailable. Choose another lens.");}
            updateShutter();
        },ContextCompat.getMainExecutor(this));
    }
    private void updateShutter(){
        if(shutter!=null){
            boolean ok=zoomReady&&streamReady&&!capturing&&capture!=null;
            shutter.setEnabled(ok);
            shutter.setAlpha(ok?1f:0.4f);
        }
    }
    private void takePhoto(){
        if(capture==null||active==null||!zoomReady||!streamReady||capturing)return;
        capturing=true;updateShutter();updateControls();
        final File file;final Lens chosen=active;final float zoom=currentZoom;
        try{
            File dir=new File(getCacheDir(),"camera");if(!dir.isDirectory()&&!dir.mkdirs())throw new IllegalStateException("Cache unavailable");
            File[] files=dir.listFiles();if(files!=null)for(File old:files)if(old.isFile()&&old.lastModified()<System.currentTimeMillis()-86400000L)old.delete();
            file=File.createTempFile("guided-capture-",".jpg",dir);
        }catch(Exception e){capturing=false;updateShutter();updateControls();status.setText("Unable to save photo.");return;}
        capture.setTargetRotation(preview.getDisplay().getRotation());
        capture.takePicture(new ImageCapture.OutputFileOptions.Builder(file).build(),ContextCompat.getMainExecutor(this),new ImageCapture.OnImageSavedCallback(){
            @Override public void onImageSaved(ImageCapture.OutputFileResults result){
                try{
                    if(file.length()==0)throw new IllegalStateException("Empty photo");
                    JSONObject info=new JSONObject();info.put("key",chosen.key);info.put("zoom",zoom);info.put("label",chosen.label);
                    if(chosen.physicalId!=null)info.put("physicalId",chosen.physicalId);
                    getPreferences(MODE_PRIVATE).edit().putString("key",chosen.key).putFloat("zoom",zoom).apply();
                    Intent data=new Intent().setData(FileProvider.getUriForFile(LensCameraActivity.this,BuildConfig.APPLICATION_ID+".fileprovider",file));
                    data.putExtra("guidedCameraInfo",info.toString());data.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    setResult(RESULT_OK,data);finish();
                }catch(Exception e){file.delete();capturing=false;updateShutter();updateControls();status.setText("Unable to return photo.");}
            }
            @Override public void onError(ImageCaptureException error){file.delete();capturing=false;updateShutter();updateControls();status.setText("Capture failed. Try again.");}
        });
    }
}
