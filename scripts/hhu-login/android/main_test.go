package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"testing"
	"time"
)

var ctx = context.Background()
var testWifi = wifi{defaultSSID, "aabbccddeeff", "10.113.1.2"}

func testLanding(s string, body string) landing {
	u, _ := url.Parse(s)
	return landing{u, []byte(body)}
}
func offline() landing {
	return testLanding("http://123.123.123.123/", `top.self.location.href='http://eportal.hhu.edu.cn/eportal/index.jsp?wlanuserip=10.113.1.2&nas=1'`)
}

type fakePortal struct {
	online                                               bool
	loginCalls, logoutCalls, infoCalls                   int
	limit                                                bool
	info                                                 apiResult
	reject, noConfirm, lostLogin, alwaysLost, lostLogout bool
	onInfo                                               func()
	probeCalls                                           int
}

func (f *fakePortal) probe(context.Context) (landing, error) {
	f.probeCalls++
	if f.online {
		return testLanding("http://10.96.0.155/eportal/./success.jsp?userIndex=pad-session", "ok"), nil
	}
	return offline(), nil
}

func (f *fakePortal) post(_ context.Context, method string, _ []byte) (apiResult, error) {
	switch method {
	case "login":
		f.loginCalls++
		if f.limit && f.loginCalls == 1 {
			return apiResult{Result: "fail", Message: "limit_users_Err"}, nil
		}
		if f.reject {
			return apiResult{Result: "fail", Message: "denied"}, nil
		}
		if !f.noConfirm && !f.alwaysLost {
			f.online = true
		}
		if f.lostLogin || f.alwaysLost {
			return apiResult{}, errTransport
		}
		return apiResult{Result: "success"}, nil
	case "getOnlineUserInfo":
		f.infoCalls++
		if f.onInfo != nil {
			f.onInfo()
		}
		return f.info, nil
	case "logout":
		f.logoutCalls++
		if f.lostLogout {
			return apiResult{}, errTransport
		}
		return apiResult{Result: "success"}, nil
	}
	return apiResult{}, errPortal
}

func fixture(t *testing.T) (*engine, *fakePortal, *bytes.Buffer) {
	t.Helper()
	log := new(bytes.Buffer)
	f := &fakePortal{info: apiResult{Result: "wait", Username: "student", MAC: "aa:bb:cc:dd:ee:ff", Index: "old-pad-session"}}
	e := &engine{cfg: config{defaultSSID, "student", "test password $'中文", "中国移动"}, file: filepath.Join(t.TempDir(), "session.json"),
		wifi: func(context.Context) (wifi, error) { return testWifi, nil }, probe: f.probe, post: f.post,
		now: func() time.Time { return time.Unix(1000, 0) }, wait: func(context.Context, time.Duration) error { return nil }, log: log}
	return e, f, log
}

func putOld(t *testing.T, e *engine) {
	t.Helper()
	if err := saveState(e.file, session{Username: e.cfg.Username, MAC: testWifi.MAC, Index: "old-pad-session"}); err != nil {
		t.Fatal(err)
	}
}

func TestOnlineDoesNotAuthenticate(t *testing.T) {
	e, f, log := fixture(t)
	f.online = true
	if e.run(ctx, false) != 0 || f.loginCalls != 0 || f.logoutCalls != 0 {
		t.Fatal("online check submitted authentication")
	}
	s, err := loadState(e.file)
	if err != nil || s.Index != "pad-session" || s.MAC != testWifi.MAC || s.Username != e.cfg.Username {
		t.Fatal("Pad session was not recorded")
	}
	st, _ := os.Stat(e.file)
	if st.Mode().Perm() != 0600 {
		t.Fatal("session permissions")
	}
	for _, secret := range []string{e.cfg.Username, e.cfg.Password, "pad-session", testWifi.MAC} {
		if strings.Contains(log.String(), secret) {
			t.Fatal("sensitive data in log")
		}
	}
}

