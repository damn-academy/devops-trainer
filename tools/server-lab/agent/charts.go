package main

// Helm repositories for a space without internet. A lesson adds a chart
// repository by its public address (helm repo add traefik
// https://traefik.github.io/charts); offline, the space's machines resolve
// that host to the kuberoot media pod, which serves a copy of the
// repository kept in kuberoot-host (<dir>/<host>/<path>) over HTTPS with a
// certificate for those hosts, signed by a CA made here at start and
// trusted only by the space's machines. The lesson's commands stay the same.

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/pem"
	"math/big"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// chartHosts are the hosts under dir: one directory each.
func chartHosts(dir string) []string {
	es, _ := os.ReadDir(dir)
	var hs []string
	for _, e := range es {
		if e.IsDir() {
			hs = append(hs, e.Name())
		}
	}
	return hs
}

// chartCert makes a CA and a certificate for hosts signed by it.
func chartCert(hosts []string) (tls.Certificate, []byte, error) {
	caKey, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return tls.Certificate{}, nil, err
	}
	now := time.Now()
	ca := &x509.Certificate{
		SerialNumber: big.NewInt(1), Subject: pkix.Name{CommonName: "server-lab space charts CA"},
		NotBefore: now.Add(-time.Hour), NotAfter: now.AddDate(1, 0, 0),
		IsCA: true, BasicConstraintsValid: true, KeyUsage: x509.KeyUsageCertSign,
	}
	caDER, err := x509.CreateCertificate(rand.Reader, ca, ca, &caKey.PublicKey, caKey)
	if err != nil {
		return tls.Certificate{}, nil, err
	}
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return tls.Certificate{}, nil, err
	}
	leaf := &x509.Certificate{
		SerialNumber: big.NewInt(2), Subject: pkix.Name{CommonName: hosts[0]}, DNSNames: hosts,
		NotBefore: now.Add(-time.Hour), NotAfter: now.AddDate(1, 0, 0),
		KeyUsage: x509.KeyUsageDigitalSignature, ExtKeyUsage: []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
	}
	caCert, _ := x509.ParseCertificate(caDER)
	der, err := x509.CreateCertificate(rand.Reader, leaf, caCert, &key.PublicKey, caKey)
	if err != nil {
		return tls.Certificate{}, nil, err
	}
	return tls.Certificate{Certificate: [][]byte{der}, PrivateKey: key}, pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: caDER}), nil
}

// spaceTLS is the handler of the space's HTTPS hosts: the registry at
// /v2/ (named after the host, so registry.forge.edu/v2/team/site is
// registry.forge.edu/team/site), the training forge's repositories at
// forge.edu, and the chart repositories under dir by host.
func spaceTLS(dir string, forge, registry http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		host := filepath.Base(hostOnly(r.Host))
		switch {
		case registry != nil && strings.HasPrefix(r.URL.Path, "/v2/") || registry != nil && r.URL.Path == "/v2":
			registry.ServeHTTP(w, r)
		case forge != nil && host == ForgeHost:
			forge.ServeHTTP(w, r)
		case dir != "":
			http.FileServer(http.Dir(filepath.Join(dir, host))).ServeHTTP(w, r)
		default:
			http.NotFound(w, r)
		}
	})
}

// serveSpace serves the chart hosts under dir and the extra hosts (the
// forge's and the registry's) on :443 with one certificate, and writes its
// CA to caOut.
func serveSpace(dir, caOut string, extra []string, h http.Handler) error {
	var hosts []string
	if dir != "" {
		hosts = chartHosts(dir)
	}
	hosts = append(hosts, extra...)
	if len(hosts) == 0 {
		return nil
	}
	cert, caPEM, err := chartCert(hosts)
	if err != nil {
		return err
	}
	if caOut != "" {
		if err := os.WriteFile(caOut, caPEM, 0o644); err != nil {
			return err
		}
	}
	srv := &http.Server{Addr: ":443", Handler: h, TLSConfig: &tls.Config{Certificates: []tls.Certificate{cert}, MinVersion: tls.VersionTLS12}}
	return srv.ListenAndServeTLS("", "")
}
