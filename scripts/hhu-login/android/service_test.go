package main

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestSchedulerPasses500RoundsAndContinuesAfterFailures(t *testing.T) {
	dir := t.TempDir()
	rounds, reports := 0, 0
	var latest serviceStatus
	err := schedule(context.Background(), time.Minute, func(context.Context, time.Duration) error { return nil },
		func(context.Context) int {
			rounds++
			if rounds == 500 || rounds == 501 {
				return 1
			}
			return 0
		}, func(s serviceStatus) error {
			reports++
			latest = s
			return saveJSON(filepath.Join(dir, "service.json"), s)
		}, func() bool { return rounds >= 1100 })
	if err != nil || rounds != 1100 || reports != 2200 || latest.Cycles != 1100 || latest.FinishedAt == "" || latest.ExitCode != 0 {
		t.Fatalf("scheduler stalled: rounds=%d reports=%d latest=%+v err=%v", rounds, reports, latest, err)
	}
	files, _ := os.ReadDir(dir)
	if len(files) != 1 || files[0].Name() != "service.json" {
		t.Fatal("heartbeat accumulated task history")
	}
}

func TestKernelTimerCanExpireAndCancel(t *testing.T) {
	// CLOCK_BOOTTIME needs no CAP_WAKE_ALARM on the build host. The real alarm
	// clock and capability are checked on Pad with --check-runtime.
	timer, err := newWakeTimer(7)
	if err != nil {
		t.Fatal(err)
	}
	defer timer.close()
	if err := timer.wait(context.Background(), time.Millisecond); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()
	started := time.Now()
	if err := timer.wait(ctx, time.Minute); !errors.Is(err, context.DeadlineExceeded) || time.Since(started) > time.Second {
		t.Fatalf("timer did not cancel promptly: %v", err)
	}
}

func TestServiceLogHasBoundedHistory(t *testing.T) {
	file := filepath.Join(t.TempDir(), "service.log")
	log := serviceLog{file}
	for i := 0; i < 1600; i++ {
		if _, err := log.Write([]byte(strings.Repeat("x", 100) + "\n")); err != nil {
			t.Fatal(err)
		}
	}
	for _, name := range []string{file, file + ".1"} {
		st, err := os.Stat(name)
		if err != nil || st.Size() > 66*1024 || st.Mode().Perm() != 0600 {
			t.Fatal("log exceeded size or permission boundary")
		}
	}
}

func TestHungRoundAndItsChildAreTerminated(t *testing.T) {
	dir := t.TempDir()
	program := filepath.Join(dir, "hung-round")
	if err := os.WriteFile(program, []byte("#!/bin/sh\nsleep 10 &\nwait\n"), 0700); err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 75*time.Millisecond)
	defer cancel()
	started := time.Now()
	code := runCycle(ctx, program, serviceLog{filepath.Join(dir, "service.log")})
	if code != 1 || time.Since(started) > 750*time.Millisecond {
		t.Fatalf("hung process group did not terminate promptly: code=%d elapsed=%s", code, time.Since(started))
	}
}

func TestPreparationIsLockedAndReadOnlyCheckSkipsIt(t *testing.T) {
	e, f, _ := fixture(t)
	f.online = true
	called := 0
	e.prepare = func(context.Context) error { called++; return errNetwork }
	if e.run(ctx, true) != 0 || called != 0 {
		t.Fatal("read-only check attempted Wi-Fi recovery")
	}
	if e.run(ctx, false) != 1 || called != 1 || f.loginCalls != 0 {
		t.Fatal("preparation failure submitted authentication")
	}
	guard, err := lock(filepath.Join(filepath.Dir(e.file), "login.lock"))
	if err != nil {
		t.Fatal(err)
	}
	defer guard.Close()
	if e.run(ctx, false) != 0 || called != 1 {
		t.Fatal("concurrent invocation attempted Wi-Fi recovery")
	}
}