func TestCheckDoesNotWriteOrNeedCredentials(t *testing.T) {
	for _, online := range []bool{false, true} {
		t.Run(map[bool]string{false: "needs-login", true: "online"}[online], func(t *testing.T) {
			e, f, _ := fixture(t)
			f.online = online
			e.cfg.Username = ""
			e.cfg.Password = ""
			want := 10
			if online {
				want = 0
			}
			if code := e.run(ctx, true); code != want {
				t.Fatalf("check exit=%d", code)
			}
			entries, _ := os.ReadDir(filepath.Dir(e.file))
			if len(entries) != 0 || f.loginCalls != 0 || f.logoutCalls != 0 {
				t.Fatal("check had side effects")
			}
		})
	}
	c, err := readConfig(filepath.Join(t.TempDir(), "absent.json"), true)
	if err != nil || c.SSID != defaultSSID || c.Password != "" {
		t.Fatal("read-only default config")
	}
}

func TestOtherNetworkMakesNoHTTPRequest(t *testing.T) {
	e, f, _ := fixture(t)
	e.wifi = func(context.Context) (wifi, error) { w := testWifi; w.SSID = "another network"; return w, nil }
	if e.run(ctx, false) != 0 || f.probeCalls != 0 || f.loginCalls != 0 {
		t.Fatal("HTTP on another network")
	}
	if e.run(ctx, true) != 11 {
		t.Fatal("read-only network classification")
	}
}

func TestSuccessfulAuthenticationRequiresConfirmation(t *testing.T) {
	e, f, _ := fixture(t)
	if e.run(ctx, false) != 0 || f.loginCalls != 1 {
		t.Fatal("normal login failed")
	}
	s, _ := loadState(e.file)
	if s.Index != "pad-session" {
		t.Fatal("confirmed session missing")
	}
	e, f, _ = fixture(t)
	f.noConfirm = true
	if e.run(ctx, false) != 1 || f.loginCalls != 3 {
		t.Fatal("unconfirmed response accepted")
	}
	if _, err := os.Stat(e.file); !errors.Is(err, os.ErrNotExist) {
		t.Fatal("unconfirmed session remembered")
	}
}

func TestLostLoginResponseProbesBeforeRetrying(t *testing.T) {
	e, f, _ := fixture(t)
	f.lostLogin = true
	if e.run(ctx, false) != 0 || f.loginCalls != 1 {
		t.Fatal("duplicate submission after lost success response")
	}
}

func TestTransientFailuresHaveBoundedRetries(t *testing.T) {
	e, f, _ := fixture(t)
	f.alwaysLost = true
	if e.run(ctx, false) != 1 || f.loginCalls != 3 {
		t.Fatal("retry count is not bounded")
	}
}

func TestRejectedAuthenticationCoolsDown(t *testing.T) {
	e, f, _ := fixture(t)
	f.reject = true
	if e.run(ctx, false) != 1 || f.loginCalls != 1 {
		t.Fatal("rejected login retried")
	}
	s, _ := loadState(e.file)
	if s.LoginRetryAfter != 1300 {
		t.Fatal("missing login cooldown")
	}
	if e.run(ctx, false) != 0 || f.loginCalls != 1 {
		t.Fatal("cooldown ignored")
	}
}

func TestNetworkChangesBeforeCredentials(t *testing.T) {
	e, f, _ := fixture(t)
	reads := 0
	e.wifi = func(context.Context) (wifi, error) {
		reads++
		w := testWifi
		if reads > 1 {
			w.IP = "10.113.1.3"
		}
		return w, nil
	}
	if e.run(ctx, false) != 0 || f.loginCalls != 0 {
		t.Fatal("credentials submitted after network change")
	}
}

