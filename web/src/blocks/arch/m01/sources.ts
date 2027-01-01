// Sources of module 1. Every link was opened on 2027-01-01, and the figures
// the lessons take from it were read on the page (log-w1-m01.md).

import type { SourceLink, Sources } from '../../../core/types';
import { S } from '../sources';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M1 = {
  luu: s('Luu D. Computer latency: 1977–2017 (keypress-to-screen measurements)', 'https://danluu.com/input-lag/'),
  qmk: s('QMK Firmware documentation: Debounce API (default debounce time 5 ms)', 'https://docs.qmk.fm/feature_debounce_type'),
  hut: s('USB-IF. HID Usage Tables 1.6, Keyboard/Keypad page (usage 04: Keyboard a and A)', 'https://usb.org/document-library/hid-usage-tables-16'),
  hid: s('USB-IF. Device Class Definition for Human Interface Devices (HID) 1.11', 'https://www.usb.org/document-library/device-class-definition-hid-111'),
  kernelParams: s('The Linux kernel documentation: kernel parameters (usbhid.kbpoll, the interval keyboards are polled at)', 'https://www.kernel.org/doc/html/latest/admin-guide/kernel-parameters.html'),
  proc: s('The Linux kernel documentation: The /proc Filesystem, 1.2 Kernel data (/proc/interrupts)', 'https://docs.kernel.org/filesystems/proc.html'),
  v86: s('v86: an x86 emulator in WebAssembly (the machine of the lesson, Linux 5.6 with BusyBox)', 'https://github.com/copy/v86'),
  ti: s('Texas Instruments. Understanding and Interpreting Standard-Logic Data Sheets, SZZA036C, 2016 (TTL-compatible input: VIH = 2 V, VIL = 0.8 V)', 'https://www.ti.com/lit/an/szza036c/szza036c.pdf'),
  tanenbaum: s('Tanenbaum A., Austin T. Structured Computer Organization, 6th ed. Pearson, 2013 (figure 1-2, a six-level computer)', 'https://www.pearson.com/en-us/subject-catalog/p/structured-computer-organization/P200000003183'),
  godbolt: s('Compiler Explorer: clang 22.1.0 for RISC-V, --target=riscv32 -march=rv32i -mabi=ilp32 -O1', 'https://godbolt.org/'),
};

export const both = (...list: SourceLink[]): Sources => ({ ru: list, en: list });
export { S };
