package kr.galaxymod;

import android.annotation.SuppressLint;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.os.SystemClock;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

/** Quick Settings switch for USB debugging. */
public final class UsbTile extends TileService {
    private static volatile boolean busy;
    private static long outdated;

    @Override public void onStartListening() {
        // The panel opens with the state of last time. A tap that comes right away was meant for that one.
        Tile tile = getQsTile();
        boolean on = new DeviceSettings(this).isOn(DeviceSettings.USB);
        if (tile != null && on != (tile.getState() == Tile.STATE_ACTIVE)) outdated = SystemClock.elapsedRealtime() + 700;
        draw();
    }

    @Override public void onClick() {
        if (SystemClock.elapsedRealtime() < outdated) return;
        // Never let somebody change debugging from the lock screen.
        if (isLocked()) unlockAndRun(this::toggle); else toggle();
    }

    private void toggle() {
        if (!ScaleStore.ready(this)) { openApp(); return; }
        // A second quick tap would switch it straight back.
        if (busy) return;
        busy = true;
        DeviceSettings device = new DeviceSettings(this);
        boolean on = !device.isOn(DeviceSettings.USB);
        draw(on);
        new Thread(() -> {
            device.set(DeviceSettings.USB, on);
            getMainExecutor().execute(() -> {
                busy = false;
                draw();
            });
        }).start();
    }

    private void draw() { draw(new DeviceSettings(this).isOn(DeviceSettings.USB)); }

    private void draw(boolean on) {
        Tile tile = getQsTile();
        if (tile == null) return;
        boolean ready = ScaleStore.ready(this);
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
