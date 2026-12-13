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

package main

import (
	"crypto/tls"
	"crypto/x509"
	"io/ioutil"
	"net"
	"net/http"
	"net/http/httputil"
	"net/url"
	"time"
)

// servePlainProxy serves plainAddr as a reverse proxy to the apiserver's TLS
// port, adding the admin token to requests that carry no credentials. The
// glue of releases without an insecure port (v1.20 on) calls it, so that
// every release offers the same plain admin endpoint to in-process clients
// and the page. One TLS connection pool serves all of them.
func servePlainProxy(o *Options) error {
	ca, err := ioutil.ReadFile(o.pki("ca.crt"))
	if err != nil {
		return err
	}
	pool := x509.NewCertPool()
	pool.AppendCertsFromPEM(ca)
	target, _ := url.Parse("https://127.0.0.1:" + securePort)
	proxy := httputil.NewSingleHostReverseProxy(target)
	proxy.FlushInterval = -1
	proxy.Transport = &http.Transport{
		DialContext:         (&net.Dialer{}).DialContext,
		TLSClientConfig:     &tls.Config{RootCAs: pool, ServerName: "127.0.0.1"},
		ForceAttemptHTTP2:   true,
		MaxIdleConnsPerHost: 32,
		IdleConnTimeout:     time.Hour,
	}
	token := o.token
	lis, err := net.Listen("tcp", plainAddr)
	if err != nil {
		return err
	}
	go func() {
		srv := &http.Server{ReadHeaderTimeout: time.Minute, Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Header.Get("Authorization") == "" {
				r.Header.Set("Authorization", "Bearer "+token)
			}
			proxy.ServeHTTP(w, r)
		})}
		if err := srv.Serve(lis); err != nil {
			logf("plain proxy stopped: %v", err)
		}
	}()
	return nil
}
