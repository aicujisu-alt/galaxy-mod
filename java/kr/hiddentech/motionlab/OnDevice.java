package kr.hiddentech.motionlab;

import android.content.Context;
import android.os.Build;
import android.os.SystemClock;
import io.github.muntashirakon.adb.AbsAdbConnectionManager;
import io.github.muntashirakon.adb.AdbStream;
import java.io.IOException;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.util.Queue;
import java.util.concurrent.TimeUnit;
import java.util.function.BooleanSupplier;

/** ADB client that only ever talks to this phone. */
final class OnDevice extends AbsAdbConnectionManager {
    private static final String HOST = "127.0.0.1";
    private final Identity identity;

    OnDevice(Context context) throws Exception {
        identity = new Identity(context);
        setApi(Build.VERSION.SDK_INT);
        setTimeout(3200, TimeUnit.MILLISECONDS);
        setThrowOnUnauthorised(true);
    }

    @Override protected PrivateKey getPrivateKey() { return identity.key; }
    @Override protected Certificate getCertificate() { return identity.certificate; }
    @Override protected String getDeviceName() { return "MotionLab@localhost"; }

    private static boolean valid(int port) { return port >= 1024 && port <= 65535; }

    boolean pairHere(int port, String code) throws Exception {
        return valid(port) && code.matches("[0-9]{6}") && pair(HOST, port, code);
    }

    boolean authorize(Context context, int port, BooleanSupplier active) throws Exception {
        if (!valid(port) || !active.getAsBoolean()) return false;
        try {
            if (!connect(HOST, port) || !active.getAsBoolean()) return false;
            try (AdbStream stream = openStream("shell:pm grant " + context.getPackageName()
                    + " android.permission.WRITE_SECURE_SETTINGS")) {
                for (int i = 0; i < 40 && !ScaleStore.ready(context); i++) {
                    if (stream.isClosed() && i >= 5) break;
                    Thread.sleep(50);
                }
            }
            if (!ScaleStore.ready(context)) return false;
            DeviceLink.setRepair(context, false);
            return true;
        } finally {
            hangUp();
        }
    }

    /** Runs one fixed command and returns its output. */
    String shell(int port, String command) throws Exception { return shell(port, command, 4000); }

    String shell(int port, String command, long wait) throws Exception {
        if (!valid(port) || !connect(HOST, port)) throw new IOException("connect");
        try (AdbStream stream = openStream("shell:" + command + "; echo @")) {
            // The bundled library was shrunk without its read methods, so take replies from its queue.
            Field field = AdbStream.class.getDeclaredField("mReadQueue");
            field.setAccessible(true);
            Queue<?> queue = (Queue<?>) field.get(stream);
            StringBuilder all = new StringBuilder();
            long end = SystemClock.elapsedRealtime() + wait;
            while (SystemClock.elapsedRealtime() < end) {
                Object part;
                synchronized (queue) { part = queue.poll(); }
                if (part != null) all.append(new String((byte[]) part, StandardCharsets.UTF_8));
                int mark = all.indexOf("@");
                if (mark >= 0) return all.substring(0, mark).trim();
                if (part == null) Thread.sleep(20);
            }
            throw new IOException("reply");
        } finally {
            hangUp();
        }
    }

    private void hangUp() {
        try { disconnect(); } catch (Exception ignored) { }
    }
}
