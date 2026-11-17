package main

import (
	"context"
	"io"
	"os"
	"syscall"
	"time"
	"unsafe"
)

// CLOCK_BOOTTIME_ALARM advances across suspend and wakes the device. A plain Go
// ticker or shell sleep would wait for some other process to wake Android.
const bootAlarmClock = 9

type wakeTimer struct {
	file *os.File
	fd   uintptr
}

func newWakeTimer(clock int) (*wakeTimer, error) {
	fd, _, errno := syscall.Syscall(syscall.SYS_TIMERFD_CREATE, uintptr(clock),
		syscall.O_CLOEXEC|syscall.O_NONBLOCK, 0)
	if errno != 0 {
		return nil, errno
	}
	return &wakeTimer{os.NewFile(fd, "hhu-wake-timer"), fd}, nil
}

func (t *wakeTimer) close() { t.file.Close() }

func (t *wakeTimer) wait(ctx context.Context, delay time.Duration) error {
	if err := ctx.Err(); err != nil {
		return err
	}
	spec := struct{ Interval, Value syscall.Timespec }{Value: syscall.NsecToTimespec(delay.Nanoseconds())}
	_, _, errno := syscall.Syscall6(syscall.SYS_TIMERFD_SETTIME, t.fd, 0,
		uintptr(unsafe.Pointer(&spec)), 0, 0, 0)
	if errno != 0 {
		return errno
	}
	stop := context.AfterFunc(ctx, t.close)
	defer stop()
	var ticks [8]byte
	_, err := io.ReadFull(t.file, ticks[:])
	if ctx.Err() != nil {
		return ctx.Err()
	}
	return err
}
