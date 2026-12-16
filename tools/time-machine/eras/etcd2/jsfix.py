#!/usr/bin/env python3
"""Makes a Kubernetes source tree of the etcd v2 era (v0.2 to v1.5) build for
GOOS=js and run with today's Go.

This is tools/time-machine/eras/etcd3/jsfix.py (the era D rules) extended to
the trees that keep their dependencies in Godeps/_workspace/src instead of
vendor/ (v0.2 to v1.2). Rules of the old trees only are at the end.

The fixes are the same kind as tools/kube-wasm/patches/0001: js variants of
platform files (no terminal, no Unix sockets, no SIGHUP, no flock, no system
root store), with every other platform building the same code as before.
The vendored packages that need them move between releases, so each rule
checks for its files and applies only where they exist. Release-specific
changes that do not fit a rule are patches in patches/<version>/.

usage: jsfix.py KUBERNETES_SRC        (idempotent; prints what it changed)
"""
import os
import re
import sys

src = sys.argv[1]
here = os.path.dirname(os.path.abspath(__file__))
changed = []


def p(rel):
    return os.path.join(src, rel)


def exists(rel):
    return os.path.exists(p(rel))


def read(rel):
    with open(p(rel), encoding="utf-8") as f:
        return f.read()


def write(rel, text):
    path = p(rel)
    if os.path.exists(path) and open(path, encoding="utf-8").read() == text:
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    changed.append(rel)


def stub(rel, name):
    """Copies jsfix/stubs/<name> to rel."""
    with open(os.path.join(here, "jsfix", "stubs", name), encoding="utf-8") as f:
        write(rel, f.read())


GOBUILD = re.compile(r"^//go:build (.+)$", re.M)
PLUSBUILD = re.compile(r"^// \+build (.+)$", re.M)


def header_end(text):
    """Index of the package clause; constraints live before it."""
    m = re.search(r"^package \w+", text, re.M)
    return m.start() if m else 0


def exclude_js(rel):
    """Adds !js to the build constraints of a file."""
    if not exists(rel):
        return
    text = read(rel)
    head, body = text[:header_end(text)], text[header_end(text):]
    if "!js" in head:
        return
    m = GOBUILD.search(head)
    if m:
        head = head[:m.start()] + "//go:build (" + m.group(1) + ") && !js" + head[m.end():]
        # keep the +build lines consistent: one more line is ANDed
        m2 = PLUSBUILD.search(head)
        if m2:
            head = head[:m2.start()] + "// +build !js\n" + head[m2.start():]
    elif PLUSBUILD.search(head):
        m2 = PLUSBUILD.search(head)
        head = head[:m2.start()] + "// +build !js\n" + head[m2.start():]
    else:
        head = "//go:build !js\n// +build !js\n\n" + head
    write(rel, head + body)


def include_js(rel):
    """ORs js into the build constraints of a file (one +build line)."""
    if not exists(rel):
        return
    text = read(rel)
    head, body = text[:header_end(text)], text[header_end(text):]
    if re.search(r"\bjs\b", head.replace("!js", "")):
        return
    m = GOBUILD.search(head)
    if m:
        head = head[:m.start()] + "//go:build (" + m.group(1) + ") || js" + head[m.end():]
    lines = PLUSBUILD.findall(head)
    if len(lines) > 1:
        sys.exit(f"jsfix: {rel}: several +build lines, cannot OR js in")
    if lines:
        m2 = PLUSBUILD.search(head)
        head = head[:m2.start()] + "// +build " + m2.group(1) + " js" + head[m2.end():]
    if not m and not lines:
        sys.exit(f"jsfix: {rel}: no build constraint to extend")
    write(rel, head + body)


def copy_js(src_rel, dst_rel):
    """Writes dst_rel (a js-only file) with the code of src_rel, an existing
    variant for another platform whose code also works under js."""
    if not exists(src_rel):
        return
    text = read(src_rel)
    i = header_end(text)
    head = "\n".join(l for l in text[:i].splitlines() if not l.startswith("//go:build") and not l.startswith("// +build"))
    write(dst_rel, "//go:build js\n// +build js\n\n// Added by tools/time-machine/eras/etcd2/jsfix.py: a copy of "
          + os.path.basename(src_rel) + ".\n" + head.strip("\n") + "\n\n" + text[i:])


