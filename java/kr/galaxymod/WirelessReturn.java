package kr.galaxymod;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.SystemClock;

/**
 * Switches wireless debugging off again after the app borrowed it. As a job it keeps the app from being frozen in the
 * background until then, and Android starts it once more if the app was closed halfway.
 */
public final class WirelessReturn extends JobService {
    private static final String DUE = "wireless_due";
    private static final int ID = 1;

    private static SharedPreferences prefs(Context context) { return context.getSharedPreferences("device", 0); }

    static boolean due(Context context) { return prefs(context).getBoolean(DUE, false); }

    static void done(Context context) { prefs(context).edit().remove(DUE).commit(); }

    /** Call before switching wireless debugging on for a moment. */
    static void expect(Context context) {
        prefs(context).edit().putBoolean(DUE, true).commit();
        schedule(context);
    }

    /** Catches up when neither the app nor the job could finish, such as after a forced stop. */
    static void resume(Context context) {
        if (due(context) && context.getSystemService(JobScheduler.class).getPendingJob(ID) == null) schedule(context);
    }

    private static void schedule(Context context) {
        JobInfo.Builder job = new JobInfo.Builder(ID, new ComponentName(context, WirelessReturn.class))
            .setBackoffCriteria(10000, JobInfo.BACKOFF_POLICY_LINEAR);
        if (Build.VERSION.SDK_INT >= 31) job.setExpedited(true); else job.setMinimumLatency(0);
        context.getSystemService(JobScheduler.class).schedule(job.build());
    }

    @Override public boolean onStartJob(JobParameters job) {
        // The single worker gets here after the change that needs wireless debugging.
        DeviceControls.worker.execute(() -> {
            if (due(this)) {
                DeviceSettings device = new DeviceSettings(this);
                device.set(DeviceSettings.WIFI, false);
                // Android up to 16 writes "on" when it learns the port, which can be just after the switch went off.
                SystemClock.sleep(2000);
                device.set(DeviceSettings.WIFI, false);
                done(this);
            }
            jobFinished(job, false);
        });
        return true;
    }

    @Override public boolean onStopJob(JobParameters job) { return true; }
}
