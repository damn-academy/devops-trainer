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

package memetcd

import (
	"reflect"
	"strings"

	pb "go.etcd.io/etcd/api/v3/etcdserverpb"
	"go.etcd.io/etcd/api/v3/mvccpb"
	"google.golang.org/grpc"
	"google.golang.org/grpc/codes"
)

// Errors carry the gRPC codes and messages of etcd's rpctypes; the etcd
// client recognises them by their message, in every release.
var (
	errFutureRev     = grpc.Errorf(codes.OutOfRange, "etcdserver: mvcc: required revision is a future revision")
	errCompacted     = grpc.Errorf(codes.OutOfRange, "etcdserver: mvcc: required revision has been compacted")
	errLeaseNotFound = grpc.Errorf(codes.NotFound, "etcdserver: requested lease not found")
	errLeaseExist    = grpc.Errorf(codes.FailedPrecondition, "etcdserver: lease already exists")
	errKeyNotFound   = grpc.Errorf(codes.InvalidArgument, "etcdserver: key not found")
	errNestedTxn     = grpc.Errorf(codes.Unimplemented, "memetcd: nested transactions are not supported")
)

// field returns the named field of the struct p points to (or of the struct
// held in the interface p), or an invalid Value when this etcd release does
// not have it.
func field(p interface{}, name string) reflect.Value {
	v := reflect.ValueOf(p)
	for v.Kind() == reflect.Ptr || v.Kind() == reflect.Interface {
		if v.IsNil() {
			return reflect.Value{}
		}
		v = v.Elem()
	}
	if v.Kind() != reflect.Struct {
		return reflect.Value{}
	}
	return v.FieldByName(name)
}

func boolField(p interface{}, name string) bool {
	f := field(p, name)
	return f.IsValid() && f.Kind() == reflect.Bool && f.Bool()
}

func int64Field(p interface{}, name string) int64 {
	f := field(p, name)
	if f.IsValid() && f.Kind() == reflect.Int64 {
		return f.Int()
	}
	return 0
}

func bytesField(p interface{}, name string) []byte {
	f := field(p, name)
	if f.IsValid() && f.Kind() == reflect.Slice && f.Type().Elem().Kind() == reflect.Uint8 {
		return f.Bytes()
	}
	return nil
}

// enumSliceField returns a repeated enum field as wire numbers.
func enumSliceField(p interface{}, name string) []int64 {
	f := field(p, name)
	if !f.IsValid() || f.Kind() != reflect.Slice {
		return nil
	}
	out := make([]int64, f.Len())
	for i := range out {
		out[i] = f.Index(i).Int()
	}
	return out
}

// setField sets the named field when this etcd release has it.
func setField(p interface{}, name string, value interface{}) {
	f := field(p, name)
	if f.IsValid() && f.CanSet() && reflect.TypeOf(value).AssignableTo(f.Type()) {
		f.Set(reflect.ValueOf(value))
	} else if f.IsValid() && f.CanSet() && reflect.TypeOf(value).ConvertibleTo(f.Type()) {
		f.Set(reflect.ValueOf(value).Convert(f.Type()))
	}
}

// isProgressRequest reports whether req is a progress request (etcd 3.4).
func isProgressRequest(req *pb.WatchRequest) bool {
	u := field(req, "RequestUnion")
	if !u.IsValid() || u.IsNil() {
		return false
	}
	return strings.HasSuffix(u.Elem().Type().String(), "WatchRequest_ProgressRequest")
}

// withoutPrevKV returns ev without its previous key-value.
func withoutPrevKV(ev *mvccpb.Event) *mvccpb.Event {
	if f := field(ev, "PrevKv"); !f.IsValid() || f.IsNil() {
		return ev
	}
	out := *ev
	setField(&out, "PrevKv", (*mvccpb.KeyValue)(nil))
	return &out
}
