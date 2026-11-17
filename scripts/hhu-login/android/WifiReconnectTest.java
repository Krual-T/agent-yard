import java.util.Arrays;
import java.util.List;

/** Offline behavior tests; all calls use an in-memory Wi-Fi service. */
public final class WifiReconnectTest {
    public static final class Slice {
        private final List<?> values;
        Slice(Object... values) { this.values = Arrays.asList(values); }
        public List<?> getList() { return values; }
    }
    public static final class Config {
        public String SSID = "\"Hohai University\"";
        public int networkId = 0;
        public boolean allowAutojoin = true;
        public int macRandomizationSetting = 0;
        public String proxy = "keep-existing-proxy";
    }
    public static final class Info {
        public int id = -1;
        public String state = "DISCONNECTED";
        public int getNetworkId() { return id; }
        public String getSupplicantState() { return state; }
    }
    public static final class Scan {
        public String SSID = "Hohai University";
        public long timestamp = 99000000;
    }
    public static final class FakeWifi {
        int enabled = 3, connections, scans, infoCalls;
        boolean race;
        final Config config = new Config();
        final Info info = new Info();
        final Scan scan = new Scan();
        public int getWifiEnabledState() { return enabled; }
        public Info getConnectionInfo(String caller, String feature) {
            if (race && ++infoCalls == 2) { info.id = 1; info.state = "COMPLETED"; }
            return info;
        }
        public Slice getConfiguredNetworks(String caller, String feature, boolean own) {
            // Android exposes open/OWE variants of the same saved network ID.
            return new Slice(config, config);
        }
        public Slice getScanResults(String caller, String feature) { return new Slice(scan); }
        public boolean startScan(String caller, String feature) { scans++; return false; }
        public boolean enableNetwork(int id, boolean connect, String caller) {
            if (id != 0 || !connect) throw new AssertionError();
            connections++;
            return true;
        }
    }
    private static String recover(FakeWifi fake) throws Exception {
        return new WifiReconnect(fake, FakeWifi.class, () -> 100000L).recover("Hohai University");
    }
    private static void skipped(FakeWifi fake) throws Exception {
        recover(fake);
        if (fake.connections != 0) throw new AssertionError("unexpected Wi-Fi switch");
    }
    public static void main(String[] args) throws Exception {
        int tests = 0;
        FakeWifi f = new FakeWifi();
        new WifiReconnect(f, FakeWifi.class, () -> 100000L).check("Hohai University");
        if (f.connections != 0 || f.scans != 0) throw new AssertionError("check mutated Wi-Fi");
        tests++;
        if (!recover(f).equals("requested") || f.connections != 1
                || f.config.macRandomizationSetting != 0 || !f.config.proxy.equals("keep-existing-proxy")) {
            throw new AssertionError("saved configuration replaced");
        }
        tests++;
        f = new FakeWifi(); f.enabled = 1; skipped(f); tests++;
        f = new FakeWifi(); f.info.id = 1; f.info.state = "COMPLETED"; skipped(f); tests++;
        f = new FakeWifi(); f.info.state = "ASSOCIATING"; skipped(f); tests++;
        f = new FakeWifi(); f.config.allowAutojoin = false; skipped(f); tests++;
        f = new FakeWifi(); f.config.SSID = "\"another network\""; skipped(f); tests++;
        f = new FakeWifi(); f.scan.timestamp = 0; skipped(f); tests++;
        f = new FakeWifi(); f.scan.SSID = "another network"; skipped(f); tests++;
        f = new FakeWifi(); f.race = true; skipped(f); tests++;
        System.out.println("Wi-Fi recovery checks passed: " + tests);
    }
}
