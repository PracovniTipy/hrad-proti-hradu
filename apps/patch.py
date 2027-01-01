"""Úprava vygenerovaného Android projektu pro další hry BrosWars (Castle Dimension,
Castle Stack, Kartlot): orientace, celá obrazovka, verze a podpis.
Použití: python3 patch.py <složka_projektu> <app.json>  (spouští GitHub Actions)"""
import os, re, sys, json, pathlib
proj = pathlib.Path(sys.argv[1]); cfg = json.load(open(sys.argv[2]))
root = proj / 'android'
run = int(os.environ.get('BUILD_NUMBER', '1'))
orient = {'landscape': 'sensorLandscape', 'portrait': 'sensorPortrait'}.get(cfg['orient'], 'fullSensor')
bg = 'FF' + cfg['bg'].lstrip('#').upper()

man = root / 'app/src/main/AndroidManifest.xml'
m = man.read_text()
if 'screenOrientation' not in m:
    m = m.replace('<activity', f'<activity android:screenOrientation="{orient}"', 1)
if 'android.hardware.screen.landscape' not in m:
    m = m.replace('<application', '<uses-feature android:name="android.hardware.screen.landscape" android:required="false"/>\n    <uses-feature android:name="android.hardware.screen.portrait" android:required="false"/>\n    <application', 1)
if cfg.get('admobAppId') and 'gms.ads.APPLICATION_ID' not in m:
    m = re.sub(r'(<application\b[^>]*>)', r'\1\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="' + cfg['admobAppId'] + '"/>', m, count=1)
    if 'com.google.android.gms.permission.AD_ID' not in m:
        m = m.replace('<application', '<uses-permission android:name="com.google.android.gms.permission.AD_ID"/>\n    <application', 1)
man.write_text(m)

act = next(root.glob('app/src/main/java/**/MainActivity.java'))
pkg = re.search(r'package ([\w.]+);', act.read_text()).group(1)
act.write_text(f'''package {pkg};

import android.os.Bundle;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {{
    private static final int BG = 0x{bg};

    @Override
    public void onCreate(Bundle savedInstanceState) {{
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setBackgroundColor(BG);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WebView wv = getBridge().getWebView();
        wv.getSettings().setTextZoom(100);
        wv.getSettings().setMediaPlaybackRequiresUserGesture(false);
        wv.setBackgroundColor(BG);
        ViewCompat.setOnApplyWindowInsetsListener(wv, (v, insets) -> {{
            Insets c = insets.getInsets(WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.systemBars());
            ViewGroup.LayoutParams lp = v.getLayoutParams();
            if (lp instanceof ViewGroup.MarginLayoutParams) {{
                ViewGroup.MarginLayoutParams mm = (ViewGroup.MarginLayoutParams) lp;
                if (mm.leftMargin != c.left || mm.topMargin != c.top || mm.rightMargin != c.right || mm.bottomMargin != c.bottom) {{
                    mm.setMargins(c.left, c.top, c.right, c.bottom);
                    v.setLayoutParams(mm);
                }}
            }}
            return WindowInsetsCompat.CONSUMED;
        }});
        hideBars();
    }}

    @Override
    public void onResume() {{ super.onResume(); hideBars(); }}

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {{ super.onWindowFocusChanged(hasFocus); if (hasFocus) hideBars(); }}

    private void hideBars() {{
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }}
}}
''')

if cfg.get('edge'):
    # hra sahá až za výřez displeje; šířku výřezu dostane přes window.BWInsets
    j = act.read_text()
    a = j.index('        ViewCompat.setOnApplyWindowInsetsListener'); z = j.index('        hideBars();', a)
    j = j[:a] + '''        if (android.os.Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams wl = getWindow().getAttributes();
            wl.layoutInDisplayCutoutMode = android.os.Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(wl);
        }
        wv.addJavascriptInterface(new InsetsBridge(), "BWInsets");
        ViewCompat.setOnApplyWindowInsetsListener(wv, (v, insets) -> {
            Insets c = insets.getInsets(WindowInsetsCompat.Type.displayCutout());
            float d = getResources().getDisplayMetrics().density;
            String s = (c.left / d) + "," + (c.top / d) + "," + (c.right / d) + "," + (c.bottom / d);
            if (!s.equals(cut)) { cut = s; wv.post(() -> wv.evaluateJavascript("window.dispatchEvent(new Event('resize'))", null)); }
            return WindowInsetsCompat.CONSUMED;
        });
''' + j[z:]
    j = j.replace('    @Override\n    public void onCreate', '''    private static volatile String cut = "0,0,0,0";

    public static class InsetsBridge {
        @android.webkit.JavascriptInterface
        public String get() { return cut; }
    }

    @Override
    public void onCreate''', 1)
    act.write_text(j)

g = root / 'app/build.gradle'
b = g.read_text()
b = re.sub(r'versionCode \d+', f'versionCode {run}', b)
b = re.sub(r'versionName "[^"]*"', f'versionName "1.0.{run}"', b)
ks = os.environ.get('KS_PATH'); pw = os.environ.get('KS_PASS'); alias = os.environ.get('KS_ALIAS', 'hrad')
if ks and 'signingConfigs' not in b:
    sign = f'''    signingConfigs {{
        release {{
            storeFile file("{ks}")
            storePassword "{pw}"
            keyAlias "{alias}"
            keyPassword "{pw}"
        }}
    }}
    buildTypes {{'''
    b = b.replace('    buildTypes {', sign, 1)
    b = re.sub(r'(release \{\s*\n\s*minifyEnabled false)', r'\1\n            signingConfig signingConfigs.release', b, count=1)
g.write_text(b)
print(cfg['appName'], 'Android projekt upraven, verze', run)
