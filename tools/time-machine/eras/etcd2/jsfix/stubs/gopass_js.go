//go:build js
// +build js

// Added by tools/time-machine/eras/etcd2/jsfix.py: under GOOS=js there is no
// terminal.

package gopass

import "errors"

type terminalState struct{}

func isTerminal(fd uintptr) bool { return false }

func makeRaw(fd uintptr) (*terminalState, error) {
	return nil, errors.New("no terminal under GOOS=js")
}

func restore(fd uintptr, oldState *terminalState) error { return nil }
