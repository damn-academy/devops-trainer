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

// serveCharts serves dir's hosts on :443 and writes the CA to caOut.
func serveCharts(dir, caOut string) error {
	hosts := chartHosts(dir)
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
	h := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.FileServer(http.Dir(filepath.Join(dir, filepath.Base(r.Host)))).ServeHTTP(w, r)
	})
	srv := &http.Server{Addr: ":443", Handler: h, TLSConfig: &tls.Config{Certificates: []tls.Certificate{cert}, MinVersion: tls.VersionTLS12}}
	return srv.ListenAndServeTLS("", "")
}
