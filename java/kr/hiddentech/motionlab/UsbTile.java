package kr.hiddentech.motionlab;

import android.annotation.SuppressLint;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

/** Quick Settings switch for USB debugging. */
public final class UsbTile extends TileService {
    @Override public void onStartListening() { draw(); }

    @Override public void onClick() {
        // Never let somebody change debugging from the lock screen.
        if (isLocked()) unlockAndRun(this::toggle); else toggle();
    }

    private void toggle() {
        if (!ScaleStore.ready(this)) { openApp(); return; }
        DeviceSettings device = new DeviceSettings(this);
        boolean on = !device.isOn(DeviceSettings.USB);
        new Thread(() -> {
            device.set(DeviceSettings.USB, on);
            getMainExecutor().execute(this::draw);
        }).start();
    }

    private void draw() {
        Tile tile = getQsTile();
        if (tile == null) return;
        boolean ready = ScaleStore.ready(this);
        boolean on = new DeviceSettings(this).isOn(DeviceSettings.USB);
        tile.setState(on ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE);
        tile.setSubtitle(ready ? (on ? "켜짐" : "꺼짐") : "권한 연결 필요");
        tile.updateTile();
    }

    @SuppressLint("StartActivityAndCollapseDeprecated")
    private void openApp() {
        Intent app = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (Build.VERSION.SDK_INT >= 34)
            startActivityAndCollapse(PendingIntent.getActivity(this, 3, app, PendingIntent.FLAG_IMMUTABLE));
        else startActivityAndCollapse(app);
    }
}
