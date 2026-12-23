package kr.hiddentech.motionlab;

import android.content.Context;
import java.io.File;

/** Tracks whether the saved ADB key has to be paired again. Files, because setup is another process. */
final class DeviceLink {
    private DeviceLink() { }

    private static File mark(Context context) {
        return new File(context.getNoBackupFilesDir(), "adb.repair");
    }

    static void setRepair(Context context, boolean needed) {
        File mark = mark(context);
        try {
            if (needed) mark.createNewFile(); else mark.delete();
        } catch (java.io.IOException ignored) { }
    }

    /** Replaces the plain permission check in the setup flow so that pairing can run again. */
    static boolean ready(Context context) {
        return ScaleStore.ready(context) && !mark(context).exists();
    }
}
