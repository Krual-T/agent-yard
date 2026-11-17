import java.lang.reflect.Method;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.LongSupplier;

/** Root-only Android 16 adapter. Connects an existing ID without replacing its configuration. */
public final class WifiReconnect {
    private static final String CALLER = "com.android.shell";
    private final Object service;
    private final Class<?> api;
    private final LongSupplier elapsedMillis;

    WifiReconnect(Object service, Class<?> api, LongSupplier elapsedMillis) {
        this.service = service;
        this.api = api;
        this.elapsedMillis = elapsedMillis;
    }

    private Object call(String name, Class<?>[] types, Object... args) throws Exception {
        return api.getMethod(name, types).invoke(service, args);
    }

    private List<?> list(Object slice) throws Exception {
        if (slice == null) throw new IllegalStateException();
        return (List<?>) slice.getClass().getMethod("getList").invoke(slice);
    }

    private Object saved(String ssid) throws Exception {
        Map<Integer, Object> matches = new HashMap<>();
        Object slice = call("getConfiguredNetworks",
                new Class<?>[]{String.class, String.class, boolean.class}, CALLER, null, false);
        for (Object config : list(slice)) {
            Class<?> type = config.getClass();
            if (("\"" + ssid + "\"").equals(type.getField("SSID").get(config))) {
                matches.put(type.getField("networkId").getInt(config), config);
            }
        }
        if (matches.size() != 1) return null;
        Object config = matches.values().iterator().next();
        return config.getClass().getField("allowAutojoin").getBoolean(config) ? config : null;
    }

    private boolean disconnected() throws Exception {
        if ((Integer) call("getWifiEnabledState", new Class<?>[]{}) != 3) return false;
        Object info = call("getConnectionInfo", new Class<?>[]{String.class, String.class},
                CALLER, null);
        if (info == null) throw new IllegalStateException();
        String state = info.getClass().getMethod("getSupplicantState").invoke(info).toString();
        int id = (Integer) info.getClass().getMethod("getNetworkId").invoke(info);
        return id == -1 && (state.equals("DISCONNECTED") || state.equals("INACTIVE")
                || state.equals("UNINITIALIZED") || state.equals("INTERFACE_DISABLED"));
    }

    private boolean visible(String ssid) throws Exception {
        Object slice = call("getScanResults", new Class<?>[]{String.class, String.class},
                CALLER, null);
        long now = elapsedMillis.getAsLong();
        for (Object scan : list(slice)) {
            Class<?> type = scan.getClass();
            long age = now - type.getField("timestamp").getLong(scan) / 1000;
            if (ssid.equals(type.getField("SSID").get(scan)) && age >= 0 && age <= 30000) {
                return true;
            }
        }
        return false;
    }

    void check(String ssid) throws Exception {
        api.getMethod("enableNetwork", int.class, boolean.class, String.class);
        api.getMethod("startScan", String.class, String.class);
        call("getWifiEnabledState", new Class<?>[]{});
        call("getConnectionInfo", new Class<?>[]{String.class, String.class}, CALLER, null);
        list(call("getScanResults", new Class<?>[]{String.class, String.class}, CALLER, null));
        if (saved(ssid) == null) throw new IllegalStateException();
    }

    String recover(String ssid) throws Exception {
        if (!disconnected()) return "skipped";
        Object config = saved(ssid);
        if (config == null) return "skipped";
        if (!visible(ssid)) {
            if (!(Boolean) call("startScan", new Class<?>[]{String.class, String.class},
                    CALLER, null)) return "not-visible";
            Thread.sleep(3000);
        }
        if (!visible(ssid) || !disconnected()) return "skipped";
        // Re-read the ID and autojoin preference immediately before connecting.
        Object current = saved(ssid);
        if (current == null) return "skipped";
        int id = current.getClass().getField("networkId").getInt(current);
        if (id != config.getClass().getField("networkId").getInt(config)) return "skipped";
        if (!(Boolean) call("enableNetwork", new Class<?>[]{int.class, boolean.class, String.class},
                id, true, CALLER)) throw new IllegalStateException();
        return "requested";
    }

    public static void main(String[] args) {
        try {
            if (args.length != 2 || !(args[0].equals("check") || args[0].equals("recover"))
                    || (Integer) Class.forName("android.os.Process").getMethod("myUid").invoke(null) != 0) {
                System.exit(2);
            }
            Object binder = Class.forName("android.os.ServiceManager")
                    .getMethod("getService", String.class).invoke(null, "wifi");
            Class<?> api = Class.forName("android.net.wifi.IWifiManager");
            Object service = Class.forName("android.net.wifi.IWifiManager$Stub")
                    .getMethod("asInterface", Class.forName("android.os.IBinder")).invoke(null, binder);
            Method clock = Class.forName("android.os.SystemClock").getMethod("elapsedRealtime");
            WifiReconnect wifi = new WifiReconnect(service, api, () -> {
                try { return (Long) clock.invoke(null); }
                catch (Exception e) { throw new IllegalStateException(); }
            });
            if (args[0].equals("check")) {
                wifi.check(args[1]);
                System.out.println("ready");
            } else {
                System.out.println(wifi.recover(args[1]));
            }
        } catch (Exception e) {
            // Exceptions can contain SSIDs or framework internals; expose a fixed diagnostic.
            System.err.println("[HHU_LOGIN] Saved Wi-Fi recovery unavailable.");
            System.exit(1);
        }
    }
}