def shim(dir_rel, old, new, js_body, other_body, imports_other="", imports_js=""):
    """Replaces the expression old by new in the non-test Go files of a
    directory and defines new in a js file and a !js file."""
    d = p(dir_rel)
    if not os.path.isdir(d):
        return
    hit = False
    for f in sorted(os.listdir(d)):
        if not f.endswith(".go") or f.endswith("_test.go") or f.startswith("tmjs_"):
            continue
        rel = os.path.join(dir_rel, f)
        text = read(rel)
        if old in text:
            text = text.replace(old, new)
            # the package of old may now be unused in this file
            pkgname = old.split(".")[0]
            if pkgname + "." not in re.sub(r"//.*", "", text):
                text = re.sub(r'^(\s*)("%s")$' % re.escape(pkgname), r'\1_ \2', text, count=1, flags=re.M)
                text = text.replace('import "%s"\n' % pkgname, 'import _ "%s"\n' % pkgname)
            write(rel, text)
            hit = True
    ident = re.sub(r"\W", "", new)
    if not hit and not os.path.exists(os.path.join(d, "tmjs_" + ident + "_js.go")):
        return
    pkg = None
    for f in sorted(os.listdir(d)):
        if f.endswith(".go") and not f.endswith("_test.go"):
            m = re.search(r"^package (\w+)", read(os.path.join(dir_rel, f)), re.M)
            if m:
                pkg = m.group(1)
                break
    gen = "// Added by tools/time-machine/eras/etcd2/jsfix.py.\n\n"
    write(os.path.join(dir_rel, "tmjs_" + ident + "_js.go"),
          f"//go:build js\n// +build js\n\n{gen}package {pkg}\n\n{imports_js}{js_body}\n")
    write(os.path.join(dir_rel, "tmjs_" + ident + "_other.go"),
          f"//go:build !js\n// +build !js\n\n{gen}package {pkg}\n\n{imports_other}{other_body}\n")


def vendor_dirs(pkg):
    """The directory of a vendored package (also under staging)."""
    return [d for d in (r + pkg for r in VROOTS) if exists(d)]


VROOTS = ("vendor/", "Godeps/_workspace/src/")


# --- terminals --------------------------------------------------------------

# howeyc/gopass (kubectl password prompts, v1.6 to ~v1.13)
for d in vendor_dirs("github.com/howeyc/gopass"):
    if exists(d + "/terminal.go"):
        exclude_js(d + "/terminal.go")
        stub(d + "/terminal_tmjs_js.go", "gopass_js.go")

# docker/docker/pkg/term (kubectl exec/attach), later moby/term (v1.20 on)
for d in vendor_dirs("github.com/docker/docker/pkg/term") + vendor_dirs("github.com/moby/term"):
    if exists(d + "/term.go") and "Winsize" in read(d + "/term.go"):
        # Every platform file without an OS suffix, except the portable
        # escape proxy and key table.
        for f in sorted(os.listdir(p(d))):
            if f.endswith(".go") and not f.endswith("_test.go") and "tmjs" not in f \
                    and f not in ("ascii.go", "proxy.go") \
                    and f != "doc.go" \
                    and not re.search(r"_(linux|windows|darwin|freebsd|openbsd|netbsd|solaris)\.go$", f):
                exclude_js(d + "/" + f)
        stub(d + "/term_tmjs_js.go", "dockerterm_js.go")

# logrus IsTerminal (old releases: terminal_notwindows.go + terminal_windows.go)
for d in vendor_dirs("github.com/Sirupsen/logrus") + vendor_dirs("github.com/sirupsen/logrus"):
    for f in ("terminal_notwindows.go", "terminal_windows.go"):
        if exists(d + "/" + f):
            m = re.search(r"^func IsTerminal\(([^)]*)\) bool", read(d + "/" + f), re.M)
            if m:
                params = m.group(1)
                imp = 'import "io"\n\n' if "io." in params else ""
                write(d + "/terminal_tmjs_js.go",
                      "//go:build js\n// +build js\n\n// Added by tools/time-machine/eras/etcd2/jsfix.py.\n\n"
                      f"package logrus\n\n{imp}// IsTerminal: there is no terminal under GOOS=js.\nfunc IsTerminal({params}) bool {{ return false }}\n")
                break

# --- signals ----------------------------------------------------------------

