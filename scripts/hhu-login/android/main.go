// HHU's eportal protocol and KernelSU background service.
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"net"
	"net/url"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"regexp"
	"strings"
	"syscall"
	"time"
)

const (
	version     = "1.1.0"
	defaultSSID = "Hohai University"
	portalIP    = "10.96.0.155"
	portalHost  = "eportal.hhu.edu.cn"
	apiURL      = "http://eportal.hhu.edu.cn/eportal/InterFace.do?method="
)

var (
	errNetwork     = errors.New("Wi-Fi state unavailable")
	errChanged     = errors.New("Wi-Fi changed; no submission")
	errTransport   = errors.New("portal request failed")
	errPortal      = errors.New("unexpected portal response")
	errRejected    = errors.New("login rejected; authentication paused")
	errState       = errors.New("session state unavailable")
	errConfig      = errors.New("configuration unavailable")
	wifiMAC        = regexp.MustCompile(`(?:^|, )MAC: ([0-9a-fA-F:]{17})(?:,|$)`)
	wifiIP         = regexp.MustCompile(`(?:^|, )IP: /([0-9.]+)(?:,|$)`)
	redirectScript = regexp.MustCompile(`top\.self\.location\.href\s*=\s*['"]([^'"]+)['"]`)
)

type config struct {
	SSID     string `json:"ssid"`
	Username string `json:"username"`
	Password string `json:"password"`
	Service  string `json:"service"`
}

type session struct {
	Username         string `json:"userId"`
	MAC              string `json:"userMac"`
	Index            string `json:"userIndex"`
	LoginRetryAfter  int64  `json:"loginRetryAfter"`
	LogoutRetryAfter int64  `json:"logoutRetryAfter"`
}

type wifi struct{ SSID, MAC, IP string }
type landing struct {
	URL  *url.URL
	Body []byte
}
type apiResult struct {
	Result   string `json:"result"`
	Message  string `json:"message"`
	Username string `json:"userId"`
	MAC      string `json:"userMac"`
	Index    string `json:"userIndex"`
}

type runner func(context.Context, string, []string, []byte) ([]byte, error)

func systemRun(ctx context.Context, name string, args []string, input []byte) ([]byte, error) {
	cmd := exec.CommandContext(ctx, name, args...)
	cmd.Stdin = bytes.NewReader(input)
	cmd.WaitDelay = time.Second
	// Neither stderr nor a command's errors (which can include private URLs) are logged.
	return cmd.Output()
}

func normalizeMAC(s string) string {
	s = strings.ToLower(strings.NewReplacer(":", "", "-", "").Replace(s))
	if len(s) != 12 || strings.Trim(s, "0123456789abcdef") != "" || s == "020000000000" || s == "000000000000" {
		return ""
	}
	return s
}

func parseWifi(body []byte) (wifi, error) {
	s := string(body)
	if strings.Contains(s, "Wifi is disabled") || strings.Contains(s, "Wifi is not connected") {
		return wifi{}, nil
	}
	if !strings.Contains(s, "Wifi is enabled") || !strings.Contains(s, "iface=wlan0") {
		return wifi{}, errNetwork
	}
	ssid := ""
	var info []string
	for _, line := range strings.Split(s, "\n") {
		if strings.HasPrefix(line, `Wifi is connected to "`) && strings.HasSuffix(line, `"`) {
			ssid = strings.TrimSuffix(strings.TrimPrefix(line, `Wifi is connected to "`), `"`)
		}
		if strings.HasPrefix(line, "WifiInfo: ") {
			info = append(info, line)
		}
	}
	if len(info) != 1 || ssid == "" || !strings.Contains(info[0], "Supplicant state: COMPLETED") {
		return wifi{}, errNetwork
	}
	m, ip := wifiMAC.FindStringSubmatch(info[0]), wifiIP.FindStringSubmatch(info[0])
	if len(m) != 2 || len(ip) != 2 {
		return wifi{}, errNetwork
	}
	address := net.ParseIP(ip[1])
	if address == nil || address.To4() == nil || address.IsUnspecified() || normalizeMAC(m[1]) == "" {
		return wifi{}, errNetwork
	}
	return wifi{ssid, normalizeMAC(m[1]), ip[1]}, nil
}

func readWifi(ctx context.Context) (wifi, error) {
	ctx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	body, err := systemRun(ctx, "/system/bin/cmd", []string{"wifi", "status"}, nil)
	if err != nil {
		return wifi{}, errNetwork
	}
	return parseWifi(body)
}

