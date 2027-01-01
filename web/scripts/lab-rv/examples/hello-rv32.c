/* A freestanding RV32I program for the course's own processor and the rvlab
   emulator: no C library and no startup files. It sums 1..10 in a loop and
   prints the result, "55", to the memory-mapped UART at 0x10000000.

   Build (see build-rv32.sh):
     clang --target=riscv32 -march=rv32i -mabi=ilp32 -ffreestanding -nostdlib \
           -O2 -fuse-ld=lld -Wl,-T,link-rv32.ld hello-rv32.c -o hello-rv32.elf */
#define UART ((volatile unsigned char *)0x10000000u)

static void put(char c) { *UART = (unsigned char)c; }

static unsigned sum(unsigned n) {
  unsigned s = 0;
  for (unsigned i = 1; i <= n; i++) s += i;
  return s;
}

void _start(void) {
  unsigned s = sum(10);
  put('0' + s / 10);
  put('0' + s % 10);
  put('\n');
  for (;;) {}
}