func TestOwnSessionRecoveryAndIndependentCooldowns(t *testing.T) {
	e, f, _ := fixture(t)
	putOld(t, e)
	f.limit = true
	if e.run(ctx, false) != 0 || f.loginCalls != 2 || f.infoCalls != 1 || f.logoutCalls != 1 {
		t.Fatal("own session not recovered once")
	}
	s, _ := loadState(e.file)
	if s.Index != "pad-session" || s.LoginRetryAfter != 0 || s.LogoutRetryAfter != 1300 {
		t.Fatal("cooldown or new session incorrect")
	}
	before := f.infoCalls
	if ok, err := e.recover(ctx, &s, testWifi); ok || err != nil || f.infoCalls != before {
		t.Fatal("logout cooldown was reset by successful authentication")
	}
}

func TestRecoveryRejectsUnconfirmedIdentity(t *testing.T) {
	for _, field := range []string{"username", "mac", "index", "result", "missing", "local-account", "local-mac"} {
		t.Run(field, func(t *testing.T) {
			e, f, _ := fixture(t)
			putOld(t, e)
			f.limit = true
			s, _ := loadState(e.file)
			switch field {
			case "username":
				f.info.Username = "another-user"
			case "mac":
				f.info.MAC = "11:22:33:44:55:66"
			case "index":
				f.info.Index = "another-session"
			case "result":
				f.info.Result = "fail"
			case "missing":
				s.Index = ""
			case "local-account":
				s.Username = "old-account"
			case "local-mac":
				s.MAC = "112233445566"
			}
			if err := saveState(e.file, s); err != nil {
				t.Fatal(err)
			}
			if e.run(ctx, false) != 1 || f.logoutCalls != 0 || f.loginCalls != 1 {
				t.Fatal("unconfirmed session was released")
			}
		})
	}
}

func TestLostLogoutResponsePersistsCooldown(t *testing.T) {
	e, f, _ := fixture(t)
	putOld(t, e)
	f.limit = true
	f.lostLogout = true
	if e.run(ctx, false) != 1 || f.logoutCalls != 1 {
		t.Fatal("lost logout response handling")
	}
	s, _ := loadState(e.file)
	if s.LogoutRetryAfter != 1300 || s.LoginRetryAfter != 1300 || s.Index != "old-pad-session" {
		t.Fatal("cooldowns were not persisted")
	}
	if ok, err := e.recover(ctx, &s, testWifi); ok || err != nil || f.logoutCalls != 1 {
		t.Fatal("logout was repeated")
	}
}

func TestNetworkChangesDuringSessionQuery(t *testing.T) {
	e, f, _ := fixture(t)
	putOld(t, e)
	f.limit = true
	f.onInfo = func() {
		e.wifi = func(context.Context) (wifi, error) { w := testWifi; w.MAC = "112233445566"; return w, nil }
	}
	if e.run(ctx, false) != 0 || f.logoutCalls != 0 {
		t.Fatal("logout after connection changed")
	}
}

func TestCorruptStateStopsSubmissions(t *testing.T) {
	e, f, _ := fixture(t)
	if err := os.WriteFile(e.file, []byte("invalid"), 0600); err != nil {
		t.Fatal(err)
	}
	if e.run(ctx, false) != 1 || f.probeCalls != 0 || f.loginCalls != 0 {
		t.Fatal("corrupt cooldown state ignored")
	}
}

func TestConcurrentChecksDoNotSubmit(t *testing.T) {
	e, f, _ := fixture(t)
	first, err := lock(filepath.Join(filepath.Dir(e.file), "login.lock"))
	if err != nil {
		t.Fatal(err)
	}
	defer first.Close()
	if e.run(ctx, false) != 0 || f.probeCalls != 0 || f.loginCalls != 0 {
		t.Fatal("concurrent work was not skipped")
	}
	second, err := lock(filepath.Join(filepath.Dir(e.file), "login.lock"))
	if second != nil {
		second.Close()
	}
	if !errors.Is(err, syscall.EWOULDBLOCK) {
		t.Fatal("lock is not exclusive")
	}
}