for d in ("pkg/util/interrupt", "pkg/kubectl/util/interrupt", "staging/src/k8s.io/kubectl/pkg/util/interrupt"):
    shim(d, "syscall.SIGHUP", "tmjsSIGHUP",
         "import \"syscall\"\n\n// tmjsSIGHUP: GOOS=js has no SIGHUP.\nvar tmjsSIGHUP = syscall.SIGTERM",
         "var tmjsSIGHUP = syscall.SIGHUP", imports_other='import "syscall"\n\n')

def walk_shim(tops, old, new, js_body, other_body, imports_other="", imports_js=""):
    """shim() in every directory under tops whose Go files use old."""
    for top in tops:
        if not exists(top):
            continue
        for root, dirs, files in os.walk(p(top)):
            if any(f.endswith(".go") and not f.endswith("_test.go") and old in open(os.path.join(root, f), encoding="utf-8").read() for f in files):
                shim(os.path.relpath(root, src), old, new, js_body, other_body, imports_other, imports_js)

# The scheduler's cache debugger dumps on SIGUSR2; js has none.
walk_shim(["pkg/scheduler", "plugin/pkg/scheduler"], "syscall.SIGUSR2", "tmjsSIGUSR2",
          'import "os"\n\n// tmjsSIGUSR2: GOOS=js has no SIGUSR2.\nvar tmjsSIGUSR2 = os.Interrupt',
          "var tmjsSIGUSR2 = syscall.SIGUSR2", imports_other='import "syscall"\n\n')

# kubectl plugins replace the process (execve); js cannot.
walk_shim(["pkg/kubectl/cmd", "staging/src/k8s.io/kubectl/pkg/cmd"], "syscall.Exec(", "tmjsExec(",
          'import "errors"\n\n// tmjsExec: GOOS=js cannot replace the process; kubectl plugins do not run.\nfunc tmjsExec(argv0 string, argv []string, envv []string) error {\n\treturn errors.New("kubectl plugins are not supported here")\n}',
          "func tmjsExec(argv0 string, argv []string, envv []string) error { return syscall.Exec(argv0, argv, envv) }",
          imports_other='import "syscall"\n\n')

# --- sockets ----------------------------------------------------------------

for d in vendor_dirs("github.com/coreos/go-systemd/journal") + vendor_dirs("github.com/coreos/go-systemd/v22/journal"):
    shim(d, "syscall.UnixRights(", "tmjsUnixRights(",
         "// tmjsUnixRights: no journald under GOOS=js; the send fails earlier.\nfunc tmjsUnixRights(fds ...int) []byte { return nil }",
         "func tmjsUnixRights(fds ...int) []byte { return syscall.UnixRights(fds...) }", imports_other='import "syscall"\n\n')

# --- certificates -----------------------------------------------------------

for d in vendor_dirs("github.com/google/certificate-transparency/go/x509") + vendor_dirs("github.com/google/certificate-transparency-go/x509"):
    copy_js(d + "/root_plan9.go", d + "/root_tmjs_js.go")

# x/crypto/ssh/terminal before it wrapped x/term: the plan9 code (no terminal).
for d in vendor_dirs("golang.org/x/crypto/ssh/terminal"):
    if exists(d + "/util_plan9.go") and exists(d + "/util.go") and "js" not in read(d + "/util.go")[:600]:
        copy_js(d + "/util_plan9.go", d + "/util_tmjs_js.go")

# fsnotify without a backend for js: a watcher that reports "not supported".
# fsnotify 1.6 has a backend_other.go for js whose Watcher has no channels,
# so code that reads w.Events does not compile there: replace it too.
for d in vendor_dirs("github.com/fsnotify/fsnotify"):
    other = d + "/backend_other.go"
    if exists(other) and "Events" not in read(other):
        exclude_js(other)
    if (not exists(other) or "Events" not in read(other)) and not exists(d + "/fsnotify_others.go"):
        stub(d + "/fsnotify_tmjs_js.go", "fsnotify_js.go")

# --- files ------------------------------------------------------------------

# etcd's fileutil (pulled in through the etcd client): flock -> plain open.
for d in vendor_dirs("github.com/coreos/etcd/pkg/fileutil") + vendor_dirs("go.etcd.io/etcd/pkg/fileutil") + vendor_dirs("go.etcd.io/etcd/client/pkg/v3/fileutil"):
    if exists(d + "/lock_flock.go"):
        exclude_js(d + "/lock_flock.go")
        exclude_js(d + "/lock_unix.go")
        stub(d + "/lock_tmjs_js.go", "etcdlock_js.go")

