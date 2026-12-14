//go:build js
// +build js

// Added by tools/time-machine/eras/etcd2/jsfix.py: under GOOS=js there is no
// terminal. Same API as term.go, which is excluded for js.

package term

import (
	"errors"
	"io"
	"os"
)

var (
	// ErrInvalidState is returned if the state of the terminal is invalid.
	ErrInvalidState = errors.New("Invalid terminal state")
	errNoTerminal   = errors.New("no terminal under GOOS=js")
)

// State represents the state of the terminal.
type State struct{}

// Winsize represents the size of the terminal window.
type Winsize struct {
	Height uint16
	Width  uint16
	x      uint16
	y      uint16
}

func StdStreams() (stdIn io.ReadCloser, stdOut, stdErr io.Writer) {
	return os.Stdin, os.Stdout, os.Stderr
}

func GetFdInfo(in interface{}) (uintptr, bool) {
	var inFd uintptr
	if file, ok := in.(*os.File); ok {
		inFd = file.Fd()
	}
	return inFd, false
}

func GetWinsize(fd uintptr) (*Winsize, error)       { return nil, errNoTerminal }
func SetWinsize(fd uintptr, ws *Winsize) error      { return errNoTerminal }
func IsTerminal(fd uintptr) bool                    { return false }
func RestoreTerminal(fd uintptr, state *State) error { return nil }
func SaveState(fd uintptr) (*State, error)          { return nil, errNoTerminal }
func DisableEcho(fd uintptr, state *State) error    { return errNoTerminal }
func SetRawTerminal(fd uintptr) (*State, error)     { return nil, errNoTerminal }
func SetRawTerminalOutput(fd uintptr) (*State, error) {
	return nil, errNoTerminal
}
func MakeRaw(fd uintptr) (*State, error) { return nil, errNoTerminal }
