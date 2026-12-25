package kr.galaxymod;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Log;
import io.github.muntashirakon.adb.AdbPairingRequiredException;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.function.BooleanSupplier;

/** Reads and changes the debugging and shutter settings. Changes block, so call them off the main thread. */
final class DeviceSettings {
    static final String USB = "adb_enabled";
    static final String WIFI = "adb_wifi_enabled";
    static final String CAMSUNG = "android.com.ericswpark.camsung";
    static final String SHUTTER = "csc_pref_camera_forced_shuttersound_key";

    private final Context app;
    private final ContentResolver resolver;
    private final SharedPreferences prefs;

    /** True while a system window, such as the network permission, covers the app. */
    private final BooleanSupplier covered;

    DeviceSettings(Context context) { this(context, () -> false); }

    DeviceSettings(Context context, BooleanSupplier covered) {
        this.covered = covered;
        app = context.getApplicationContext();
        resolver = app.getContentResolver();
        prefs = app.getSharedPreferences("device", 0);
    }

    boolean isOn(String key) {
        return Settings.Global.getInt(resolver, key, 0) == 1;
    }

    /** Returns "" on success, otherwise a reason code for the page. */
    String set(String key, boolean on) {
        if (!ScaleStore.ready(app)) return "PERMISSION";
        if (isOn(key) == on) return "";
        if (on && WIFI.equals(key) && !onWifi()) return "NO_WIFI";
        try {
            Settings.Global.putInt(resolver, key, on ? 1 : 0);
        } catch (RuntimeException e) {
            return "BLOCKED";
        }
        // The system can revert a refused change a moment later.
        SystemClock.sleep(600);
        // On a new network the value stays off until the person answers the system prompt.
        long end = SystemClock.elapsedRealtime() + 30000;
        while (isOn(key) != on && covered.getAsBoolean() && SystemClock.elapsedRealtime() < end) {
            SystemClock.sleep(100);
            if (!covered.getAsBoolean()) SystemClock.sleep(900);
        }
        if (isOn(key) == on) return "";
        return on && WIFI.equals(key) ? "WIFI_REFUSED" : "BLOCKED";
    }

    String allOff() {
        String wifi = set(WIFI, false);
        String usb = set(USB, false);
        return usb.isEmpty() ? wifi : usb;
    }

    boolean onWifi() {
        ConnectivityManager net = app.getSystemService(ConnectivityManager.class);
        for (Network each : net.getAllNetworks()) {
            NetworkCapabilities about = net.getNetworkCapabilities(each);
            if (about != null && about.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) return true;
        }
        return false;
    }

    boolean cable() {
        Intent state = app.registerReceiver(null, new IntentFilter("android.hardware.usb.action.USB_STATE"));
        return state != null && state.getBooleanExtra("connected", false);
    }

    static boolean samsung() {
        return "samsung".equalsIgnoreCase(Build.MANUFACTURER);
    }

    /** Whether this phone lets the app read the shutter setting itself. */
    boolean shutterReadable() {
        try {
            Settings.System.getString(resolver, SHUTTER);
            return true;
        } catch (RuntimeException e) {
            return false;
        }
    }

    /** True when the forced shutter sound is off. */
    boolean quiet() {
        try {
            return "0".equals(Settings.System.getString(resolver, SHUTTER));
        } catch (RuntimeException e) {
            // Hidden from apps on this system: use the value the shell last confirmed.
            return "0".equals(prefs.getString("shutter_seen", ""));
        }
    }

    String setQuiet(boolean on) { return throughShell((client, port) -> exchange(client, port, on)); }

    /** Installs the bundled camsung app. Android refuses it outside ADB because it targets an old version. */
    String installCamsung() { return throughShell(this::install); }

    boolean hasCamsung() {
        try {
            app.getPackageManager().getPackageInfo(CAMSUNG, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    private interface Job { String run(OnDevice client, int port) throws Exception; }

    private String throughShell(Job job) {
        if (!ScaleStore.ready(app)) return "PERMISSION";
        if (!Identity.file(app).exists()) return "PAIR";
        if (!onWifi()) return "NO_WIFI";
        // Still on from a job that was cut off does not count as switched on by the person.
        boolean before = isOn(WIFI) && !WirelessReturn.due(app);
        try {
            if (!before) {
                WirelessReturn.expect(app);
                String refused = set(WIFI, true);
                if (!refused.isEmpty()) return refused;
            }
            return overShell(job);
        } finally {
            if (!before) set(WIFI, false);
        }
    }

    private String overShell(Job job) {
        Handler main = new Handler(Looper.getMainLooper());
        boolean found = false;
        try {
            OnDevice client = new OnDevice(app);
            long end = SystemClock.elapsedRealtime() + 15000;
            while (SystemClock.elapsedRealtime() < end) {
                // Discovery reports a service once, possibly with the port of an earlier session.
                // Start over after a refusal to pick up the current port.
                LocalPorts ports = new LocalPorts(app, () -> { });
                main.post(ports::start);
                try {
                    for (int i = 0; i < 40 && ports.connection == 0; i++) Thread.sleep(100);
                    if (ports.connection == 0) continue;
                    found = true;
                    return job.run(client, ports.connection);
                } catch (IOException refused) {
                    Thread.sleep(500);
                } finally {
                    main.post(ports::stop);
                }
            }
            return found ? "NO_CONNECT" : "NO_PORT";
        } catch (AdbPairingRequiredException e) {
            return "PAIR";
        } catch (Exception | LinkageError e) {
            return "NO_CONNECT";
        }
    }

    private String exchange(OnDevice client, int port, boolean on) throws Exception {
        String get = "settings get system " + SHUTTER;
        String old = client.shell(port, get);
        if (!old.matches("null|[0-9]{1,3}")) return "REJECTED";
        if (on && !"0".equals(old) && !prefs.edit().putString("shutter_original", old).commit()) return "REJECTED";
        String target = on ? "0" : restoreValue(prefs.getString("shutter_original", null));
        String put = "null".equals(target) ? "settings delete system " + SHUTTER
            : "settings put system " + SHUTTER + " " + target;
        String now = client.shell(port, put + " >/dev/null 2>&1; " + get);
        prefs.edit().putString("shutter_seen", now).commit();
        return now.equals(target) ? "" : "REJECTED";
    }

    private String install(OnDevice client, int port) throws Exception {
        // The shell cannot read the private folder of the app, but it can read this one.
        File copy = new File(app.getExternalFilesDir(null), "camsung.apk");
        try {
            try (InputStream in = app.getAssets().open("camsung.apk")) {
                Files.copy(in, copy.toPath(), StandardCopyOption.REPLACE_EXISTING);
            }
            String said;
            try {
                said = client.shell(port, "cat '" + copy + "' | pm install -r "
                    + (Build.VERSION.SDK_INT >= 34 ? "--bypass-low-target-sdk-block " : "")
                    + "-S " + copy.length() + " 2>&1", 90000);
            } catch (IOException e) {
                // A lost reply does not mean that the installation failed.
                if (hasCamsung()) return "";
                throw e;
            }
            if (said.contains("Success") && hasCamsung()) return "";
            Log.w("CamsungInstall", said);
            return said.contains("VERIFICATION") || said.contains("ABORTED") || said.contains("RESTRICTED")
                || said.contains("User restriction")
                ? "INSTALL_BLOCKED" : "INSTALL_FAILED";
        } finally {
            copy.delete();
        }
    }

    /** Without a usable backup, go back to the forced sound that Korean phones ship with. */
    static String restoreValue(String saved) {
        return saved == null || "0".equals(saved) ? "1" : saved;
    }
}
