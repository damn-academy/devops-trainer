package main

import (
	"bufio"
	"encoding/binary"
	"errors"
	"fmt"
	"math/rand/v2"
	"net"
	"os"
	"strings"
	"time"
)

// dig is the subset of dig the lessons use: dig [@server] NAME [TYPE]
// [+short] [+search], with the answer printed in dig's layout. Types: A,
// AAAA, CNAME, SRV, TXT, PTR, NS (and -x ADDR for PTR).

var dnsTypes = map[string]uint16{"A": 1, "NS": 2, "CNAME": 5, "PTR": 12, "TXT": 16, "AAAA": 28, "SRV": 33, "ANY": 255}

func typeName(t uint16) string {
	for k, v := range dnsTypes {
		if v == t {
			return k
		}
	}
	return fmt.Sprintf("TYPE%d", t)
}

var rcodes = []string{"NOERROR", "FORMERR", "SERVFAIL", "NXDOMAIN", "NOTIMP", "REFUSED"}

type resolvConf struct {
	servers []string
	search  []string
	ndots   int
}

func readResolvConf() resolvConf {
	rc := resolvConf{ndots: 1}
	f, err := os.Open("/etc/resolv.conf")
	if err != nil {
		return resolvConf{servers: []string{"127.0.0.1"}, ndots: 1}
	}
	defer f.Close()
	s := bufio.NewScanner(f)
	for s.Scan() {
		fields := strings.Fields(s.Text())
		if len(fields) < 2 {
			continue
		}
		switch fields[0] {
		case "nameserver":
			rc.servers = append(rc.servers, fields[1])
		case "search", "domain":
			rc.search = fields[1:]
		case "options":
			for _, o := range fields[1:] {
				if v, ok := strings.CutPrefix(o, "ndots:"); ok {
					fmt.Sscan(v, &rc.ndots)
				}
			}
		}
	}
	if len(rc.servers) == 0 {
		rc.servers = []string{"127.0.0.1"}
	}
	return rc
}

type rr struct {
	name  string
	typ   uint16
	ttl   uint32
	value string
}

type dnsReply struct {
	id                   uint16
	rcode                int
	flags                string
	answers              []rr
	authority, additonal int
	size                 int
}

func digMain(args []string) int {
	rc := readResolvConf()
	server := ""
	short, search := false, false
	name, qtype := "", "A"
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch {
		case strings.HasPrefix(a, "@"):
			server = a[1:]
		case a == "+short":
			short = true
		case a == "+search":
			search = true
		case a == "+nosearch" || strings.HasPrefix(a, "+"):
		case a == "-x" && i+1 < len(args):
			i++
			name, qtype = reverseName(args[i]), "PTR"
		case a == "-t" && i+1 < len(args):
			i++
			qtype = strings.ToUpper(args[i])
		case dnsTypes[strings.ToUpper(a)] != 0 && name != "":
			qtype = strings.ToUpper(a)
		case strings.HasPrefix(a, "-"):
		default:
			name = a
		}
	}
	if name == "" {
		name, qtype = ".", "NS"
	}
	if server == "" {
		server = rc.servers[0]
	}
	names := []string{strings.TrimSuffix(name, ".")}
	if search && !strings.HasSuffix(name, ".") && strings.Count(name, ".") < rc.ndots {
		names = names[:0]
		for _, d := range rc.search {
			names = append(names, name+"."+d)
		}
		names = append(names, name)
	}
	var reply *dnsReply
	var asked string
	start := time.Now()
	for _, n := range names {
		r, err := queryDNS(server, n, dnsTypes[qtype])
		if err != nil {
			fmt.Printf(";; communications error to %s#53: timed out\n;; no servers could be reached\n", server)
			return 9
		}
		reply, asked = r, n
		if r.rcode != 3 { // NXDOMAIN: try the next search domain
			break
		}
	}
	if short {
		for _, a := range reply.answers {
			fmt.Println(a.value)
		}
		return 0
	}
	status := fmt.Sprintf("RCODE%d", reply.rcode)
	if reply.rcode < len(rcodes) {
		status = rcodes[reply.rcode]
	}
	fmt.Printf("\n; <<>> DiG 9.20.7 <<>> %s\n;; global options: +cmd\n;; Got answer:\n", strings.Join(args, " "))
	fmt.Printf(";; ->>HEADER<<- opcode: QUERY, status: %s, id: %d\n", status, reply.id)
	fmt.Printf(";; flags: %s; QUERY: 1, ANSWER: %d, AUTHORITY: %d, ADDITIONAL: %d\n\n", reply.flags, len(reply.answers), reply.authority, reply.additonal)
	fmt.Printf(";; QUESTION SECTION:\n;%s.\t\tIN\t%s\n\n", asked, qtype)
	if len(reply.answers) > 0 {
		fmt.Println(";; ANSWER SECTION:")
		for _, a := range reply.answers {
			fmt.Printf("%s.\t%d\tIN\t%s\t%s\n", a.name, a.ttl, typeName(a.typ), a.value)
		}
		fmt.Println()
	}
	fmt.Printf(";; Query time: %d msec\n;; SERVER: %s#53(%s) (UDP)\n;; WHEN: %s\n;; MSG SIZE  rcvd: %d\n\n",
		time.Since(start).Milliseconds(), server, server, time.Now().Format("Mon Jan 02 15:04:05 MST 2006"), reply.size)
	return 0
}

