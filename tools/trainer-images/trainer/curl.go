package main

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"syscall"
	"time"
)

// curl is the subset of curl the lessons use, with curl's messages and exit
// codes: -s -S -f -i -I -L -k -v, -o FILE, -w FORMAT, -m/--max-time,
// --connect-timeout, -H, -X, -d/--data.
type curlOpts struct {
	silent, showErr, fail, include, head, follow, insecure, verbose bool
	out, writeOut, method, data                                     string
	maxTime, connectTimeout                                         float64
	headers                                                         []string
	url                                                             string
}

func curlUsage() int {
	fmt.Fprintln(os.Stderr, "curl: try 'curl --help' or 'curl --manual' for more information")
	return 2
}

func parseCurl(args []string) (*curlOpts, int) {
	o := &curlOpts{}
	value := func(i *int, flag string) (string, bool) {
		if *i+1 >= len(args) {
			fmt.Fprintf(os.Stderr, "curl: option %s: requires parameter\n", flag)
			return "", false
		}
		*i++
		return args[*i], true
	}
	seconds := func(s string) float64 { f, _ := strconv.ParseFloat(s, 64); return f }
	for i := 0; i < len(args); i++ {
		a := args[i]
		var v string
		var ok bool
		switch {
		case a == "--silent":
			o.silent = true
		case a == "--show-error":
			o.showErr = true
		case a == "--fail":
			o.fail = true
		case a == "--include":
			o.include = true
		case a == "--head":
			o.head = true
		case a == "--location":
			o.follow = true
		case a == "--insecure":
			o.insecure = true
		case a == "--verbose":
			o.verbose = true
		case a == "-o" || a == "--output":
			if o.out, ok = value(&i, a); !ok {
				return nil, 2
			}
		case a == "-w" || a == "--write-out":
			if o.writeOut, ok = value(&i, a); !ok {
				return nil, 2
			}
		case a == "-m" || a == "--max-time":
			if v, ok = value(&i, a); !ok {
				return nil, 2
			}
			o.maxTime = seconds(v)
		case a == "--connect-timeout":
			if v, ok = value(&i, a); !ok {
				return nil, 2
			}
			o.connectTimeout = seconds(v)
		case a == "-H" || a == "--header":
			if v, ok = value(&i, a); !ok {
				return nil, 2
			}
			o.headers = append(o.headers, v)
		case a == "-X" || a == "--request":
			if o.method, ok = value(&i, a); !ok {
				return nil, 2
			}
		case a == "-d" || a == "--data" || a == "--data-raw":
			if o.data, ok = value(&i, a); !ok {
				return nil, 2
			}
		case a == "--retry" || a == "-A" || a == "--user-agent":
			if _, ok = value(&i, a); !ok {
				return nil, 2
			}
		case strings.HasPrefix(a, "--"):
			// Other long options (--compressed, --http1.1…) change nothing here.
		case strings.HasPrefix(a, "-") && len(a) > 1:
		cluster:
			for j, c := range a[1:] {
				switch c {
				case 's':
					o.silent = true
				case 'S':
					o.showErr = true
				case 'f':
					o.fail = true
				case 'i':
					o.include = true
				case 'I':
					o.head = true
				case 'L':
					o.follow = true
				case 'k':
					o.insecure = true
				case 'v':
					o.verbose = true
				case '4', '6':
				case 'o', 'w', 'm', 'H', 'X', 'd':
					// -sSo file: a value option ends the cluster.
					rest := a[2+j:]
					if rest == "" {
						if rest, ok = value(&i, "-"+string(c)); !ok {
							return nil, 2
						}
					}
					switch c {
					case 'o':
						o.out = rest
					case 'w':
						o.writeOut = rest
					case 'm':
						o.maxTime = seconds(rest)
					case 'H':
						o.headers = append(o.headers, rest)
					case 'X':
						o.method = rest
					case 'd':
						o.data = rest
					}
					break cluster
				default:
					fmt.Fprintf(os.Stderr, "curl: option -%c: is unknown\n", c)
					return nil, curlUsage()
				}
			}
		default:
			o.url = a
		}
	}
	if o.url == "" {
		return nil, curlUsage()
	}
	return o, 0
}

