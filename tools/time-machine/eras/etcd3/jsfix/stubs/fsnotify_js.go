//go:build js
// +build js

// Added by tools/time-machine/eras/etcd3/jsfix.py: this fsnotify release has
// no backend for GOOS=js; watching files is not supported there.

package fsnotify

import "errors"

// Watcher watches nothing under GOOS=js.
type Watcher struct {
	Events chan Event
	Errors chan error
}

// NewWatcher reports that file watching is not supported.
func NewWatcher() (*Watcher, error) {
	return nil, errors.New("fsnotify: not supported under GOOS=js")
}

func (w *Watcher) Close() error           { return nil }
func (w *Watcher) Add(name string) error    { return errors.New("fsnotify: not supported under GOOS=js") }
func (w *Watcher) Remove(name string) error { return nil }