func TestWifiSnapshotParser(t *testing.T) {
	body := []byte("Wifi is enabled\n==== ClientModeManager instance: iface=wlan0 ====\nWifi is connected to \"Hohai University\"\nWifiInfo: SSID: \"Hohai University\", BSSID: 11:22:33:44:55:66, MAC: aa:bb:cc:dd:ee:ff, IP: /10.113.1.2, Supplicant state: COMPLETED, RSSI: -44\n")
	w, err := parseWifi(body)
	if err != nil || w != testWifi {
		t.Fatal("real Android status shape was not parsed")
	}
	for _, old := range []string{"aa:bb:cc:dd:ee:ff", "10.113.1.2", "COMPLETED"} {
		if _, err := parseWifi([]byte(strings.ReplaceAll(string(body), old, "unknown"))); err == nil {
			t.Fatal("invalid snapshot accepted")
		}
	}
	if w, err := parseWifi([]byte("Wifi is disabled")); err != nil || w.SSID != "" {
		t.Fatal("disabled Wi-Fi classification")
	}
}

func TestPortalOriginAndPathAreExact(t *testing.T) {
	for _, s := range []string{"http://evil.example/eportal/success.jsp", "http://10.96.0.155/eportal/success.jsp.evil", "http://10.96.0.155:8080/eportal/success.jsp", "http://user@10.96.0.155/eportal/success.jsp"} {
		if testLanding(s, "ok").online() {
			t.Fatal("unexpected origin accepted")
		}
	}
	for _, target := range []string{"http://evil.example/eportal/index.jsp?a=b", "http://eportal.hhu.edu.cn:8080/eportal/index.jsp?a=b", "http://eportal.hhu.edu.cn/eportal/other.jsp?a=b"} {
		p := testLanding("http://123.123.123.123/", `top.self.location.href='`+target+`'`)
		if _, err := p.loginQuery(); err == nil {
			t.Fatal("unexpected login target accepted")
		}
	}
}

func TestDoubleEncodingAndSecretTransport(t *testing.T) {
	if got := doubleEncode("a b+/$'中文"); got != "a%2520b%252B%252F%2524%2527%25E4%25B8%25AD%25E6%2596%2587" {
		t.Fatalf("encoding=%s", got)
	}
	e, _, _ := fixture(t)
	payload := loginPayload(e.cfg, "a=b&c=1")
	values, err := url.ParseQuery(string(payload))
	if err != nil {
		t.Fatal(err)
	}
	for key, want := range map[string]string{"userId": e.cfg.Username, "password": e.cfg.Password, "service": e.cfg.Service, "queryString": "a=b&c=1"} {
		got, err := url.QueryUnescape(values.Get(key))
		if err != nil || got != want {
			t.Fatalf("double encoding mismatch for %s", key)
		}
	}
	tr := transport{run: func(_ context.Context, program string, args []string, input []byte) ([]byte, error) {
		joined := strings.Join(args, " ")
		if program != "/system/bin/curl" || !strings.Contains(joined, "--interface wlan0") || !strings.Contains(joined, "--resolve eportal.hhu.edu.cn:80:10.96.0.155") || !strings.Contains(joined, "--noproxy *") || strings.Contains(joined, "--location") {
			t.Fatal("portal transport settings incorrect")
		}
		if !bytes.Equal(input, payload) || strings.Contains(joined, e.cfg.Password) || strings.Contains(joined, doubleEncode(e.cfg.Password)) {
			t.Fatal("secret was not supplied through stdin")
		}
		return []byte(`{"result":"success"}`), nil
	}}
	if _, err := tr.post(ctx, "login", payload); err != nil {
		t.Fatal(err)
	}
}

func TestReadOnlyConfigDropsCredentials(t *testing.T) {
	file := filepath.Join(t.TempDir(), "config.json")
	data, _ := json.Marshal(config{defaultSSID, "student", "test-password", "中国移动"})
	if err := os.WriteFile(file, data, 0600); err != nil {
		t.Fatal(err)
	}
	c, err := readConfig(file, true)
	if err != nil || c.Username != "" || c.Password != "" || c.Service != "" {
		t.Fatal("check retained credentials")
	}
}
