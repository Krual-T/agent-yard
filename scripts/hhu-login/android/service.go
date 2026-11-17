package main

import (
	"context"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"
)

const moduleDir = "/data/adb/modules/hhu_login"

type serviceStatus struct {
	Version    string `json:"version"`
	PID        int    `json:"pid"`
	Cycles     uint64 `json:"cycles"`
	StartedAt  string `json:"started_at"`
	FinishedAt string `json:"finished_at,omitempty"`
	ExitCode   int    `json:"exit_code"`
}

type serviceLog struct{ file string }

func (l serviceLog) Write(p []byte) (int, error) {
	if st, err := os.Stat(l.file); err == nil && st.Size() >= 64*1024 {
		if err := os.Rename(l.file, l.file+".1"); err != nil {
			return 0, err
		}
	}
	f, err := os.OpenFile(l.file, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0600)
	if err != nil {
		return 0, err
	}
	defer f.Close()
	for _, line := range strings.Split(strings.TrimSuffix(string(p), "\n"), "\n") {
		if _, err := fmt.Fprintf(f, "%s %s\n", time.Now().Format(time.RFC3339), line); err != nil {
			return 0, err
		}
	}
	return len(p), nil
}

func activeWake() (func(), error) {
	// A bounded lock lets one round finish after an alarm wake, then releases
	// suspend immediately. The kernel timeout also handles SIGKILL or a crash.
	if err := os.WriteFile("/sys/power/wake_lock", []byte("hhu_login 90000000000"), 0); err != nil {
		return nil, err
	}
	return func() { _ = os.WriteFile("/sys/power/wake_unlock", []byte("hhu_login"), 0) }, nil
}

func checkServiceRuntime(dir string) int {
	timer, err := newWakeTimer(bootAlarmClock)
	if err != nil {
		fmt.Println("[HHU_LOGIN] Wake alarm unavailable.")
		return 1
	}
	defer timer.close()
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	release, err := activeWake()
	if err != nil {
		fmt.Println("[HHU_LOGIN] Bounded wake lock unavailable.")
		return 1
	}
	defer release()
	if timer.wait(ctx, 20*time.Millisecond) != nil {
		return 1
	}
	c, err := readConfig(filepath.Join(dir, "config.json"), true)
	if err != nil {
		return 1
	}
	out, err := wifiAdapter(ctx, dir, "check", c.SSID)
	if err != nil || strings.TrimSpace(string(out)) != "ready" {
		fmt.Println("[HHU_LOGIN] Saved Wi-Fi adapter unavailable.")
		return 1
	}
	fmt.Println("[HHU_LOGIN] Wake alarm, bounded wake lock and saved Wi-Fi adapter ready.")
	return 0
}

func moduleStopped() bool {
	for _, flag := range []string{"disable", "remove"} {
		if _, err := os.Stat(filepath.Join(moduleDir, flag)); err == nil {
			return true
		}
	}
	return false
}

func runCycle(ctx context.Context, executable string, log serviceLog) int {
	ctx, cancel := context.WithTimeout(ctx, 85*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, executable)
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	cmd.Cancel = func() error { return syscall.Kill(-cmd.Process.Pid, syscall.SIGKILL) }
	cmd.WaitDelay = time.Second
	cmd.Stdout, cmd.Stderr = log, log
	if err := cmd.Run(); err != nil {
		var exit *exec.ExitError
		if errors.As(err, &exit) && exit.ExitCode() >= 0 {
			return exit.ExitCode()
		}
		return 1
	}
	return 0
}

// schedule stores only the latest heartbeat. There is no accumulating Task
// registry, and a failed or timed-out round never occupies the next interval.
func schedule(ctx context.Context, interval time.Duration, wait func(context.Context, time.Duration) error,
	round func(context.Context) int, report func(serviceStatus) error, stopped func() bool) error {
	state := serviceStatus{Version: version, PID: os.Getpid()}
	for ctx.Err() == nil && !stopped() {
		state.Cycles++
		state.StartedAt, state.FinishedAt = time.Now().Format(time.RFC3339), ""
		if err := report(state); err != nil {
			return err
		}
		state.ExitCode = round(ctx)
		state.FinishedAt = time.Now().Format(time.RFC3339)
		if err := report(state); err != nil {
			return err
		}
		if ctx.Err() != nil || stopped() {
			break
		}
		if err := wait(ctx, interval); err != nil {
			return err
		}
	}
	return ctx.Err()
}

func serve(dir string) int {
	log := serviceLog{filepath.Join(dir, "service.log")}
	guard, err := lock(filepath.Join(dir, "daemon.lock"))
	if errors.Is(err, syscall.EWOULDBLOCK) {
		return 0
	}
	if err != nil {
		return 1
	}
	defer guard.Close()
	timer, err := newWakeTimer(bootAlarmClock)
	if err != nil {
		fmt.Fprintln(log, "[HHU_LOGIN] Wake alarm unavailable; service will retry.")
		return 1
	}
	defer timer.close()
	ctx, cancel := signal.NotifyContext(context.Background(), syscall.SIGTERM, syscall.SIGINT)
	defer cancel()
	fmt.Fprintln(log, "[HHU_LOGIN] Service started; CLOCK_BOOTTIME_ALARM interval=60s.")
	err = schedule(ctx, time.Minute, timer.wait, func(ctx context.Context) int {
		release, err := activeWake()
		if err != nil {
			fmt.Fprintln(log, "[HHU_LOGIN] Bounded wake lock unavailable.")
			return 1
		}
		defer release()
		return runCycle(ctx, filepath.Join(dir, "hhu-login"), log)
	}, func(state serviceStatus) error { return saveJSON(filepath.Join(dir, "service.json"), state) }, moduleStopped)
	if err != nil && !errors.Is(err, context.Canceled) {
		fmt.Fprintln(log, "[HHU_LOGIN] Service stopped after a runtime error; supervisor will retry.")
		return 1
	}
	fmt.Fprintln(log, "[HHU_LOGIN] Service stopped.")
	return 0
}