func reverseName(ip string) string {
	p := net.ParseIP(ip).To4()
	if p == nil {
		return ip
	}
	return fmt.Sprintf("%d.%d.%d.%d.in-addr.arpa", p[3], p[2], p[1], p[0])
}

// queryDNS sends one recursive query over UDP: three tries of 5 s each.
func queryDNS(server, name string, qtype uint16) (*dnsReply, error) {
	id := uint16(rand.Uint32())
	msg := []byte{byte(id >> 8), byte(id), 0x01, 0x00, 0, 1, 0, 0, 0, 0, 0, 0}
	for _, label := range strings.Split(strings.TrimSuffix(name, "."), ".") {
		if label == "" {
			continue
		}
		msg = append(msg, byte(len(label)))
		msg = append(msg, label...)
	}
	msg = append(msg, 0, byte(qtype>>8), byte(qtype), 0, 1)
	conn, err := net.Dial("udp", net.JoinHostPort(server, "53"))
	if err != nil {
		return nil, err
	}
	defer conn.Close()
	buf := make([]byte, 4096)
	for try := 0; try < 3; try++ {
		conn.SetDeadline(time.Now().Add(5 * time.Second))
		if _, err := conn.Write(msg); err != nil {
			return nil, err
		}
		for {
			n, err := conn.Read(buf)
			if err != nil {
				break
			}
			if n >= 12 && binary.BigEndian.Uint16(buf) == id {
				return parseReply(buf[:n])
			}
		}
	}
	return nil, errors.New("timed out")
}

func parseReply(b []byte) (*dnsReply, error) {
	if len(b) < 12 {
		return nil, errors.New("short reply")
	}
	h := binary.BigEndian.Uint16(b[2:])
	r := &dnsReply{id: binary.BigEndian.Uint16(b), rcode: int(h & 0xf), size: len(b)}
	var flags []string
	for _, f := range []struct {
		bit  uint16
		name string
	}{{0x8000, "qr"}, {0x0400, "aa"}, {0x0200, "tc"}, {0x0100, "rd"}, {0x0080, "ra"}} {
		if h&f.bit != 0 {
			flags = append(flags, f.name)
		}
	}
	r.flags = strings.Join(flags, " ")
	qd, an := int(binary.BigEndian.Uint16(b[4:])), int(binary.BigEndian.Uint16(b[6:]))
	r.authority, r.additonal = int(binary.BigEndian.Uint16(b[8:])), int(binary.BigEndian.Uint16(b[10:]))
	off := 12
	for i := 0; i < qd; i++ {
		_, n, err := readName(b, off)
		if err != nil {
			return nil, err
		}
		off = n + 4
	}
	for i := 0; i < an; i++ {
		name, n, err := readName(b, off)
		if err != nil || n+10 > len(b) {
			return nil, errors.New("bad answer")
		}
		typ := binary.BigEndian.Uint16(b[n:])
		ttl := binary.BigEndian.Uint32(b[n+4:])
		rdlen := int(binary.BigEndian.Uint16(b[n+8:]))
		data := n + 10
		if data+rdlen > len(b) {
			return nil, errors.New("bad answer")
		}
		r.answers = append(r.answers, rr{name: name, typ: typ, ttl: ttl, value: rdata(b, typ, data, rdlen)})
		off = data + rdlen
	}
	return r, nil
}

func rdata(b []byte, typ uint16, off, n int) string {
	d := b[off : off+n]
	name := func(at int) string { s, _, _ := readName(b, at); return s + "." }
	switch typ {
	case 1, 28:
		return net.IP(d).String()
	case 2, 5, 12:
		return name(off)
	case 33:
		if n < 7 {
			break
		}
		return fmt.Sprintf("%d %d %d %s", binary.BigEndian.Uint16(d), binary.BigEndian.Uint16(d[2:]), binary.BigEndian.Uint16(d[4:]), name(off+6))
	case 16:
		var parts []string
		for i := 0; i < len(d); {
			l := int(d[i])
			if i+1+l > len(d) {
				break
			}
			parts = append(parts, fmt.Sprintf("%q", d[i+1:i+1+l]))
			i += 1 + l
		}
		return strings.Join(parts, " ")
	}
	return fmt.Sprintf("\\# %d %x", n, d)
}

// readName reads a possibly compressed name at off; it returns the name and
// the offset after it in the message.
func readName(b []byte, off int) (string, int, error) {
	var labels []string
	end, jumps := -1, 0
	for {
		if off >= len(b) {
			return "", 0, errors.New("bad name")
		}
		l := int(b[off])
		switch {
		case l == 0:
			if end < 0 {
				end = off + 1
			}
			return strings.Join(labels, "."), end, nil
		case l&0xc0 == 0xc0:
			if off+1 >= len(b) || jumps > 32 {
				return "", 0, errors.New("bad name")
			}
			if end < 0 {
				end = off + 2
			}
			off = int(binary.BigEndian.Uint16(b[off:]) & 0x3fff)
			jumps++
		default:
			if off+1+l > len(b) {
				return "", 0, errors.New("bad name")
			}
			labels = append(labels, string(b[off+1:off+1+l]))
			off += 1 + l
		}
	}
}
