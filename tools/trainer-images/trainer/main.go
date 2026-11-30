// trainer is the one program behind the course's trainer/* images. It is a
// multi-call binary: started as curl, dig or kubectl (through a link) it is
// that tool; otherwise it reads the image's role from /etc/trainer-image and
// behaves as kube-lite simulates that image (web/src/engine/kube-lite/images.ts).
package main

import (
	"bufio"
	"fmt"
	"os"
	"os/signal"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"
)

// imageFile names the role of the image; each trainer/* tag has its own.
const imageFile = "/etc/trainer-image"

// image is what /etc/trainer-image says, as key=value lines.
type image map[string]string

func (im image) get(key, def string) string {
	if v, ok := im[key]; ok && v != "" {
		return v
	}
	return def
}

func readImage(path string) (image, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	im := image{}
	s := bufio.NewScanner(f)
	for s.Scan() {
		line := strings.TrimSpace(s.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		k, v, _ := strings.Cut(line, "=")
		im[strings.TrimSpace(k)] = strings.TrimSpace(v)
	}
	return im, s.Err()
}

func main() {
	name := filepath.Base(os.Args[0])
	args := os.Args[1:]
	switch name {
	case "curl":
		os.Exit(curlMain(args))
	case "dig":
		os.Exit(digMain(args))
	case "kubectl":
		os.Exit(kubectlMain(args))
	}
	// `trainer curl ...` and the others work without the links too.
	if len(args) > 0 {
		switch args[0] {
		case "curl":
			os.Exit(curlMain(args[1:]))
		case "dig":
			os.Exit(digMain(args[1:]))
		case "kubectl":
			os.Exit(kubectlMain(args[1:]))
		}
	}
	path := imageFile
	if p := os.Getenv("TRAINER_IMAGE_FILE"); p != "" { // tests outside an image
		path = p
	}
	im, err := readImage(path)
	if err != nil {
		fmt.Fprintf(os.Stderr, "trainer: %v\n", err)
		os.Exit(2)
	}
	stopOnTerm()
	switch role := im.get("role", ""); role {
	case "web":
		webMain(im)
	case "client":
		select {} // a toolbox that stays up for kubectl exec
	case "hog":
		hogMain()
	case "job":
		jobMain()
	default:
		fmt.Fprintf(os.Stderr, "trainer: unknown role %q in %s\n", role, path)
		os.Exit(2)
	}
}

// stopOnTerm ends the process on SIGTERM or SIGINT with 128+signal, as a
// process killed by the signal would report. As PID 1 of a container the
// default action would be ignored and the kubelet would wait for the grace
// period to run out.
func stopOnTerm() {
	ch := make(chan os.Signal, 1)
	signal.Notify(ch, syscall.SIGTERM, syscall.SIGINT)
	go func() {
		s := <-ch
		os.Exit(128 + int(s.(syscall.Signal)))
	}()
}

// envInt reads a non-negative integer from the environment.
func envInt(name string, def int) int {
	v, err := strconv.Atoi(strings.TrimSpace(os.Getenv(name)))
	if err != nil || v < 0 {
		return def
	}
	return v
}

// hogMain allocates MEM_MB MiB (default 64), touches every page so that
// the memory is really resident, and keeps it.
func hogMain() {
	mb := envInt("MEM_MB", 64)
	fmt.Printf("allocating %d MiB\n", mb)
	const chunk = 1 << 20
	held := make([][]byte, 0, mb)
	for i := 0; i < mb; i++ {
		b := make([]byte, chunk)
		for j := 0; j < chunk; j += 4096 {
			b[j] = byte(j)
		}
		held = append(held, b)
	}
	for {
		time.Sleep(time.Hour)
		_ = held[len(held)-1:]
	}
}

// jobMain works for DURATION seconds (default 5) and exits with EXIT_CODE
// (default 0).
func jobMain() {
	d := envInt("DURATION", 5)
	code := envInt("EXIT_CODE", 0)
	fmt.Printf("working for %d seconds\n", d)
	time.Sleep(time.Duration(d) * time.Second)
	os.Exit(code)
}