# Hard links: GOOS=js has none (syscall.Link answers ENOSYS); kubectl's
# schema and discovery caches link a temporary file into place. Rename it.
for top in ("pkg/kubectl", "staging/src/k8s.io/kubectl", "staging/src/k8s.io/cli-runtime", "staging/src/k8s.io/client-go/discovery"):
    for root, dirs, files in os.walk(p(top)) if exists(top) else []:
        if any(f.endswith(".go") and not f.endswith("_test.go") and "os.Link(" in open(os.path.join(root, f), encoding="utf-8").read() for f in files):
            shim(os.path.relpath(root, src), "os.Link(", "tmjsLink(",
                 'import "os"\n\n// tmjsLink: GOOS=js has no hard links; the file is moved instead.\nfunc tmjsLink(oldname, newname string) error { return os.Rename(oldname, newname) }',
                 'func tmjsLink(oldname, newname string) error { return os.Link(oldname, newname) }', imports_other='import "os"\n\n')

# Socket options (SO_REUSEPORT, SO_REUSEADDR) through x/sys/unix: the
# apiserver's --permit-port-sharing (v1.19 on) and etcd's client transport
# (etcd 3.5). Go's in-process network under GOOS=js has no socket options;
# the same functions do nothing there.
SOCKOPT_FUNC = re.compile(r"^func (\w+)\(([^)]*)\) error \{", re.M)

def noop_funcs(rel, js_rel):
    text = read(rel)
    funcs = SOCKOPT_FUNC.findall(text)
    if not funcs or "x/sys/unix" not in text:
        return
    pkg = re.search(r"^package (\w+)", text, re.M).group(1)
    body = "".join(f"func {n}({a}) error {{ return nil }}\n\n" for n, a in funcs)
    imp = 'import "syscall"\n\n' if "syscall." in body else ""
    exclude_js(rel)
    write(js_rel, "//go:build js\n// +build js\n\n// Added by tools/time-machine/eras/etcd2/jsfix.py: no socket options\n"
          f"// under GOOS=js.\n\npackage {pkg}\n\n{imp}{body.rstrip()}\n")

for rel in ("staging/src/k8s.io/apiserver/pkg/server/options/serving_unix.go",
            "vendor/go.etcd.io/etcd/client/pkg/v3/transport/sockopt_unix.go",
            "vendor/go.etcd.io/etcd/pkg/transport/sockopt_unix.go"):
    js_rel = rel.replace("_unix.go", "_tmjs_js.go")
    if exists(rel.replace("_unix.go", "_wasm.go")):
        # etcd 3.6 has its own wasm variant (v1.34 on).
        if exists(js_rel):
            os.remove(p(js_rel))
            changed.append(js_rel + " (removed)")
        continue
    if exists(rel):
        noop_funcs(rel, js_rel)

# v1.7: the apiextensions-apiserver packages carry a misspelt import comment
# ("k8s.io/apiextension-server"), which GOPATH mode enforces.
for top in ("staging/src/k8s.io/apiextensions-apiserver",):
    if exists(top):
        for root, _, files in os.walk(p(top)):
            for f in files:
                if f.endswith(".go"):
                    rel = os.path.relpath(os.path.join(root, f), p("."))
                    t = read(rel)
                    if '// import "k8s.io/apiextension-server' in t:
                        write(rel, re.sub(r' // import "k8s\.io/apiextension-server[^"]*"', "", t))

# kardianos/osext (v1.12 to ~v1.15): executable() lives in per-OS files.
for d in vendor_dirs("github.com/kardianos/osext"):
    if exists(d + "/osext.go") and "executable()" in read(d + "/osext.go") and not exists(d + "/osext_go18.go"):
        write(d + "/osext_tmjs_js.go",
              "//go:build js\n// +build js\n\n// Added by tools/time-machine/eras/etcd2/jsfix.py.\n\n"
              "package osext\n\nimport \"os\"\n\nfunc executable() (string, error) { return os.Executable() }\n")

# --- newer trees: what tools/kube-wasm/patches/0001 does for v1.37 ------------

def js_file(rel, pkg, imports, body):
    imp = ""
    if imports:
        imp = "import (\n" + "".join(f'\t"{i}"\n' for i in imports) + ")\n\n"
    write(rel, "//go:build js\n// +build js\n\n// Added by tools/time-machine/eras/etcd2/jsfix.py.\n\n"
          f"package {pkg}\n\n{imp}{body.strip()}\n")

def funcs_of(rel):
    return set(re.findall(r"^func (\w+)\(", read(rel), re.M))

