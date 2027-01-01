// Encodings of the rvlab assembler compared with GNU as. The expected words
// were produced by GNU assembler (2.42-1ubuntu1+6) 2.42 (Ubuntu gcc-riscv64-unknown-elf),
// -march=rv32ima_zicsr_zifencei -mno-relax, .text at 0x80000000, .data at
// 0x80001000, from the same source; regenerate them the same way when the
// source changes.

export const ENC_SOURCE = `    .option norvc
    .text
start:
    add a0, a1, a2
    sub t0, t1, t2
    sll s0, s1, a3
    slt a4, a5, a6
    sltu a7, s2, s3
    xor s4, s5, s6
    srl s7, s8, s9
    sra s10, s11, t3
    or t4, t5, t6
    and x1, x2, x3
    mul a0, a1, a2
    mulh a0, a1, a2
    mulhsu a0, a1, a2
    mulhu a0, a1, a2
    div a0, a1, a2
    divu a0, a1, a2
    rem a0, a1, a2
    remu a0, a1, a2
    addi a0, a1, -2048
    addi a0, a1, 2047
    slti a0, a1, -1
    sltiu a0, a1, 5
    xori a0, a1, 0x7ff
    ori a0, a1, -100
    andi a0, a1, 255
    slli a0, a1, 31
    srli a0, a1, 1
    srai a0, a1, 17
    lb a0, -1(sp)
    lh a0, 2(sp)
    lw a0, 2044(sp)
    lbu a0, 0(a1)
    lhu a0, -2048(a1)
    sb a0, -1(sp)
    sh a0, 2(sp)
    sw a0, 2047(sp)
back:
    beq a0, a1, back
    bne a0, a1, fwd
    blt a0, a1, back
    bge a0, a1, fwd
    bltu a0, a1, back
    bgeu a0, a1, fwd
fwd:
    lui a0, 0xfffff
    auipc a1, 0x12345
    jal ra, back
    jal zero, fwd
    jalr ra, 8(a0)
    jalr zero, 0(ra)
    csrrw a0, mstatus, a1
    csrrs a0, mtvec, zero
    csrrc a0, mepc, a1
    csrrwi a0, mscratch, 31
    csrrsi a0, satp, 1
    csrrci a0, 0x7c0, 2
    ecall
    ebreak
    mret
    sret
    wfi
    sfence.vma
    sfence.vma a0, a1
    fence
    fence rw, w
    fence.i
    lr.w a0, (a1)
    sc.w a0, a2, (a1)
    amoswap.w a0, a2, (a1)
    amoadd.w a0, a2, (a1)
    amoxor.w a0, a2, (a1)
    amoand.w a0, a2, (a1)
    amoor.w a0, a2, (a1)
    amomin.w a0, a2, (a1)
    amomax.w a0, a2, (a1)
    amominu.w a0, a2, (a1)
    amomaxu.w.aqrl a0, a2, (a1)
    lr.w.aq a0, (a1)
    sc.w.rl a0, a2, (a1)
    nop
    li a0, 5
    li a0, -2048
    li a0, 0x12345678
    li a0, 0x7ffff800
    li a0, 0x1000
    li a0, -1
    mv a1, a2
    not a1, a2
    neg a1, a2
    seqz a1, a2
    snez a1, a2
    sltz a1, a2
    sgtz a1, a2
    beqz a0, back
    bnez a0, back
    blez a0, back
    bgez a0, back
    bltz a0, back
    bgtz a0, back
    bgt a0, a1, back
    ble a0, a1, back
    bgtu a0, a1, back
    bleu a0, a1, back
    j back
    jr a0
    ret
    csrr a0, mcause
    csrw mtvec, a0
    csrs mie, a0
    csrc mstatus, a0
    csrwi mstatus, 8
    csrsi mstatus, 8
    csrci mstatus, 8
    rdcycle a0
    rdtime a0
    rdinstret a0
    rdcycleh a0
    la a0, data
    lw a1, data
    sw a1, data, t0
    lui a0, %hi(data)
    addi a0, a0, %lo(data)
1:  auipc a0, %pcrel_hi(data)
    addi a0, a0, %pcrel_lo(1b)
    .data
data: .word 1, 2
`;

export const GNU_WORDS = [
  0x00c58533, 0x407302b3, 0x00d49433, 0x0107a733, 0x013938b3, 0x016aca33, 0x019c5bb3, 0x41cddd33, 0x01ff6eb3,
  0x003170b3, 0x02c58533, 0x02c59533, 0x02c5a533, 0x02c5b533, 0x02c5c533, 0x02c5d533, 0x02c5e533, 0x02c5f533,
  0x80058513, 0x7ff58513, 0xfff5a513, 0x0055b513, 0x7ff5c513, 0xf9c5e513, 0x0ff5f513, 0x01f59513, 0x0015d513,
  0x4115d513, 0xfff10503, 0x00211503, 0x7fc12503, 0x0005c503, 0x8005d503, 0xfea10fa3, 0x00a11123, 0x7ea12fa3,
  0x00b50063, 0x00b51a63, 0xfeb54ce3, 0x00b55663, 0xfeb568e3, 0x00b57263, 0xfffff537, 0x12345597, 0xfe1ff0ef,
  0xff5ff06f, 0x008500e7, 0x00008067, 0x30059573, 0x30502573, 0x3415b573, 0x340fd573, 0x1800e573, 0x7c017573,
  0x00000073, 0x00100073, 0x30200073, 0x10200073, 0x10500073, 0x12000073, 0x12b50073, 0x0ff0000f, 0x0310000f,
  0x0000100f, 0x1005a52f, 0x18c5a52f, 0x08c5a52f, 0x00c5a52f, 0x20c5a52f, 0x60c5a52f, 0x40c5a52f, 0x80c5a52f,
  0xa0c5a52f, 0xc0c5a52f, 0xe6c5a52f, 0x1405a52f, 0x1ac5a52f, 0x00000013, 0x00500513, 0x80000513, 0x12345537,
  0x67850513, 0x80000537, 0x80050513, 0x00001537, 0xfff00513, 0x00060593, 0xfff64593, 0x40c005b3, 0x00163593,
  0x00c035b3, 0x000625b3, 0x00c025b3, 0xf0050ee3, 0xf0051ce3, 0xf0a05ae3, 0xf00558e3, 0xf00546e3, 0xf0a044e3,
  0xf0a5c2e3, 0xf0a5d0e3, 0xeea5eee3, 0xeea5fce3, 0xef5ff06f, 0x00050067, 0x00008067, 0x34202573, 0x30551073,
  0x30452073, 0x30053073, 0x30045073, 0x30046073, 0x30047073, 0xc0002573, 0xc0102573, 0xc0202573, 0xc8002573,
  0x00001517, 0xe2c50513, 0x00001597, 0xe245a583, 0x00001297, 0xe0b2ae23, 0x80001537, 0x00050513, 0x00001517, 0xe0c50513,
];
