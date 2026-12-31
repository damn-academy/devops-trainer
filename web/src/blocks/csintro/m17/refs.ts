// Sources of modules 17–19, opened and checked by the package that built
// them (foundations/intro/build/log-w4-a.md, section «Сверка фактов»).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  // ── module 17 ──
  pennEniac: s('Penn Engineering: ENIAC', 'https://www.engineering.upenn.edu/about/history-heritage/eniac/'),
  chmEniac: s('Computer History Museum. Revolution: ENIAC', 'https://www.computerhistory.org/revolution/birth-of-the-computer/4/78'),
  firstDraft: s('J. von Neumann. First Draft of a Report on the EDVAC. Moore School of Electrical Engineering, University of Pennsylvania, June 30, 1945 (M. D. Godfrey’s edition, with W. Aspray’s preface)', 'https://cs.carleton.edu/faculty/jondich/courses/cs207_f03/assignments/edvac.pdf'),
  sepComputingHistory: s('Stanford Encyclopedia of Philosophy: The Modern History of Computing', 'https://plato.stanford.edu/entries/computing-history/'),
  babyManchester: s('The University of Manchester, Computer 50: The Manchester Small Scale Experimental Machine — «The Baby»', 'https://curation.cs.manchester.ac.uk/computer50/www.computer50.org/mark1/new.baby.html'),
  babyFirstProg: s('The University of Manchester, Computer 50: The first program', 'https://www.curation.cs.manchester.ac.uk/computer50/www.computer50.org/mark1/firstprog.html'),
  tootill: s('G. Tootill. The Original Original Program. Resurrection 20, 1998', 'https://www.computerconservationsociety.org/resurrection/res20.htm'),
  nature1948: s('F. C. Williams, T. Kilburn. Electronic Digital Computers. Nature 162, 487 (1948)', 'https://doi.org/10.1038/162487a0'),
  ssemManual: s('C. P. Burton, D. Sharp. Programmer’s Reference Manual for the Manchester Baby (SSEM)', 'https://curation.cs.manchester.ac.uk/computer50/www.computer50.org/mark1/prog98/ssemref.html'),
  edsac: s('University of Cambridge Computer Laboratory: A brief informal history of the Computer Laboratory (EDSAC)', 'https://www.cl.cam.ac.uk/Relics/history.html'),
  pyDis: s('Python documentation: dis — Disassembler for Python bytecode', 'https://docs.python.org/3.14/library/dis.html'),
  norvig: s('P. Norvig. Teach Yourself Programming in Ten Years: approximate timing for various operations on a typical PC', 'https://norvig.com/21-days.html#answers'),
  intelOpt: s('Intel 64 and IA-32 Architectures Optimization Reference Manual, Volume 1 (248966-051US): cache parameters of the Ice Lake client microarchitecture, table 2-9', 'https://cdrdv2-public.intel.com/930021/248966-051-optimization-reference-manual-vol1.pdf'),
  // ── module 18 ──
  manProc: s('Linux man-pages: proc(5)', 'https://man7.org/linux/man-pages/man5/proc.5.html'),
  manPs: s('procps-ng: ps(1)', 'https://man7.org/linux/man-pages/man1/ps.1.html'),
  manKill: s('Linux man-pages: kill(1)', 'https://man7.org/linux/man-pages/man1/kill.1.html'),
  manSched: s('Linux man-pages: sched(7)', 'https://man7.org/linux/man-pages/man7/sched.7.html'),
  manSyscalls: s('Linux man-pages: syscalls(2)', 'https://man7.org/linux/man-pages/man2/syscalls.2.html'),
  manStrace: s('strace(1)', 'https://man7.org/linux/man-pages/man1/strace.1.html'),
  manUname: s('GNU coreutils: uname(1)', 'https://man7.org/linux/man-pages/man1/uname.1.html'),
  manXxd: s('xxd(1)', 'https://manpages.debian.org/bookworm/xxd/xxd.1.en.html'),
  manHier: s('Linux man-pages: hier(7)', 'https://man7.org/linux/man-pages/man7/hier.7.html'),
  linuxKernelDoc: s('The Linux Kernel documentation: Memory Management concepts overview', 'https://docs.kernel.org/admin-guide/mm/concepts.html'),
  // ── module 19 ──
  rfc791: s('RFC 791. Internet Protocol, 1981', 'https://www.rfc-editor.org/rfc/rfc791'),
  rfc792: s('RFC 792. Internet Control Message Protocol, 1981', 'https://www.rfc-editor.org/rfc/rfc792'),
  rfc1393: s('RFC 1393. Traceroute Using an IP Option, 1993', 'https://www.rfc-editor.org/rfc/rfc1393'),
  rfc9293: s('RFC 9293. Transmission Control Protocol (TCP), 2022', 'https://www.rfc-editor.org/rfc/rfc9293'),
  rfc1122: s('RFC 1122. Requirements for Internet Hosts — Communication Layers, 1989', 'https://www.rfc-editor.org/rfc/rfc1122'),
  rfc9110: s('RFC 9110. HTTP Semantics, 2022', 'https://www.rfc-editor.org/rfc/rfc9110'),
  rfc1034: s('RFC 1034. Domain Names — Concepts and Facilities, 1987', 'https://www.rfc-editor.org/rfc/rfc1034'),
  rfc5737: s('RFC 5737. IPv4 Address Blocks Reserved for Documentation, 2010', 'https://www.rfc-editor.org/rfc/rfc5737'),
  manTraceroute: s('traceroute(8)', 'https://man7.org/linux/man-pages/man8/traceroute.8.html'),
  manIpRoute: s('iproute2: ip-route(8)', 'https://man7.org/linux/man-pages/man8/ip-route.8.html'),
  manCurl: s('curl(1)', 'https://curl.se/docs/manpage.html'),
};