func portalOrigin(u *url.URL) bool {
	return u != nil && u.Scheme == "http" && u.User == nil && u.Fragment == "" &&
		(u.Port() == "" || u.Port() == "80") && (u.Hostname() == portalIP || u.Hostname() == portalHost)
}

func (p landing) online() bool {
	return portalOrigin(p.URL) && path.Clean(p.URL.Path) == "/eportal/success.jsp"
}

func (p landing) loginQuery() (string, error) {
	if p.URL == nil || p.URL.Scheme != "http" || p.URL.Hostname() != "123.123.123.123" ||
		(p.URL.Port() != "" && p.URL.Port() != "80") || p.URL.User != nil {
		return "", errPortal
	}
	m := redirectScript.FindSubmatch(p.Body)
	if len(m) != 2 {
		return "", errPortal
	}
	u, err := url.Parse(string(m[1]))
	if err != nil || !portalOrigin(u) || path.Clean(u.Path) != "/eportal/index.jsp" || u.RawQuery == "" {
		return "", errPortal
	}
	return u.RawQuery, nil
}

func doubleEncode(s string) string {
	encode := func(v string) string { return strings.ReplaceAll(url.QueryEscape(v), "+", "%20") }
	return encode(encode(s))
}

func loginPayload(c config, query string) []byte {
	return []byte("userId=" + doubleEncode(c.Username) + "&password=" + doubleEncode(c.Password) +
		"&service=" + doubleEncode(c.Service) + "&queryString=" + doubleEncode(query) +
		"&operatorPwd=&operatorUserId=&validcode=&passwordEncrypt=false")
}

type transport struct{ run runner }

func (t transport) request(ctx context.Context, target string, data []byte, follow bool) ([]byte, error) {
	ctx, cancel := context.WithTimeout(ctx, 6*time.Second)
	defer cancel()
	args := []string{"-q", "-4", "--noproxy", "*", "--interface", "wlan0", "--resolve", portalHost + ":80:" + portalIP,
		"--connect-timeout", "2", "--max-time", "5", "--silent", "--show-error", "--fail",
		"--proto", "=http", "--proto-redir", "=http", "--max-filesize", "1048576",
		"--user-agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36"}
	if follow {
		args = append(args, "--location", "--max-redirs", "4", "--write-out", "\n%{url_effective}")
	}
	if data != nil {
		args = append(args, "--header", "Content-Type: application/x-www-form-urlencoded; charset=UTF-8", "--data-binary", "@-")
	}
	args = append(args, target)
	body, err := t.run(ctx, "/system/bin/curl", args, data)
	if err != nil {
		return nil, errTransport
	}
	return body, nil
}

func (t transport) probe(ctx context.Context) (landing, error) {
	body, err := t.request(ctx, "http://"+portalIP, nil, true)
	if err != nil {
		return landing{}, err
	}
	n := bytes.LastIndexByte(body, '\n')
	if n <= 0 {
		return landing{}, errPortal
	}
	u, err := url.Parse(strings.TrimSpace(string(body[n+1:])))
	if err != nil {
		return landing{}, errPortal
	}
	return landing{u, body[:n]}, nil
}

func (t transport) post(ctx context.Context, method string, payload []byte) (apiResult, error) {
	body, err := t.request(ctx, apiURL+method, payload, false)
	if err != nil {
		return apiResult{}, err
	}
	var result apiResult
	if json.Unmarshal(body, &result) != nil || result.Result == "" {
		return apiResult{}, errPortal
	}
	return result, nil
}

func loadState(file string) (session, error) {
	data, err := os.ReadFile(file)
	if errors.Is(err, os.ErrNotExist) {
		return session{}, nil
	}
	var state session
	if err != nil || json.Unmarshal(data, &state) != nil {
		return session{}, errState
	}
	return state, nil
}

func saveState(file string, state session) error {
	return saveJSON(file, state)
}

func saveJSON(file string, value any) error {
	data, err := json.Marshal(value)
	if err != nil {
		return errState
	}
	f, err := os.CreateTemp(filepath.Dir(file), ".session-")
	if err != nil {
		return errState
	}
	defer os.Remove(f.Name())
	_, err = f.Write(data)
	if err == nil {
		err = f.Sync()
	}
	closeErr := f.Close()
	if err == nil {
		err = closeErr
	}
	if err == nil {
		err = os.Rename(f.Name(), file)
	}
	if err == nil {
		dir, openErr := os.Open(filepath.Dir(file))
		if openErr != nil {
			return errState
		}
		err = dir.Sync()
		dir.Close()
	}
	if err != nil {
		return errState
	}
	return nil
}

