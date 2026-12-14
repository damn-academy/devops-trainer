//go:build js
// +build js

// Added by tools/time-machine/eras/etcd2/jsfix.py: GOOS=js has no flock;
// one process owns the in-memory file system, so a lock is a plain open.

package fileutil

import "os"

func TryLockFile(path string, flag int, perm os.FileMode) (*LockedFile, error) {
	return LockFile(path, flag, perm)
}

func LockFile(path string, flag int, perm os.FileMode) (*LockedFile, error) {
	f, err := os.OpenFile(path, flag, perm)
	if err != nil {
		return nil, err
	}
	return &LockedFile{f}, nil
}
