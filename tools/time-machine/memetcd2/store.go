/*
Copyright 2026 The damn.academy Authors.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

// Package memetcd2 is an in-memory etcd server that speaks the etcd v2 HTTP
// API (/v2/keys and the cluster endpoints clients query) with the semantics
// of the etcd 2.x store: indexes, directories, TTLs, compare-and-swap,
// in-order keys, watches with waitIndex and an event history of 1000
// events. It uses the standard library only, so the same source compiles
// inside every Kubernetes tree from v0.2 to v1.5 (the etcd v2 era), whatever
// etcd client the tree vendors.
//
// The store follows github.com/coreos/etcd/store (etcd 2.x/3.0): the same
// error codes, messages, causes and HTTP statuses, the same actions, the same
// rules for intermediate directories, hidden keys and watch matching.
package memetcd2

import (
	"fmt"
	"path"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

// Actions of etcd v2 events.
const (
	ActionGet              = "get"
	ActionCreate           = "create"
	ActionSet              = "set"
	ActionUpdate           = "update"
	ActionDelete           = "delete"
	ActionCompareAndSwap   = "compareAndSwap"
	ActionCompareAndDelete = "compareAndDelete"
	ActionExpire           = "expire"
)

// historySize is the number of events etcd 2.x keeps for watches.
const historySize = 1000

// Node is a key or a directory as the API returns it (store.NodeExtern).
type Node struct {
	Key           string     `json:"key,omitempty"`
	Value         *string    `json:"value,omitempty"`
	Dir           bool       `json:"dir,omitempty"`
	Expiration    *time.Time `json:"expiration,omitempty"`
	TTL           int64      `json:"ttl,omitempty"`
	Nodes         []*Node    `json:"nodes,omitempty"`
	ModifiedIndex uint64     `json:"modifiedIndex,omitempty"`
	CreatedIndex  uint64     `json:"createdIndex,omitempty"`
}

// Event is the answer to a keys request (store.Event).
type Event struct {
	Action    string `json:"action"`
	Node      *Node  `json:"node,omitempty"`
	PrevNode  *Node  `json:"prevNode,omitempty"`
	EtcdIndex uint64 `json:"-"`
	// isRefresh marks TTL refreshes: recorded in the history, never delivered.
	isRefresh bool
}

func (e *Event) index() uint64 { return e.Node.ModifiedIndex }

// created reports whether the event made a new key (HTTP 201).
func (e *Event) created() bool {
	return e.Action == ActionCreate || (e.Action == ActionSet && e.PrevNode == nil)
}

// node is a key or directory inside the store.
type node struct {
	path          string
	value         string
	dir           bool
	children      map[string]*node
	parent        *node
	createdIndex  uint64
	modifiedIndex uint64
	expire        time.Time // zero: permanent
}

func (n *node) hidden() bool {
	_, name := path.Split(n.path)
	return strings.HasPrefix(name, "_")
}

// ttl returns the expiration and the remaining seconds, rounded up as etcd does.
func (n *node) ttl(now time.Time) (*time.Time, int64) {
	if n.expire.IsZero() {
		return nil, 0
	}
	left := n.expire.Sub(now)
	t := int64(left / time.Second)
	if left%time.Second > 0 {
		t++
	}
	exp := n.expire.Round(time.Millisecond)
	return &exp, t
}

// repr renders the node; directories list their children only when recursive.
func (n *node) repr(recursive, sorted bool, now time.Time) *Node {
	out := &Node{Key: n.path, ModifiedIndex: n.modifiedIndex, CreatedIndex: n.createdIndex}
	out.Expiration, out.TTL = n.ttl(now)
	if !n.dir {
		v := n.value
		out.Value = &v
		return out
	}
	out.Dir = true
	if recursive {
		out.Nodes = n.list(true, sorted, now)
	}
	return out
}

// list renders the visible children of a directory.
func (n *node) list(recursive, sorted bool, now time.Time) []*Node {
	nodes := make([]*Node, 0, len(n.children))
	for _, c := range n.children {
		if c.hidden() {
			continue
		}
		nodes = append(nodes, c.repr(recursive, sorted, now))
	}
	if sorted {
		sort.Slice(nodes, func(i, j int) bool { return nodes[i].Key < nodes[j].Key })
	}
	return nodes
}

// Error is an etcd v2 error (github.com/coreos/etcd/error).
type Error struct {
	ErrorCode int    `json:"errorCode"`
	Message   string `json:"message"`
	Cause     string `json:"cause,omitempty"`
	Index     uint64 `json:"index"`
}

// etcd v2 error codes.
const (
	EcodeKeyNotFound       = 100
	EcodeTestFailed        = 101
	EcodeNotFile           = 102
	EcodeNotDir            = 104
	EcodeNodeExist         = 105
	EcodeRootROnly         = 107
	EcodeDirNotEmpty       = 108
	EcodeUnauthorized      = 110
	EcodePrevValueRequired = 201
	EcodeTTLNaN            = 202
	EcodeIndexNaN          = 203
	EcodeInvalidField      = 209
	EcodeInvalidForm       = 210
	EcodeRefreshValue      = 211
	EcodeRefreshTTLReq     = 212
	EcodeRaftInternal      = 300
	EcodeWatcherCleared    = 400
	EcodeEventIndexCleared = 401
)

var errorMessages = map[int]string{
	EcodeKeyNotFound:       "Key not found",
	EcodeTestFailed:        "Compare failed",
	EcodeNotFile:           "Not a file",
	EcodeNotDir:            "Not a directory",
	EcodeNodeExist:         "Key already exists",
	EcodeRootROnly:         "Root is read only",
	EcodeDirNotEmpty:       "Directory not empty",
	EcodeUnauthorized:      "The request requires user authentication",
	EcodePrevValueRequired: "PrevValue is Required in POST form",
	EcodeTTLNaN:            "The given TTL in POST form is not a number",
	EcodeIndexNaN:          "The given index in POST form is not a number",
	EcodeInvalidField:      "Invalid field",
	EcodeInvalidForm:       "Invalid POST form",
	EcodeRefreshValue:      "Value provided on refresh",
	EcodeRefreshTTLReq:     "A TTL must be provided on refresh",
	EcodeRaftInternal:      "Raft Internal Error",
	EcodeWatcherCleared:    "watcher is cleared due to etcd recovery",
	EcodeEventIndexCleared: "The event in requested index is outdated and cleared",
}

func newError(code int, cause string, index uint64) *Error {
	return &Error{ErrorCode: code, Message: errorMessages[code], Cause: cause, Index: index}
}

func (e *Error) Error() string { return e.Message + " (" + e.Cause + ")" }

// StatusCode is the HTTP status etcd answers the error with.
func (e *Error) StatusCode() int {
	switch e.ErrorCode {
	case EcodeKeyNotFound:
		return 404
	case EcodeNotFile, EcodeDirNotEmpty:
		return 403
	case EcodeUnauthorized:
		return 401
	case EcodeTestFailed, EcodeNodeExist:
		return 412
	case EcodeRaftInternal, 301:
		return 500
	}
	return 400
}

// Store is the etcd v2 key space.
type Store struct {
	mu      sync.Mutex
	root    *node
	index   uint64
	history []*Event // the last historySize events, oldest first
	watches map[*watcher]struct{}
	now     func() time.Time
	stats   map[string]uint64
	stop    chan struct{}
}

// NewStore returns an empty store whose TTLs expire in the background.
func NewStore() *Store {
	s := &Store{
		root:    &node{path: "/", dir: true, children: map[string]*node{}},
		watches: map[*watcher]struct{}{},
		now:     time.Now,
		stats:   map[string]uint64{},
		stop:    make(chan struct{}),
	}
	go s.expireLoop()
	return s
}

// Close stops the expiry loop.
func (s *Store) Close() { close(s.stop) }

// Index is the current etcd index.
func (s *Store) Index() uint64 {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.index
}

func clean(p string) string { return path.Clean(path.Join("/", p)) }

// get walks to p.
func (s *Store) get(p string) (*node, *Error) {
	n := s.root
	if p == "/" {
		return n, nil
	}
	for _, name := range strings.Split(p[1:], "/") {
		if !n.dir {
			return nil, newError(EcodeNotDir, n.path, s.index)
		}
		c, ok := n.children[name]
		if !ok {
			return nil, newError(EcodeKeyNotFound, path.Join(n.path, name), s.index)
		}
		n = c
	}
	return n, nil
}

// mkdirs walks to directory p, creating missing directories.
func (s *Store) mkdirs(p string) (*node, *Error) {
	n := s.root
	p = clean(p)
	if p == "/" {
		return n, nil
	}
	for _, name := range strings.Split(p[1:], "/") {
		c, ok := n.children[name]
		if ok {
			if !c.dir {
				return nil, newError(EcodeNotDir, c.path, s.index)
			}
			n = c
			continue
		}
		c = &node{path: path.Join(n.path, name), dir: true, children: map[string]*node{}, parent: n,
			createdIndex: s.index + 1, modifiedIndex: s.index + 1}
		n.children[name] = c
		n = c
	}
	return n, nil
}

func (s *Store) count(op string, err *Error) {
	if err != nil {
		s.stats[op+"Fail"]++
	} else {
		s.stats[op+"Success"]++
	}
}

// Get reads p (store.Get).
func (s *Store) Get(p string, recursive, sorted bool) (*Event, *Error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	p = clean(p)
	n, err := s.get(p)
	s.count("get", err)
	if err != nil {
		return nil, err
	}
	e := &Event{Action: ActionGet, EtcdIndex: s.index}
	now := s.now()
	e.Node = &Node{Key: p, ModifiedIndex: n.modifiedIndex, CreatedIndex: n.createdIndex}
	e.Node.Expiration, e.Node.TTL = n.ttl(now)
	if n.dir {
		e.Node.Dir = true
		e.Node.Nodes = n.list(recursive, sorted, now)
	} else {
		v := n.value
		e.Node.Value = &v
	}
	if p == "/" {
		e.Node.Key = ""
		e.Node.ModifiedIndex, e.Node.CreatedIndex = 0, 0
	}
	return e, nil
}

// create makes p (store.internalCreate): unique appends an in-order key,
// replace overwrites an existing file.
func (s *Store) create(p string, dir bool, value string, unique, replace bool, expire time.Time, action string) (*Event, *Error) {
	next := s.index + 1
	if unique {
		p += "/" + fmt.Sprintf("%020s", strconv.FormatUint(next, 10))
	}
	p = clean(p)
	if p == "/" {
		return nil, newError(EcodeRootROnly, "/", s.index)
	}
	dirName, name := path.Split(p)
	d, err := s.mkdirs(dirName)
	if err != nil {
		err.Index = s.index
		return nil, err
	}
	e := &Event{Action: action, Node: &Node{Key: p, ModifiedIndex: next, CreatedIndex: next}}
	now := s.now()
	if old, ok := d.children[name]; ok {
		if !replace {
			return nil, newError(EcodeNodeExist, p, s.index)
		}
		if old.dir {
			return nil, newError(EcodeNotFile, p, s.index)
		}
		e.PrevNode = old.repr(false, false, now)
		delete(d.children, name)
	}
	n := &node{path: p, dir: dir, parent: d, createdIndex: next, modifiedIndex: next, expire: expire}
	if dir {
		n.children = map[string]*node{}
		e.Node.Dir = true
	} else {
		n.value = value
		v := value
		e.Node.Value = &v
	}
	d.children[name] = n
	e.Node.Expiration, e.Node.TTL = n.ttl(now)
	s.index = next
	e.EtcdIndex = s.index
	return e, nil
}

// Create makes p, failing when it exists; unique makes an in-order key under p.
func (s *Store) Create(p string, dir bool, value string, unique bool, expire time.Time) (*Event, *Error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	e, err := s.create(p, dir, value, unique, false, expire, ActionCreate)
	s.count("create", err)
	if err != nil {
		return nil, err
	}
	s.notify(e, nil)
	return e, nil
}

// Set creates or replaces p (store.Set); refresh keeps the value and only renews the TTL.
func (s *Store) Set(p string, dir bool, value string, expire time.Time, refresh bool) (*Event, *Error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	p = clean(p)
	old, gerr := s.get(p)
	if gerr != nil && gerr.ErrorCode != EcodeKeyNotFound {
		s.count("set", gerr)
		return nil, gerr
	}
	if refresh {
		if gerr != nil {
			s.count("set", gerr)
			return nil, gerr
		}
		value = old.value
	}
	e, err := s.create(p, dir, value, false, true, expire, ActionSet)
	s.count("set", err)
	if err != nil {
		return nil, err
	}
	if refresh {
		e.isRefresh = true
		s.record(e)
	} else {
		s.notify(e, nil)
	}
	return e, nil
}

func compareFailCause(n *node, prevValue string, prevIndex uint64) (bool, string) {
	indexMatch := prevIndex == 0 || n.modifiedIndex == prevIndex
	valueMatch := prevValue == "" || n.value == prevValue
	switch {
	case indexMatch && valueMatch:
		return true, ""
	case indexMatch:
		return false, fmt.Sprintf("[%v != %v]", prevValue, n.value)
	case valueMatch:
		return false, fmt.Sprintf("[%v != %v]", prevIndex, n.modifiedIndex)
	}
	return false, fmt.Sprintf("[%v != %v] [%v != %v]", prevValue, n.value, prevIndex, n.modifiedIndex)
}

// CompareAndSwap writes p when its value and index match (store.CompareAndSwap).
func (s *Store) CompareAndSwap(p, prevValue string, prevIndex uint64, value string, expire time.Time, refresh bool) (*Event, *Error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	e, err := s.compareAndSwap(p, prevValue, prevIndex, value, expire, refresh)
	s.count("compareAndSwap", err)
	return e, err
}

func (s *Store) compareAndSwap(p, prevValue string, prevIndex uint64, value string, expire time.Time, refresh bool) (*Event, *Error) {
	p = clean(p)
	if p == "/" {
		return nil, newError(EcodeRootROnly, "/", s.index)
	}
	n, err := s.get(p)
	if err != nil {
		return nil, err
	}
	if n.dir {
		return nil, newError(EcodeNotFile, p, s.index)
	}
	if ok, cause := compareFailCause(n, prevValue, prevIndex); !ok {
		return nil, newError(EcodeTestFailed, cause, s.index)
	}
	if refresh {
		value = n.value
	}
	now := s.now()
	s.index++
	e := &Event{Action: ActionCompareAndSwap, EtcdIndex: s.index, PrevNode: n.repr(false, false, now)}
	n.value, n.modifiedIndex, n.expire = value, s.index, expire
	e.Node = n.repr(false, false, now)
	if refresh {
		e.isRefresh = true
		s.record(e)
	} else {
		s.notify(e, nil)
	}
	return e, nil
}

// Update changes an existing p (store.Update): a value for a file, the TTL of a directory.
func (s *Store) Update(p, value string, expire time.Time, refresh bool) (*Event, *Error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	e, err := s.update(p, value, expire, refresh)
	s.count("update", err)
	return e, err
}

func (s *Store) update(p, value string, expire time.Time, refresh bool) (*Event, *Error) {
	p = clean(p)
	if p == "/" {
		return nil, newError(EcodeRootROnly, "/", s.index)
	}
	n, err := s.get(p)
	if err != nil {
		return nil, err
	}
	if n.dir && value != "" {
		return nil, newError(EcodeNotFile, p, s.index)
	}
	if refresh {
		value = n.value
	}
	now := s.now()
	next := s.index + 1
	e := &Event{Action: ActionUpdate, EtcdIndex: next, PrevNode: n.repr(false, false, now)}
	if !n.dir {
		n.value = value
	}
	n.modifiedIndex, n.expire = next, expire
	e.Node = &Node{Key: p, ModifiedIndex: next, CreatedIndex: n.createdIndex, Dir: n.dir}
	if !n.dir {
		v := value
		e.Node.Value = &v
	}
	e.Node.Expiration, e.Node.TTL = n.ttl(now)
	s.index = next
	if refresh {
		e.isRefresh = true
		s.record(e)
	} else {
		s.notify(e, nil)
	}
	return e, nil
}

// remove deletes n and, for directories, its subtree; deleted collects the paths.
func (s *Store) remove(n *node, dir, recursive bool, deleted *[]string) *Error {
	if !n.dir {
		if n.parent != nil {
			delete(n.parent.children, path.Base(n.path))
		}
		*deleted = append(*deleted, n.path)
		return nil
	}
	if !dir {
		return newError(EcodeNotFile, n.path, s.index)
	}
	if len(n.children) != 0 && !recursive {
		return newError(EcodeDirNotEmpty, n.path, s.index)
	}
	for _, c := range n.children {
		s.remove(c, true, true, deleted)
	}
	if n.parent != nil {
		delete(n.parent.children, path.Base(n.path))
		*deleted = append(*deleted, n.path)
	}
	return nil
}

// Delete removes p (store.Delete); a directory needs dir or recursive.
func (s *Store) Delete(p string, dir, recursive bool) (*Event, *Error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	e, err := s.delete(p, dir, recursive)
	s.count("delete", err)
	return e, err
}

func (s *Store) delete(p string, dir, recursive bool) (*Event, *Error) {
	p = clean(p)
	if p == "/" {
		return nil, newError(EcodeRootROnly, "/", s.index)
	}
	if recursive {
		dir = true
	}
	n, err := s.get(p)
	if err != nil {
		return nil, err
	}
	next := s.index + 1
	e := &Event{Action: ActionDelete, EtcdIndex: next, PrevNode: n.repr(false, false, s.now()),
		Node: &Node{Key: p, ModifiedIndex: next, CreatedIndex: n.createdIndex, Dir: n.dir}}
	var deleted []string
	if err := s.remove(n, dir, recursive, &deleted); err != nil {
		return nil, err
	}
	s.index = next
	s.notify(e, deleted)
	return e, nil
}

// CompareAndDelete removes file p when its value and index match.
func (s *Store) CompareAndDelete(p, prevValue string, prevIndex uint64) (*Event, *Error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	e, err := s.compareAndDelete(p, prevValue, prevIndex)
	s.count("compareAndDelete", err)
	return e, err
}

func (s *Store) compareAndDelete(p, prevValue string, prevIndex uint64) (*Event, *Error) {
	p = clean(p)
	n, err := s.get(p)
	if err != nil {
		return nil, err
	}
	if n.dir {
		return nil, newError(EcodeNotFile, p, s.index)
	}
	if ok, cause := compareFailCause(n, prevValue, prevIndex); !ok {
		return nil, newError(EcodeTestFailed, cause, s.index)
	}
	s.index++
	e := &Event{Action: ActionCompareAndDelete, EtcdIndex: s.index, PrevNode: n.repr(false, false, s.now()),
		Node: &Node{Key: p, ModifiedIndex: s.index, CreatedIndex: n.createdIndex}}
	var deleted []string
	s.remove(n, false, false, &deleted)
	s.notify(e, deleted)
	return e, nil
}

// expireLoop removes keys whose TTL ran out, as etcd's SYNC does.
func (s *Store) expireLoop() {
	t := time.NewTicker(250 * time.Millisecond)
	defer t.Stop()
	for {
		select {
		case <-s.stop:
			return
		case <-t.C:
			s.expire(s.now())
		}
	}
}

func (s *Store) expire(cutoff time.Time) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for {
		var first *node
		var walk func(n *node)
		walk = func(n *node) {
			for _, c := range n.children {
				if !c.expire.IsZero() && !c.expire.After(cutoff) && (first == nil || c.expire.Before(first.expire)) {
					first = c
				}
				if c.dir {
					walk(c)
				}
			}
		}
		walk(s.root)
		if first == nil {
			return
		}
		s.index++
		e := &Event{Action: ActionExpire, EtcdIndex: s.index, PrevNode: first.repr(false, false, cutoff),
			Node: &Node{Key: first.path, ModifiedIndex: s.index, CreatedIndex: first.createdIndex}}
		var deleted []string
		s.remove(first, true, true, &deleted)
		s.stats["expireCount"]++
		s.notify(e, deleted)
	}
}

// watcher is one waiting watch request.
type watcher struct {
	key       string
	recursive bool
	stream    bool
	since     uint64
	start     uint64 // X-Etcd-Index of the watch
	ch        chan *Event
	removed   bool
}

// record appends e to the history without notifying (refresh events).
func (s *Store) record(e *Event) {
	s.history = append(s.history, e)
	if len(s.history) > historySize {
		s.history = s.history[len(s.history)-historySize:]
	}
}

// isHidden reports whether keyPath is hidden from a watch on watchPath.
func isHidden(watchPath, keyPath string) bool {
	if len(watchPath) > len(keyPath) {
		return false
	}
	after := path.Clean("/" + keyPath[len(watchPath):])
	return strings.Contains(after, "/_")
}

// notify records e and hands it to the matching watchers (watcherHub.notify);
// deleted are the paths removed under a deleted directory.
func (s *Store) notify(e *Event, deleted []string) {
	s.record(e)
	for w := range s.watches {
		if w.removed || e.index() < w.since {
			continue
		}
		key := e.Node.Key
		match := false
		switch {
		case key == w.key:
			match = true
		case w.recursive && (w.key == "/" || strings.HasPrefix(key, w.key+"/")) && !isHidden(w.key, key):
			match = true
		default:
			for _, d := range deleted {
				if d == w.key {
					match = true
					break
				}
			}
		}
		if !match {
			continue
		}
		select {
		case w.ch <- e:
		default:
			// The watcher fell behind: etcd closes it.
			close(w.ch)
			w.removed = true
			delete(s.watches, w)
			continue
		}
		if !w.stream {
			w.removed = true
			delete(s.watches, w)
		}
	}
}

// scan finds the first event at or after index that a watch on key sees (EventHistory.scan).
func (s *Store) scan(key string, recursive bool, index uint64) (*Event, *Error) {
	if len(s.history) == 0 {
		return nil, nil
	}
	start := s.history[0].index()
	if index < start {
		return nil, newError(EcodeEventIndexCleared, fmt.Sprintf("the requested history has been cleared [%v/%v]", start, index), 0)
	}
	if index > s.history[len(s.history)-1].index() {
		return nil, nil
	}
	prefix := key
	if !strings.HasSuffix(prefix, "/") {
		prefix += "/"
	}
	for _, e := range s.history {
		if e.index() < index || e.Action == "" {
			continue
		}
		if e.refresh() {
			continue
		}
		ok := e.Node.Key == key || (recursive && strings.HasPrefix(e.Node.Key, prefix))
		if (e.Action == ActionDelete || e.Action == ActionExpire) && e.PrevNode != nil && e.PrevNode.Dir {
			ok = ok || strings.HasPrefix(prefix, e.PrevNode.Key)
		}
		if ok {
			return e, nil
		}
	}
	return nil, nil
}

// refresh events are recorded but never delivered.
func (e *Event) refresh() bool { return e.isRefresh }

// Watch registers a watch on key from sinceIndex (0: the next event).
// The returned channel delivers events; cancel removes the watch.
func (s *Store) Watch(key string, recursive, stream bool, sinceIndex uint64) (ch <-chan *Event, startIndex uint64, cancel func(), err *Error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	key = clean(key)
	if sinceIndex == 0 {
		sinceIndex = s.index + 1
	}
	w := &watcher{key: key, recursive: recursive, stream: stream, since: sinceIndex, start: s.index, ch: make(chan *Event, 100)}
	e, serr := s.scan(key, recursive, sinceIndex)
	if serr != nil {
		serr.Index = s.index
		return nil, 0, nil, serr
	}
	cancel = func() {
		s.mu.Lock()
		defer s.mu.Unlock()
		if !w.removed {
			w.removed = true
			delete(s.watches, w)
		}
	}
	if e != nil {
		c := *e
		c.EtcdIndex = s.index
		w.ch <- &c
		if !stream {
			w.removed = true
			return w.ch, w.start, cancel, nil
		}
		// A stream continues after the event found in the history.
		w.since = e.index() + 1
		for _, h := range s.history {
			if h.index() >= w.since && !h.refresh() {
				if m, _ := s.scanOne(h, key, recursive); m {
					w.ch <- h
					w.since = h.index() + 1
				}
			}
		}
	}
	s.watches[w] = struct{}{}
	return w.ch, w.start, cancel, nil
}

func (s *Store) scanOne(e *Event, key string, recursive bool) (bool, error) {
	prefix := strings.TrimSuffix(key, "/") + "/"
	ok := e.Node.Key == key || (recursive && strings.HasPrefix(e.Node.Key, prefix))
	if (e.Action == ActionDelete || e.Action == ActionExpire) && e.PrevNode != nil && e.PrevNode.Dir {
		ok = ok || strings.HasPrefix(prefix, e.PrevNode.Key)
	}
	return ok, nil
}

// Stats are the store counters of /v2/stats/store.
func (s *Store) Stats() map[string]uint64 {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := map[string]uint64{"watchers": uint64(len(s.watches))}
	for k, v := range s.stats {
		out[k] = v
	}
	return out
}
