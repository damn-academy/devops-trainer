#!/usr/bin/env python3
"""Makes a Kubernetes source tree (v1.6 to v1.36) build for GOOS=js and run
with today's Go.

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
    write(dst_rel, "//go:build js\n// +build js\n\n// Added by tools/time-machine/eras/etcd3/jsfix.py: a copy of "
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
    gen = "// Added by tools/time-machine/eras/etcd3/jsfix.py.\n\n"
    write(os.path.join(dir_rel, "tmjs_" + ident + "_js.go"),
          f"//go:build js\n// +build js\n\n{gen}package {pkg}\n\n{imports_js}{js_body}\n")
    write(os.path.join(dir_rel, "tmjs_" + ident + "_other.go"),
          f"//go:build !js\n// +build !js\n\n{gen}package {pkg}\n\n{imports_other}{other_body}\n")


def vendor_dirs(pkg):
    """The directory of a vendored package (also under staging)."""
    return [d for d in ("vendor/" + pkg,) if exists(d)]


# --- terminals --------------------------------------------------------------

# howeyc/gopass (kubectl password prompts, v1.6 to ~v1.13)
if exists("vendor/github.com/howeyc/gopass/terminal.go"):
    exclude_js("vendor/github.com/howeyc/gopass/terminal.go")
    stub("vendor/github.com/howeyc/gopass/terminal_tmjs_js.go", "gopass_js.go")

# docker/docker/pkg/term (kubectl exec/attach)
for d in vendor_dirs("github.com/docker/docker/pkg/term"):
    if exists(d + "/term.go") and "Winsize" in read(d + "/term.go"):
        # Every platform file without an OS suffix, except the portable
        # escape proxy and key table.
        for f in sorted(os.listdir(p(d))):
            if f.endswith(".go") and not f.endswith("_test.go") and "tmjs" not in f \
                    and f not in ("ascii.go", "proxy.go") \
                    and not re.search(r"_(linux|windows|darwin|freebsd|openbsd|netbsd|solaris|bsd|unix)\.go$", f):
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
                      "//go:build js\n// +build js\n\n// Added by tools/time-machine/eras/etcd3/jsfix.py.\n\n"
                      f"package logrus\n\n{imp}// IsTerminal: there is no terminal under GOOS=js.\nfunc IsTerminal({params}) bool {{ return false }}\n")
                break

# --- signals ----------------------------------------------------------------

for d in ("pkg/util/interrupt", "staging/src/k8s.io/kubectl/pkg/util/interrupt"):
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

for d in vendor_dirs("github.com/coreos/go-systemd/journal"):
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
for d in vendor_dirs("github.com/fsnotify/fsnotify"):
    if not exists(d + "/backend_other.go") and not exists(d + "/fsnotify_others.go"):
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

for d in ("pkg/util/term", "staging/src/k8s.io/kubectl/pkg/util/term"):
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
replace_in("vendor/github.com/ugorji/go/codec/gen.go",
           '"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789__"',
           '"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_."')

# --- start-up delays ---------------------------------------------------------
# Before the controller-manager allocates node CIDRs it lists the nodes with
# wait.Poll(10*time.Second, ...), which waits 10 s before the first try; the
# controllers started after it (deployment, replicaset in some releases)
# wait with it. A tab cannot afford that at every start: list at once.
for rel in ("pkg/controller/node/nodecontroller.go", "pkg/controller/node/ipam/cidr_allocator.go",
            "pkg/controller/nodeipam/ipam/cidr_allocator.go"):
    replace_in(rel, "wait.Poll(10*time.Second, apiserverStartupGracePeriod", "wait.PollImmediate(10*time.Second, apiserverStartupGracePeriod")

for c in changed:
    print("jsfix:", c)