# mount-utils (v1.2x on): there are no mounts in a browser tab.
for d in ("staging/src/k8s.io/mount-utils", "vendor/k8s.io/utils/mount"):
    rel = d + "/mount_helper_unix.go"
    if exists(rel) and ("x/sys/unix" in read(rel) or "syscall." in read(rel)):
        fs = funcs_of(rel)
        body = ""
        imports = []
        if "IsCorruptedMnt" in fs:
            body += "func IsCorruptedMnt(err error) bool { return false }\n\n"
        if "isMountPointMatch" in fs:
            body += "func isMountPointMatch(mp MountPoint, dir string) bool { return mp.Path == dir }\n\n"
        if "PathExists" in fs:
            imports = ["errors", "io/fs", "os"]
            body += """func PathExists(path string) (bool, error) {
	_, err := os.Stat(path)
	if err == nil {
		return true, nil
	}
	if errors.Is(err, fs.ErrNotExist) {
		return false, nil
	}
	return false, err
}
"""
        exclude_js(rel)
        js_file(d + "/mount_helper_tmjs_js.go", "mount", imports, body)

# pkg/probe (v1.2x on): the probe dialer sets SO_LINGER.
rel = "pkg/probe/dialer_others.go"
if exists(rel) and "ProbeDialer" in read(rel) and ("syscall." in read(rel) or "x/sys/unix" in read(rel)):
    exclude_js(rel)
    js_file("pkg/probe/dialer_tmjs_js.go", "probe", ["net"],
            "// ProbeDialer returns a plain dialer: no socket options under GOOS=js.\nfunc ProbeDialer() *net.Dialer { return &net.Dialer{} }")

# prometheus/procfs (v1.28 on): isRealProc reads the file system type with
# syscall.Statfs, which GOOS=js lacks; the variant of the platforms without
# it answers true.
for d in vendor_dirs("github.com/prometheus/procfs"):
    if exists(d + "/fs_statfs_type.go") and exists(d + "/fs_statfs_notype.go"):
        exclude_js(d + "/fs_statfs_type.go")
        include_js(d + "/fs_statfs_notype.go")

# pkg/securitycontext (v1.3x): the CPUs a container may use.
if exists("pkg/securitycontext/util_linux.go") and "func possibleCPUs" in read("pkg/securitycontext/util_linux.go") \
        and not exists("pkg/securitycontext/util_others.go"):
    js_file("pkg/securitycontext/util_tmjs_js.go", "securitycontext", [], "func possibleCPUs() []int { return nil }")

# pkg/util/filesystem: the Unix variant is plain os calls.
rel = "pkg/util/filesystem/util_unix.go"
if exists(rel) and "x/sys/unix" not in read(rel):
    include_js(rel)

# --- Windows behaviour -----------------------------------------------------
# Where a file has a Windows twin that needs no Windows API, js gets a copy
# of the twin: terminal resize events by polling, no umask.
def windows_twin(d, base):
    if exists(f"{d}/{base}.go") and exists(f"{d}/{base}_windows.go"):
        twin = read(f"{d}/{base}_windows.go")
        if "x/sys/windows" in twin or "syscall." in twin:
            sys.exit(f"jsfix: {d}/{base}_windows.go uses the Windows API")
        exclude_js(f"{d}/{base}.go")
        copy_js(f"{d}/{base}_windows.go", f"{d}/{base}_tmjs_js.go")

for d in ("pkg/util/term", "pkg/kubectl/util/term", "staging/src/k8s.io/kubectl/pkg/util/term"):
    windows_twin(d, "resizeevents")
for d in ("pkg/kubectl/util", "staging/src/k8s.io/kubectl/pkg/util"):
    windows_twin(d, "umask")

# --- newer Go ---------------------------------------------------------------
# Old code that today's Go rejects at run time.

def replace_in(rel, old, new):
    if exists(rel):
        text = read(rel)
        if old in text:
            write(rel, text.replace(old, new))

# ugorji/go codec (until ~2018): Go 1.20+ panics on a base64 alphabet with a
# repeated symbol. The alphabet only names generated identifiers (codecgen).
for d in vendor_dirs("github.com/ugorji/go/codec"):
    replace_in(d + "/gen.go",
               '"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789__"',
               '"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_."')

