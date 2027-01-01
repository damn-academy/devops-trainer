/* The program starts at address 0, where the course's processor and rvlab
   begin fetching. */
ENTRY(_start)
SECTIONS {
  . = 0x00000000;
  .text   : { *(.text*) }
  .rodata : { *(.rodata*) }
  .data   : { *(.data*) }
  .bss    : { *(.bss*) }
}
