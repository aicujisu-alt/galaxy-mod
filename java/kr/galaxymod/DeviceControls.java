package kr.galaxymod;

import android.app.StatusBarManager;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.media.AudioManager;
import android.os.Build;
import android.provider.MediaStore;
import android.provider.Settings;
import android.widget.Toast;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONException;
import org.json.JSONObject;

/** Connects the device tab in index.html with DeviceSettings. */
final class DeviceControls {
    static final ExecutorService worker = Executors.newSingleThreadExecutor();
    private static String busy = "";

    private DeviceControls() { }

    /** Runs on the main thread. */
    static void handle(MainActivity screen, String action) {
        if (screen.page == null || !screen.loaded || screen.isFinishing() || action == null) return;
        switch (action) {
            case "read": show(screen, "", ""); return;
            case "wifi": open(screen, new Intent(Settings.ACTION_WIFI_SETTINGS)); return;
            case "camera": open(screen, new Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)); return;
            case "camsung": open(screen, screen.getPackageManager().getLaunchIntentForPackage(DeviceSettings.CAMSUNG)); return;
            case "tile": addTile(screen); return;
            case "pair":
                DeviceLink.setRepair(screen, true);
                open(screen, new Intent(screen, SetupActivity.class));
                return;
            default:
        }
        if (!action.matches("(usb|wireless|shutter):(on|off)|all:off|camsung:install") || !busy.isEmpty()) return;
        String row = action.substring(0, action.indexOf(':'));
        boolean on = action.endsWith(":on");
        busy = row;
        show(screen, "", "");
        DeviceSettings device = new DeviceSettings(screen, () -> !screen.hasWindowFocus());
        worker.execute(() -> {
            String problem;
            try {
                switch (row) {
                    case "usb": problem = device.set(DeviceSettings.USB, on); break;
                    case "wireless":
                        WirelessReturn.done(screen);
                        problem = device.set(DeviceSettings.WIFI, on);
                        break;
                    case "all": problem = device.allOff(); break;
                    case "camsung": problem = device.installCamsung(); break;
                    default: problem = device.setQuiet(on);
                }
            } catch (RuntimeException e) {
                problem = "BLOCKED";
            }
            String result = problem;
            screen.runOnUiThread(() -> {
                busy = "";
                show(screen, row, result.isEmpty() ? "OK" : result);
            });
        });
    }

    private static void show(MainActivity screen, String row, String result) {
        if (screen.page == null || !screen.loaded) return;
        DeviceSettings device = new DeviceSettings(screen);
        try {
            JSONObject state = new JSONObject()
                .put("ready", ScaleStore.ready(screen))
                .put("usb", device.isOn(DeviceSettings.USB))
                .put("wireless", device.isOn(DeviceSettings.WIFI))
                .put("cable", device.cable())
                .put("samsung", DeviceSettings.samsung())
                .put("shutter", device.quiet())
                .put("shutterReadable", device.shutterReadable())
                .put("camsung", device.hasCamsung())
                .put("ringer", screen.getSystemService(AudioManager.class).getRingerMode())
                .put("tile", Build.VERSION.SDK_INT >= 33)
                .put("busy", busy).put("row", row).put("result", result);
            screen.page.evaluateJavascript("window.deviceState(" + state + ")", null);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private static void open(MainActivity screen, Intent intent) {
        try {
            screen.startActivity(intent);
        } catch (RuntimeException e) {
            Toast.makeText(screen, "화면을 열지 못했어요. 직접 열어 주세요.", Toast.LENGTH_LONG).show();
        }
    }

    private static void addTile(MainActivity screen) {
        if (Build.VERSION.SDK_INT < 33) return;
        screen.getSystemService(StatusBarManager.class).requestAddTileService(
            new ComponentName(screen, UsbTile.class), "USB 디버깅",
            Icon.createWithResource(screen, screen.getResources().getIdentifier("tile_usb", "drawable", screen.getPackageName())),
            screen.getMainExecutor(), code -> {
                if (code == StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED)
                    Toast.makeText(screen, "이미 빠른 설정에 있어요.", Toast.LENGTH_SHORT).show();
            });
    }
}