# glog writes to files in /tmp unless -logtostderr is set, and exits when it
# cannot create them. Packages of v0.2 and v0.3 log in their init functions,
# before the runtime sets the flag: log to stderr from the start.
for d in vendor_dirs("github.com/golang/glog"):
    replace_in(d + "/glog.go", 'flag.BoolVar(&logging.toStderr, "logtostderr", false,',
               'flag.BoolVar(&logging.toStderr, "logtostderr", true,')

# Vendored packages with vendor directories of their own import their
# dependencies by the full path through that directory: Docker of early 2015
# (v0.8 to v0.11) imports "github.com/docker/docker/vendor/src/code.google.com/
# p/go/src/pkg/archive/tar", go-dockerclient (v0.18 to v1.0)
# "github.com/fsouza/go-dockerclient/vendor/github.com/docker/docker/...".
# Go now reads any directory named vendor as a vendor root and wants the
# import relative to it.
for root_rel in VROOTS:
    if not exists(root_rel):
        continue
    for root, dirs, _ in os.walk(p(root_rel)):
        if "vendor" not in dirs:
            continue
        owner = os.path.relpath(root, p(root_rel))
        if owner == ".":
            continue
        prefix = '"' + owner.replace(os.sep, "/") + "/vendor/"
        for r2, _, names in os.walk(root):
            for n in names:
                if n.endswith(".go"):
                    rel = os.path.relpath(os.path.join(r2, n), p(""))
                    replace_in(rel, prefix, '"')

# --- copies nested in other vendored packages -------------------------------
# go-dockerclient carries its own Docker and logrus under external/ and
# vendor/ (v0.18 to v1.2); vendor_dirs() does not see them.
def nested_dirs(suffix):
    """Every directory under the vendor roots whose path ends with suffix."""
    found = []
    for root_rel in VROOTS:
        if not exists(root_rel):
            continue
        for root, dirs, _ in os.walk(p(root_rel)):
            rel = os.path.relpath(root, src)
            if rel.replace(os.sep, "/").endswith("/" + suffix):
                found.append(rel)
    return found

for d in nested_dirs("github.com/Sirupsen/logrus"):
    if d in vendor_dirs("github.com/Sirupsen/logrus"):
        continue
    for f in ("terminal_notwindows.go", "terminal_windows.go"):
        if exists(d + "/" + f):
            m = re.search(r"^func IsTerminal\(([^)]*)\) bool", read(d + "/" + f), re.M)
            if m:
                params = m.group(1)
                imp = 'import "io"\n\n' if "io." in params else ""
                write(d + "/terminal_tmjs_js.go",
                      "//go:build js\n// +build js\n\n// Added by tools/time-machine/eras/etcd2/jsfix.py.\n\n"
                      f"package logrus\n\n{imp}// IsTerminal: there is no terminal under GOOS=js.\nfunc IsTerminal({params}) bool {{ return false }}\n")
                break

# Docker's pkg/system: no mknod under GOOS=js, and the stat of the
# "unsupported" platforms reads the BSD field Mtimespec, which js names
# Mtime and MtimeNsec.
for d in nested_dirs("github.com/docker/docker/pkg/system"):
    shim(d, "syscall.Mknod(", "tmjsMknod(",
         'import "syscall"\n\n// tmjsMknod: GOOS=js has no device nodes.\nfunc tmjsMknod(path string, mode uint32, dev int) error { return syscall.ENOSYS }',
         "func tmjsMknod(path string, mode uint32, dev int) error { return syscall.Mknod(path, mode, dev) }",
         imports_other='import "syscall"\n\n')
    rel = d + "/stat_unsupported.go"
    if exists(rel) and "s.Mtimespec" in read(rel):
        t = read(rel)
        exclude_js(rel)
        i = header_end(t)
        write(d + "/stat_tmjs_js.go", "//go:build js\n// +build js\n\n// Added by tools/time-machine/eras/etcd2/jsfix.py: stat_unsupported.go\n"
              "// with the js names of the modification time.\n\n"
              + t[i:].replace("s.Mtimespec", "syscall.Timespec{Sec: s.Mtime, Nsec: s.MtimeNsec}"))

# godbus/dbus: no Unix sockets with credentials under GOOS=js; without the
# unix transport a connection fails with "unknown transport".
for d in nested_dirs("github.com/godbus/dbus"):
    exclude_js(d + "/transport_unix.go")

