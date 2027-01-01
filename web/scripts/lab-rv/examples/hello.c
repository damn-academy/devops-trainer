/* An ordinary C program for this very machine (riscv64 Linux with musl):
     clang -O2 hello.c -o hello && ./hello && file hello */
#include <stdio.h>

int main(void) {
  unsigned s = 0;
  for (unsigned i = 1; i <= 10; i++) s += i;
  printf("sum 1..10 = %u\n", s);
  return 0;
}