func lock(file string) (*os.File, error) {
	f, err := os.OpenFile(file, os.O_CREATE|os.O_RDWR, 0600)
	if err != nil {
		return nil, errState
	}
	if err = syscall.Flock(int(f.Fd()), syscall.LOCK_EX|syscall.LOCK_NB); err != nil {
		f.Close()
		return nil, err
	}
	return f, nil
}

type engine struct {
	cfg     config
	file    string
	wifi    func(context.Context) (wifi, error)
	probe   func(context.Context) (landing, error)
	post    func(context.Context, string, []byte) (apiResult, error)
	now     func() time.Time
	wait    func(context.Context, time.Duration) error
	log     io.Writer
	prepare func(context.Context) error
}

func (e *engine) note(s string) { fmt.Fprintf(e.log, "[HHU_LOGIN] %s\n", s) }

func (e *engine) unchanged(ctx context.Context, before wifi) error {
	after, err := e.wifi(ctx)
	if err != nil {
		return err
	}
	if after != before {
		return errChanged
	}
	return nil
}

func (e *engine) remember(ctx context.Context, state *session, w wifi, p landing) error {
	if err := e.unchanged(ctx, w); err != nil {
		return err
	}
	state.Username, state.MAC, state.Index = e.cfg.Username, w.MAC, p.URL.Query().Get("userIndex")
	state.LoginRetryAfter = 0
	return saveState(e.file, *state)
}

func (e *engine) recover(ctx context.Context, state *session, w wifi) (bool, error) {
	if state.Index == "" || state.Username != e.cfg.Username || state.MAC != w.MAC || e.now().Unix() < state.LogoutRetryAfter {
		return false, nil
	}
	payload := []byte(url.Values{"userIndex": {state.Index}}.Encode())
	info, err := e.post(ctx, "getOnlineUserInfo", payload)
	if err != nil {
		return false, err
	}
	if (info.Result != "success" && info.Result != "wait") || info.Index != state.Index || info.Username != state.Username || normalizeMAC(info.MAC) != w.MAC {
		return false, nil
	}
	if err := e.unchanged(ctx, w); err != nil {
		return false, err
	}
	state.LogoutRetryAfter = e.now().Unix() + 300
	if err := saveState(e.file, *state); err != nil {
		return false, err
	}
	result, err := e.post(ctx, "logout", payload)
	if err != nil {
		return false, err
	}
	if result.Result != "success" {
		return false, nil
	}
	state.Index, state.LoginRetryAfter = "", 0
	if err := saveState(e.file, *state); err != nil {
		return false, err
	}
	e.note("Verified own session released; retrying authentication.")
	return true, nil
}

func (e *engine) attempt(ctx context.Context, state *session, check bool) (int, error) {
	w, err := e.wifi(ctx)
	if err != nil {
		return 1, err
	}
	if w.SSID != e.cfg.SSID {
		e.note("Target Wi-Fi is not associated; authentication skipped.")
		return 11, nil
	}
	p, err := e.probe(ctx)
	if err != nil {
		return 1, err
	}
	if p.online() {
		if !check {
			if err = e.remember(ctx, state, w, p); err != nil {
				return 1, err
			}
		}
		e.note("Portal session is authenticated.")
		return 0, nil
	}
	query, err := p.loginQuery()
	if err != nil {
		return 1, err
	}
	if check {
		e.note("Portal authentication is required.")
		return 10, nil
	}
	if e.now().Unix() < state.LoginRetryAfter {
		e.note("Authentication is cooling down.")
		return 0, nil
	}
	if err = e.unchanged(ctx, w); err != nil {
		return 1, err
	}
	e.note("Submitting portal authentication.")
	result, err := e.post(ctx, "login", loginPayload(e.cfg, query))
	if err != nil {
		return 1, err
	}
	if result.Result == "success" {
		confirmed, err := e.probe(ctx)
		if err != nil {
			return 1, err
		}
		if !confirmed.online() {
			return 1, errPortal
		}
		if err = e.remember(ctx, state, w, confirmed); err != nil {
			return 1, err
		}
		e.note("Login successful; portal session confirmed.")
		return 0, nil
	}
	if result.Result != "fail" {
		return 1, errPortal
	}
	if err = e.unchanged(ctx, w); err != nil {
		return 1, err
	}
	if strings.Contains(strings.ToLower(result.Message), "limit_users_err") {
		recovered, recoverErr := e.recover(ctx, state, w)
		if errors.Is(recoverErr, errChanged) || errors.Is(recoverErr, errNetwork) || errors.Is(recoverErr, errState) {
			return 1, recoverErr
		}
		if recovered {
			return 1, errTransport
		}
		e.note("Own-session recovery could not be confirmed; no further logout submitted.")
	}
	state.LoginRetryAfter = e.now().Unix() + 300
	if err := saveState(e.file, *state); err != nil {
		return 1, err
	}
	return 1, errRejected
}