# boltdb (through etcd's storage backend, v1.2 and v1.3): the map size lives
# in per-architecture files and the file locking in a Unix file.
for d in nested_dirs("github.com/boltdb/bolt"):
    if not exists(d + "/bolt_unix.go") or exists(d + "/bolt_tmjs_js.go"):
        continue
    exclude_js(d + "/bolt_unix.go")
    js_body = """import (
	"errors"
	"os"
	"time"
)

// maxMapSize and maxAllocSize as on 32-bit platforms.
const maxMapSize = 0x7FFFFFFF
const maxAllocSize = 0xFFFFFFF

var brokenUnaligned = false

var errTMJS = errors.New("bolt: memory-mapped files are not available under GOOS=js")

func flock(f *os.File, exclusive bool, timeout time.Duration) error { return nil }
func funlock(f *os.File) error                                      { return nil }
func mmap(db *DB, sz int) error                                     { return errTMJS }
func munmap(db *DB) error                                           { return nil }
"""
    t = "//go:build js\n// +build js\n\n// Added by tools/time-machine/eras/etcd2/jsfix.py.\n\npackage bolt\n\n" + js_body
    # Releases whose bolt has no brokenUnaligned do not declare it.
    if "brokenUnaligned" not in read(d + "/db.go") + read(d + "/bucket.go"):
        t = t.replace("var brokenUnaligned = false\n\n", "")
    if "madvise" in read(d + "/bolt_unix.go"):
        t += "func madvise(b []byte, advice int) error { return nil }\n"
    write(d + "/bolt_tmjs_js.go", t)

# armon/go-metrics (through hashicorp raft, v1.2): the default dump signal
# SIGUSR1, which GOOS=js lacks; the Windows variant uses SIGBREAK.
for d in nested_dirs("github.com/armon/go-metrics"):
    if exists(d + "/const_unix.go") and "SIGUSR1" in read(d + "/const_unix.go"):
        exclude_js(d + "/const_unix.go")
        js_file(d + "/const_tmjs_js.go", "metrics", ["syscall"],
                "// DefaultSignal: GOOS=js has no SIGUSR1; the signal never arrives.\nconst DefaultSignal = syscall.SIGTERM")

# --- start-up delays ---------------------------------------------------------
# Before the controller-manager allocates node CIDRs it lists the nodes with
# wait.Poll(10*time.Second, ...), which waits 10 s before the first try; the
# controllers started after it (deployment, replicaset in some releases)
# wait with it. A tab cannot afford that at every start: list at once.
for rel in ("pkg/controller/node/nodecontroller.go", "pkg/controller/node/ipam/cidr_allocator.go",
            "pkg/controller/nodeipam/ipam/cidr_allocator.go"):
    replace_in(rel, "wait.Poll(10*time.Second, apiserverStartupGracePeriod", "wait.PollImmediate(10*time.Second, apiserverStartupGracePeriod")

# --- one process, several components -----------------------------------------
# k8s.io/apiserver lets a process set up its signal handler once and panics on
# the second call; here the apiserver, controller-manager and scheduler each
# set it up. The function that closes onlyOneSignalHandler (SetupSignalHandler
# until v1.17, SetupSignalContext later) runs once; later calls get its result.
SIGNAL_FUNCS = (("SetupSignalContext", "context.Context"), ("SetupSignalHandler", "<-chan struct{}"))
for rel in ("staging/src/k8s.io/apiserver/pkg/server/signal.go",
            "vendor/k8s.io/apiserver/pkg/server/signal.go"):
    if not exists(rel) or "tmjsSignalOnce" in read(rel):
        continue
    text = read(rel)
    for name, typ in SIGNAL_FUNCS:
        head = f"func {name}() {typ} {{\n\tclose(onlyOneSignalHandler)"
        if head not in text:
            continue
        text = text.replace(f"func {name}() {typ} {{", f"func tmjs{name}() {typ} {{", 1)
        text += f"""
var (
	tmjsSignalOnce   sync.Once
	tmjsSignalResult {typ}
)

func {name}() {typ} {{
	tmjsSignalOnce.Do(func() {{ tmjsSignalResult = tmjs{name}() }})
	return tmjsSignalResult
}}
"""
        if '"sync"' not in text:
            text = text.replace("import (\n", 'import (\n\t"sync"\n', 1)
        write(rel, text)
        break

