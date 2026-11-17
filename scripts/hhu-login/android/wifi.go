package main

import (
	"context"
	"fmt"
	"io"
	"path/filepath"
	"strings"
	"time"
)

func wifiAdapter(ctx context.Context, dir, mode, ssid string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	jar := filepath.Join(dir, "hhu-wifi.jar")
	return systemRun(ctx, "/system/bin/env", []string{"CLASSPATH=" + jar + ":/apex/com.android.wifi/javalib/framework-wifi.jar",
		"/system/bin/app_process", "/system/bin", "WifiReconnect", mode, ssid}, nil)
}

func recoverWifi(ctx context.Context, dir, ssid string, wait func(context.Context, time.Duration) error, log io.Writer) error {
	// The fast path avoids starting ART for an already connected or disabled interface.
	body, err := systemRun(ctx, "/system/bin/cmd", []string{"wifi", "status"}, nil)
	if err != nil {
		return errNetwork
	}
	s := string(body)
	if strings.Contains(s, "Wifi is disabled") || !strings.Contains(s, "Wifi is not connected") {
		return nil
	}
	out, err := wifiAdapter(ctx, dir, "recover", ssid)
	if err != nil {
		return errNetwork
	}
	switch strings.TrimSpace(string(out)) {
	case "skipped", "not-visible":
		fmt.Fprintln(log, "[HHU_LOGIN] Saved Wi-Fi unavailable or recovery skipped.")
		return nil
	case "requested":
		fmt.Fprintln(log, "[HHU_LOGIN] Reconnecting saved campus Wi-Fi.")
	default:
		return errNetwork
	}
	for i := 0; i < 8; i++ {
		if err := wait(ctx, 2*time.Second); err != nil {
			return err
		}
		w, err := readWifi(ctx)
		if err == nil && w.SSID != "" {
			return nil
		}
	}
	return errNetwork
}