func (e *engine) run(ctx context.Context, check bool) int {
	if check {
		code, err := e.attempt(ctx, &session{}, true)
		if err != nil {
			e.note(err.Error())
		}
		return code
	}
	f, err := lock(filepath.Join(filepath.Dir(e.file), "login.lock"))
	if errors.Is(err, syscall.EWOULDBLOCK) {
		e.note("Another check is running.")
		return 0
	}
	if err != nil {
		e.note("Cannot acquire authentication lock.")
		return 1
	}
	defer f.Close()
	if e.prepare != nil {
		if err := e.prepare(ctx); err != nil {
			e.note("Saved Wi-Fi recovery unavailable; retrying at the next interval.")
			return 1
		}
	}
	state, err := loadState(e.file)
	if err != nil {
		e.note(err.Error())
		return 1
	}
	for _, delay := range []time.Duration{0, 2 * time.Second, 5 * time.Second} {
		if err := e.wait(ctx, delay); err != nil {
			return 1
		}
		code, err := e.attempt(ctx, &state, false)
		if code == 0 || code == 11 || errors.Is(err, errChanged) {
			return 0
		}
		if err != nil {
			e.note(err.Error())
		}
		if errors.Is(err, errRejected) || errors.Is(err, errState) {
			return 1
		}
	}
	e.note("Recovery attempts exhausted; waiting for the next trigger.")
	return 1
}

func readConfig(file string, check bool) (config, error) {
	c := config{SSID: defaultSSID}
	data, err := os.ReadFile(file)
	if check {
		if errors.Is(err, os.ErrNotExist) {
			return c, nil
		}
		// Decode network settings only; credentials are not used by read-only checks.
		var network struct {
			SSID string `json:"ssid"`
		}
		if err != nil || json.Unmarshal(data, &network) != nil {
			return c, errConfig
		}
		if network.SSID != "" {
			c.SSID = network.SSID
		}
		return c, nil
	}
	if err != nil || json.Unmarshal(data, &c) != nil || c.SSID == "" || c.Username == "" || c.Password == "" || c.Service == "" {
		return c, errConfig
	}
	return c, nil
}

func main() {
	check := flag.Bool("check", false, "Read-only portal check")
	showVersion := flag.Bool("version", false, "Print version")
	daemon := flag.Bool("daemon", false, "Run the KernelSU periodic service")
	checkRuntime := flag.Bool("check-runtime", false, "Check wake timer and saved Wi-Fi adapter without connecting")
	flag.Parse()
	if flag.NArg() != 0 || (*check && (*daemon || *checkRuntime)) || (*daemon && *checkRuntime) {
		os.Exit(2)
	}
	if *showVersion {
		fmt.Println(version)
		return
	}
	if os.Geteuid() != 0 {
		fmt.Println("[HHU_LOGIN] Root execution is required.")
		os.Exit(1)
	}
	executable, err := os.Executable()
	if err != nil {
		os.Exit(1)
	}
	dir := filepath.Dir(executable)
	if *daemon {
		os.Exit(serve(dir))
	}
	if *checkRuntime {
		os.Exit(checkServiceRuntime(dir))
	}
	c, err := readConfig(filepath.Join(dir, "config.json"), *check)
	if err != nil {
		fmt.Println("[HHU_LOGIN] Configuration unavailable.")
		os.Exit(1)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 80*time.Second)
	defer cancel()
	t := transport{systemRun}
	e := engine{cfg: c, file: filepath.Join(dir, "session.json"), wifi: readWifi, probe: t.probe, post: t.post, now: time.Now, log: os.Stdout,
		wait: func(ctx context.Context, d time.Duration) error {
			timer := time.NewTimer(d)
			defer timer.Stop()
			select {
			case <-ctx.Done():
				return ctx.Err()
			case <-timer.C:
				return nil
			}
		}}
	if !*check {
		e.prepare = func(ctx context.Context) error { return recoverWifi(ctx, dir, c.SSID, e.wait, e.log) }
	}
	code := e.run(ctx, *check)
	os.Exit(code)
}