# --- vendor/modules.txt of Go 1.14 to 1.16 ------------------------------------
# `go mod vendor` of those releases wrote a wildcard replacement header
# ("# path => replacement") right after the module's own header and listed
# some of the module's packages under it. Go 1.27 takes such packages for a
# module without a version and refuses the build ("updates to go.mod
# needed"). The wildcard headers carry no packages of their own; moving them
# to the end leaves every package under the header of its module.
if exists("vendor/modules.txt"):
    lines = read("vendor/modules.txt").split("\n")
    body, wild = [], []
    for i, l in enumerate(lines):
        if l.startswith("# ") and " => " in l and len(l[2:].split(" => ")[0].split()) == 1:
            wild.append(l)
        else:
            body.append(l)
    # Already at the end (or none): nothing to do.
    tail = [l for l in lines if l][-len(wild):] if wild else []
    if wild and tail != wild:
        while body and body[-1] == "":
            body.pop()
        write("vendor/modules.txt", "\n".join(body + wild) + "\n")

# configz: each component registers its configuration for /configz under a
# name, and in v1.9 the controller-manager and the scheduler both use
# "componentconfig". In one process the second registration failed and the
# scheduler exited. The later one now gets an unregistered Config.
for rel in ("pkg/util/configz/configz.go", "staging/src/k8s.io/component-base/configz/configz.go"):
    replace_in(rel, """	if _, found := configs[name]; found {
		return nil, fmt.Errorf("register config %q twice", name)
	}""", """	if _, found := configs[name]; found {
		// Several components in one process (tools/time-machine).
		return &Config{}, nil
	}""")

# component-base logs (v1.2x on): each component's command applies the
# logging configuration, and a second application in one process fails with
# "already applied earlier". The first component's configuration stays.
for rel in ("staging/src/k8s.io/component-base/logs/api/v1/options.go",):
    replace_in(rel, 'return errors.New("logging configuration was already applied earlier, changing it is not allowed")',
               'return nil // several components in one process (tools/time-machine)')
    # errors may have had no other use in the file.
    if exists(rel) and "tools/time-machine" in read(rel) and "var _ = errors.New" not in read(rel):
        write(rel, read(rel) + "\nvar _ = errors.New // tools/time-machine: keeps the import used\n")

# v1.7 to ~v1.9 hostPath volume type checks: the linux/darwin variant reads
# syscall.Stat_t, which GOOS=js has too.
rel = "pkg/volume/host_path/host_path_unix.go"
if exists(rel) and "Stat_t" in read(rel):
    include_js(rel)

# === rules of the etcd v2 era trees ========================================

# go-bindata-assetfs (the swagger UI files): AssetFile embeds *bytes.Reader
# and FakeFile, and bytes.Reader has had a Size method since Go 1.5, so
# Size is ambiguous and AssetFile no longer is an os.FileInfo.
for d in vendor_dirs("github.com/elazarl/go-bindata-assetfs"):
    rel = d + "/assetfs.go"
    t = read(rel) if exists(rel) else ""
    if "*bytes.Reader" in t and "FakeFile" in t and "func (f *AssetFile) Size()" not in t:
        write(rel, t + "\n// Size resolves the ambiguity with bytes.Reader.Size (Go 1.5+);\n"
              "// added by tools/time-machine/eras/etcd2/jsfix.py.\n"
              "func (f *AssetFile) Size() int64 { return f.FakeFile.Size() }\n")

# The client accepts a host:port without a scheme (-master=127.0.0.1:8080):
# it parses the string as a URL and adds http:// when no scheme came out.
# Since Go 1.8, url.Parse refuses "127.0.0.1:8080" outright ("first path
# segment in URL cannot contain colon"), so the fallback never ran.
HOST_PARSE = "hostURL, err := url.Parse(base)\n"
HOST_GUARD = ("\tif err != nil && !strings.Contains(base, \"://\") {\n"
              "\t\t// Go 1.8+ refuses host:port; take the no-scheme path (tools/time-machine).\n"
              "\t\thostURL, err = &url.URL{}, nil\n\t}\n")
for top in ("pkg/client",):
    for root, _, files in os.walk(p(top)) if exists(top) else []:
        for f in files:
            if not f.endswith(".go") or f.endswith("_test.go"):
                continue
            rel = os.path.relpath(os.path.join(root, f), src)
            t = read(rel)
            if HOST_PARSE in t and "tools/time-machine" not in t:
                t = t.replace(HOST_PARSE, HOST_PARSE + HOST_GUARD, 1)
                if '"strings"' not in t:
                    t = t.replace("import (\n", 'import (\n\t"strings"\n', 1)
                write(rel, t)

for c in changed:
    print("jsfix:", c)