func curlMain(args []string) int {
	o, code := parseCurl(args)
	if o == nil {
		return code
	}
	raw := o.url
	if !strings.Contains(raw, "://") {
		raw = "http://" + raw
	}
	u, err := url.Parse(raw)
	if err != nil || u.Host == "" {
		return o.failWith(3, "URL rejected: Malformed input to a URL function")
	}
	host, port := u.Hostname(), u.Port()
	if port == "" {
		port = map[string]string{"https": "443"}[u.Scheme]
		if port == "" {
			port = "80"
		}
	}
	start := time.Now()
	ctx := context.Background()
	if o.maxTime > 0 {
		var cancel context.CancelFunc
		ctx, cancel = context.WithTimeout(ctx, time.Duration(o.maxTime*float64(time.Second)))
		defer cancel()
	}
	dialer := &net.Dialer{}
	if o.connectTimeout > 0 {
		dialer.Timeout = time.Duration(o.connectTimeout * float64(time.Second))
	}
	var remote string
	tr := &http.Transport{
		DisableKeepAlives: true,
		TLSClientConfig:   &tls.Config{InsecureSkipVerify: o.insecure},
		DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
			if o.verbose {
				fmt.Fprintf(os.Stderr, "*   Trying %s...\n", addr)
			}
			c, err := dialer.DialContext(ctx, network, addr)
			if err == nil {
				remote = c.RemoteAddr().String()
				if o.verbose {
					fmt.Fprintf(os.Stderr, "* Connected to %s (%s) port %s\n", host, strings.Split(remote, ":")[0], port)
				}
			}
			return c, err
		},
	}
	client := &http.Client{Transport: tr}
	if !o.follow {
		client.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	}
	method := o.method
	var body io.Reader
	if o.data != "" {
		body = strings.NewReader(o.data)
		if method == "" {
			method = http.MethodPost
		}
	}
	if method == "" {
		method = http.MethodGet
		if o.head {
			method = http.MethodHead
		}
	}
	req, err := http.NewRequestWithContext(ctx, method, u.String(), body)
	if err != nil {
		return o.failWith(3, "URL rejected: Malformed input to a URL function")
	}
	req.Header.Set("User-Agent", "curl/8.17.0")
	req.Header.Set("Accept", "*/*")
	if o.data != "" {
		req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	}
	for _, h := range o.headers {
		k, v, _ := strings.Cut(h, ":")
		req.Header.Set(strings.TrimSpace(k), strings.TrimSpace(v))
	}
	if o.verbose {
		fmt.Fprintf(os.Stderr, "> %s %s HTTP/1.1\n> Host: %s\n>\n", method, u.RequestURI(), u.Host)
	}
	resp, err := client.Do(req)
	elapsed := func() int64 { return time.Since(start).Milliseconds() }
	if err != nil {
		var dnsErr *net.DNSError
		switch {
		case errors.As(err, &dnsErr):
			return o.failWith(6, "Could not resolve host: "+host)
		case errors.Is(err, context.DeadlineExceeded) && o.maxTime > 0:
			return o.failWith(28, fmt.Sprintf("Connection timed out after %d milliseconds", elapsed()))
		case errors.Is(err, syscall.ECONNREFUSED), errors.Is(err, syscall.EHOSTUNREACH), errors.Is(err, syscall.ENETUNREACH):
			return o.failWith(7, fmt.Sprintf("Failed to connect to %s port %s after %d ms: Couldn't connect to server", host, port, elapsed()))
		case isTimeout(err):
			return o.failWith(28, fmt.Sprintf("Failed to connect to %s port %s after %d ms: Couldn't connect to server", host, port, elapsed()))
		case errors.Is(err, io.EOF), errors.Is(err, io.ErrUnexpectedEOF), errors.Is(err, syscall.ECONNRESET), strings.Contains(err.Error(), "server closed"):
			return o.failWith(52, "Empty reply from server")
		default:
			var tlsErr *tls.CertificateVerificationError
			if errors.As(err, &tlsErr) {
				return o.failWith(60, "SSL certificate problem: unable to get local issuer certificate")
			}
			return o.failWith(56, "Failure when receiving data from the peer")
		}
	}
	defer resp.Body.Close()
	if o.fail && resp.StatusCode >= 400 {
		return o.failWith(22, fmt.Sprintf("The requested URL returned error: %d", resp.StatusCode))
	}
	var w io.Writer = os.Stdout
	if o.out != "" && o.out != "-" {
		f, err := os.Create(o.out)
		if err != nil {
			return o.failWith(23, "Failure writing output to destination")
		}
		defer f.Close()
		w = f
	}
	head := fmt.Sprintf("%s %s\r\n", resp.Proto, resp.Status)
	for k, vs := range resp.Header {
		for _, v := range vs {
			head += k + ": " + v + "\r\n"
		}
	}
	head += "\r\n"
	if o.verbose {
		for _, l := range strings.Split(strings.TrimRight(head, "\r\n"), "\r\n") {
			fmt.Fprintf(os.Stderr, "< %s\n", l)
		}
	}
	if o.head || o.include {
		io.WriteString(w, head)
	}
	n, err := io.Copy(w, resp.Body)
	if err != nil {
		if errors.Is(err, context.DeadlineExceeded) {
			return o.failWith(28, fmt.Sprintf("Operation timed out after %d milliseconds", elapsed()))
		}
		return o.failWith(18, "transfer closed with outstanding read data remaining")
	}
	if o.writeOut != "" {
		fmt.Fprint(os.Stdout, expandWriteOut(o.writeOut, resp.StatusCode, n, time.Since(start), remote))
	}
	return 0
}

func isTimeout(err error) bool {
	var ne net.Error
	return errors.As(err, &ne) && ne.Timeout()
}

func (o *curlOpts) failWith(code int, msg string) int {
	if o.writeOut != "" {
		fmt.Fprint(os.Stdout, expandWriteOut(o.writeOut, 0, 0, 0, ""))
	}
	if !o.silent || o.showErr {
		fmt.Fprintf(os.Stderr, "curl: (%d) %s\n", code, msg)
	}
	return code
}

func expandWriteOut(f string, status int, size int64, total time.Duration, remote string) string {
	ip, port, _ := net.SplitHostPort(remote)
	r := strings.NewReplacer(
		`\n`, "\n", `\t`, "\t", `\r`, "\r",
		"%{http_code}", fmt.Sprintf("%03d", status),
		"%{response_code}", fmt.Sprintf("%03d", status),
		"%{size_download}", strconv.FormatInt(size, 10),
		"%{time_total}", fmt.Sprintf("%.6f", total.Seconds()),
		"%{remote_ip}", ip,
		"%{remote_port}", port,
	)
	return r.Replace(f)
}
