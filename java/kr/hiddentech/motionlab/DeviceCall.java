package kr.hiddentech.motionlab;

/** Carries one page request to the main thread. */
final class DeviceCall implements Runnable {
    private final MainActivity screen;
    private final String action;

    DeviceCall(MainActivity screen, String action) {
        this.screen = screen;
        this.action = action;
    }

    @Override public void run() { DeviceControls.handle(screen, action); }
}
