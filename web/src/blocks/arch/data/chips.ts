// Facts about chips that the lessons of the course quote (plan §3 rule 8,
// «Часть 8. Сегодня», criterion ФАК-3). Every number lives here once, with
// the primary source it was read from, the quote that holds it and the date
// it was checked; lessons take the number from this file, and a test checks
// that every entry has a source. Facts are not protected by copyright; the
// table and its wording are ours (plan §10).
//
// Only what was read on a primary source (the vendor's own page or press
// release, a standards body, a peer-reviewed paper) goes in. A figure known
// only from a secondary site (for example «2-ahead» for Zen 5, a Chips and
// Cheese term) stays out. Re-check the file every six months.

export interface ChipSource {
  title: string;
  url: string;
  /** Publication date of the source, when it states one (YYYY-MM-DD). */
  published?: string;
  /** The words on the source that hold the numbers, verbatim. */
  quote: string;
}

export interface ChipFact {
  id: string;
  name: string;
  vendor: string;
  /** Year the chip or system was announced. */
  year: number;
  /** Numbers by name, each in the unit the name says (transistorsBillion, tops, hbmGB…). */
  facts: Record<string, number | string>;
  source: ChipSource;
  /** When the figures were checked against the source (YYYY-MM-DD). */
  checked: string;
}

export const CHIPS: ChipFact[] = [
  {
    id: 'intel-4004',
    name: 'Intel 4004',
    vendor: 'Intel',
    year: 1971,
    facts: { transistors: 2300, package: '16-pin', process: 'silicon-gate MOS' },
    source: {
      title: 'Computer History Museum, The Silicon Engine: 1971 — Microprocessor Integrates CPU Function onto a Single Chip',
      url: 'https://www.computerhistory.org/siliconengine/microprocessor-integrates-cpu-function-onto-a-single-chip/',
      quote: 'In 1971, Federico Faggin, assisted by Masatoshi Shima, applied his experience in silicon-gate MOS technology (1968 Milestone) to squeeze the 2300 transistors of the 4004 into a low-cost 16-pin package.',
    },
    checked: '2027-01-01',
  },
  {
    id: 'tpu-v1',
    name: 'Google TPU v1',
    vendor: 'Google',
    year: 2017,
    facts: { macs: 65536, matrix: '256×256', macBits: 8, peakTops: 92, clockMHz: 700, onChipMiB: 28, memoryGBs: 34, typicalW: 40, inServiceSince: 2015, dieBuffersPct: 37, dieComputePct: 30 },
    source: {
      title: 'Jouppi N. et al. In-Datacenter Performance Analysis of a Tensor Processing Unit. ISCA 2017 (arXiv:1704.04760)',
      url: 'https://arxiv.org/abs/1704.04760',
      published: '2017-04-16',
      quote: 'deployed in datacenters since 2015… a 65,536 8-bit MAC matrix multiply unit that offers a peak throughput of 92 TeraOps/second (TOPS) and a large (28 MiB) software-managed on-chip memory. … It contains 256x256 MACs … The TPU has a 700 MHz clock, 65,536 8-bit MACs, 28 MiB, 34 GB/s, and typically uses 40 Watts. … data buffers are 37% of the die… compute is 30%',
    },
    checked: '2027-01-01',
  },
  {
    id: 'apple-m4',
    name: 'Apple M4',
    vendor: 'Apple',
    year: 2024,
    facts: { transistorsBillion: 28, process: 'second-generation 3 nm', cpuCores: 10, performanceCores: 4, efficiencyCores: 6, neuralEngineTops: 38 },
    source: {
      title: 'Apple Newsroom: Apple introduces M4 chip',
      url: 'https://www.apple.com/newsroom/2024/05/apple-introduces-m4-chip/',
      published: '2024-05-07',
      quote: 'M4 consists of 28 billion transistors built using a second-generation 3-nanometer technology … up-to-10-core CPU consisting of up to four performance cores and now six efficiency cores … capable of 38 trillion operations per second',
    },
    checked: '2027-01-01',
  },
  {
    id: 'apple-m5',
    name: 'Apple M5',
    vendor: 'Apple',
    year: 2025,
    facts: { process: 'third-generation 3 nm', cpuCores: 10, performanceCores: 4, efficiencyCores: 6, gpuCores: 10, neuralEngineCores: 16, memoryGBs: 153 },
    source: {
      title: 'Apple Newsroom: Apple unleashes M5, the next big leap in AI performance for Apple silicon',
      url: 'https://www.apple.com/newsroom/2025/10/apple-unleashes-m5-the-next-big-leap-in-ai-performance-for-apple-silicon/',
      published: '2025-10-15',
      quote: 'Built using third-generation 3-nanometer technology, M5 introduces a next-generation 10-core GPU architecture with a Neural Accelerator in each core … up to a 10-core CPU made up of six efficiency cores and up to four performance cores … unified memory bandwidth to 153GB/s … 16-core Neural Engine',
    },
    checked: '2027-01-01',
  },
  {
    id: 'amd-zen5',
    name: 'AMD Zen 5 core',
    vendor: 'AMD',
    year: 2024,
    facts: { decodePipes: 2, instructionsPerDecodePipe: 4, dispatchWidth: 8, integerAlus: 6, takenBranchesPerCycle: 2 },
    source: {
      title: 'Cohen B., Subramony M. AMD next generation “Zen 5” core. Hot Chips 2024 (slides)',
      url: 'https://www.hc2024.hotchips.org/assets/program/conference/day2/24_HC2024.AMD.Cohen.Subramony.final.pdf',
      published: '2024-08',
      quote: 'Dual I-Fetch/decode pipes, 4 inst/pipe … 8-wide dispatch, 6 ALU … 2 taken predictions/cycle',
    },
    checked: '2027-01-01',
  },
  {
    id: 'amd-ryzen7-9800x3d',
    name: 'AMD Ryzen 7 9800X3D',
    vendor: 'AMD',
    year: 2024,
    facts: { l3MB: 96, stackedCacheMB: 64, cacheDie: 'below the core complex die', vcacheGeneration: 2 },
    source: {
      title: 'AMD press release: The gaming legend continues — AMD introduces next-generation AMD Ryzen 7 9800X3D processor',
      url: 'https://ir.amd.com/news-events/press-releases/detail/1225/the-gaming-legend-continues-amd-introduces-next-generation-amd-ryzen-7-9800x3d-processor',
      published: '2024-10-31',
      quote: '2nd Gen AMD 3D V-Cache technology. The 64MB cache memory has been relocated below the processor, which puts the core complex die (CCD) closer to the cooling solution',
    },
    checked: '2027-01-01',
  },
  {
    id: 'nvidia-blackwell',
    name: 'NVIDIA Blackwell GPU',
    vendor: 'NVIDIA',
    year: 2024,
    facts: { transistorsBillion: 208, dies: 2, chipToChipTBs: 10, process: 'TSMC 4NP', nvlinkTBs: 1.8, newFormat: 'FP4' },
    source: {
      title: 'NVIDIA Newsroom: NVIDIA Blackwell Platform Arrives to Power a New Era of Computing',
      url: 'https://nvidianews.nvidia.com/news/nvidia-blackwell-platform-arrives-to-power-a-new-era-of-computing',
      published: '2024-03-18',
      quote: 'Packed with 208 billion transistors, Blackwell-architecture GPUs are manufactured using a custom-built 4NP TSMC process with two-reticle limit GPU dies connected by 10 TB/second chip-to-chip link into a single, unified GPU. … new 4-bit floating point AI inference capabilities … 1.8TB/s bidirectional throughput per GPU',
    },
    checked: '2027-01-01',
  },
  {
    id: 'amd-mi355x',
    name: 'AMD Instinct MI355X',
    vendor: 'AMD',
    year: 2025,
    facts: { hbm3eGB: 288, memoryTBs: 8, peakMxfp4Pflops: 10.1, peakFp8Pflops: 5, peakBf16Pflops: 2.5, peakFp64Tflops: 78.6, boardPowerW: 1400 },
    source: {
      title: 'AMD Instinct MI355X GPU (product page)',
      url: 'https://www.amd.com/en/products/accelerators/instinct/mi350/mi355x.html',
      quote: '288GB HBM3E memory, 8TB/s bandwidth, and expanded MXFP6 and MXFP4 datatype support … Peak MXFP4 10.1 PFLOPs … OCP-FP8 5 PFLOPs … FP16/BF16 2.5 PFLOPs … FP64 78.6 TFLOPs … TBP 1400W',
    },
    checked: '2027-01-01',
  },
  {
    id: 'tpu-v6e',
    name: 'Google TPU Trillium (v6e)',
    vendor: 'Google',
    year: 2024,
    facts: { peakBf16Tflops: 918, peakInt8Tops: 1836, hbmGB: 32, hbmGBs: 1638 },
    source: {
      title: 'Google Cloud documentation: TPU v6e',
      url: 'https://docs.cloud.google.com/tpu/docs/v6e',
      quote: 'Peak compute per chip (bf16) 918 TFLOPs … (Int8) 1836 TOPs … HBM capacity per chip 32 GB, HBM bandwidth per chip 1638 GBps',
    },
    checked: '2027-01-01',
  },
  {
    id: 'tpu-7x',
    name: 'Google TPU Ironwood (TPU7x)',
    vendor: 'Google',
    year: 2025,
    facts: { peakBf16Tflops: 2307, peakFp8Tflops: 4614, hbmGiB: 192, hbmGBs: 7380, podChips: 9216 },
    source: {
      title: 'Google Cloud documentation: TPU7x (Ironwood)',
      url: 'https://docs.cloud.google.com/tpu/docs/tpu7x',
      quote: 'Peak compute per chip (BF16) (TFLOPs) 459 918 2307; (FP8) 459 918 4614; HBM capacity per chip (GiB) 95 32 192; HBM bandwidth per chip (GBps) 2765 1638 7380 [columns v5p, v6e, TPU7x]',
    },
    checked: '2027-01-01',
  },
  {
    id: 'cerebras-wse3',
    name: 'Cerebras WSE-3',
    vendor: 'Cerebras',
    year: 2024,
    facts: { transistorsTrillion: 4, cores: 900000, peakAiPflops: 125, sramGB: 44, process: 'TSMC 5 nm' },
    source: {
      title: 'Cerebras press release: Cerebras Systems Unveils World’s Fastest AI Chip with Whopping 4 Trillion Transistors',
      url: 'https://www.cerebras.ai/press-release/cerebras-announces-third-generation-wafer-scale-engine',
      published: '2024-03-13',
      quote: '4 trillion transistors, 900,000 AI cores, 125 petaflops of peak AI performance, 44GB on-chip SRAM, 5nm TSMC process',
    },
    checked: '2027-01-01',
  },
  {
    id: 'sk-hynix-hbm4',
    name: 'SK hynix HBM4',
    vendor: 'SK hynix',
    year: 2025,
    facts: { ioCount: 2048, pinGbps: '>10', jedecPinGbps: 8 },
    source: {
      title: 'SK hynix Newsroom: SK hynix completes world-first HBM4 development and readies mass production',
      url: 'https://news.skhynix.com/sk-hynix-completes-worlds-first-hbm4-development-and-readies-mass-production/',
      published: '2025-09-12',
      quote: 'bandwidth doubled through adoption of 2,048 I/O terminals, double from the previous generation … exceeded the JEDEC standard operating speed(8Gbps) by implementing over 10Gbps',
    },
    checked: '2027-01-01',
  },
  {
    id: 'ucie-3',
    name: 'UCIe 3.0 specification',
    vendor: 'UCIe Consortium',
    year: 2025,
    facts: { dataRatesGTs: '48, 64', previousMaxGTs: 32 },
    source: {
      title: 'UCIe Consortium press release: UCIe Consortium introduces 3.0 specification',
      url: 'https://www.uciexpress.org/_files/ugd/8dc731_ae67289d0ec646cdba5c1aee245538b3.pdf',
      published: '2025-08-05',
      quote: 'today announced the release of the UCIe 3.0 specification… most notably support for 48 GT/s and 64 GT/s data rates',
    },
    checked: '2027-01-01',
  },
  {
    id: 'asml-exe5200b',
    name: 'ASML TWINSCAN EXE:5200B',
    vendor: 'ASML',
    year: 2025,
    facts: { wavelengthNm: 13.5, na: 0.55, resolutionNm: 8, wafersPerHour: '≥175 at 50 mJ/cm²' },
    source: {
      title: 'ASML: TWINSCAN EXE:5200B (product page)',
      url: 'https://www.asml.com/en/products/euv-lithography-systems/twinscan-exe-5200b',
      quote: 'the second 0.55 NA, or "High NA", EUV lithography system… With 40% more imaging contrast than NXE systems and 8 nm resolution [specifications: wavelength 13.5 nm, resolution 8 nm, 0.55 NA, ≥175 wafers per hour at 50 mJ/cm²]',
    },
    checked: '2027-01-01',
  },
  {
    id: 'asml-nxe3800e',
    name: 'ASML TWINSCAN NXE:3800E',
    vendor: 'ASML',
    year: 2024,
    facts: { wavelengthNm: 13.5, na: 0.33, resolutionNm: 13, wafersPerHour: '≥220 at 30 mJ/cm²' },
    source: {
      title: 'ASML: TWINSCAN NXE:3800E (product page)',
      url: 'https://www.asml.com/en/products/euv-lithography-systems/twinscan-nxe-3800e',
      quote: '[specifications: wavelength 13.5 nm, resolution 13 nm, 0.33 NA, ≥220 wafers per hour at 30 mJ/cm²] … 2 nm Logic nodes',
    },
    checked: '2027-01-01',
  },
  {
    id: 'harris-65nm-soc',
    name: 'A 1-billion-transistor system-on-chip in a 65 nm process (textbook example)',
    vendor: 'Harvey Mudd College (D. Harris, CMOS VLSI Design, 4th ed.)',
    year: 2010,
    facts: { processNm: 65, vddV: 1.0, lambdaUm: 0.025, gateCapFFPerUm: 1, diffCapFFPerUm: 0.8, logicTransistors: 50e6, logicWidthLambda: 12, logicActivity: 0.1, memoryTransistors: 950e6, memoryWidthLambda: 4, memoryActivity: 0.02, clockGHz: 1, logicCapNF: 27, memoryCapNF: 171, dynamicW: 6.1 },
    source: {
      title: 'Harris D. CMOS VLSI Design, 4th ed., Lecture 7: Power, slides 10–11 «Dynamic Power Example» (Harvey Mudd College)',
      url: 'https://pages.hmc.edu/harris/cmosvlsi/4e/lect/lect7.pdf',
      quote: '1 billion transistor chip – 50M logic transistors • Average width: 12 λ • Activity factor = 0.1 – 950M memory transistors • Average width: 4 λ • Activity factor = 0.02 – 1.0 V 65 nm process – C = 1 fF/μm (gate) + 0.8 fF/μm (diffusion) Estimate dynamic power consumption @ 1 GHz. Neglect wire capacitance and short-circuit current. … Clogic = (50 × 10⁶)(12λ)(0.025 μm/λ)(1.8 fF/μm) = 27 nF Cmem = (950 × 10⁶)(4λ)(0.025 μm/λ)(1.8 fF/μm) = 171 nF Pdynamic = [0.1Clogic + 0.02Cmem](1.0)²(1.0 GHz) = 6.1 W',
    },
    checked: '2027-01-01',
  },
  {
    id: 'intel-4004-wafer',
    name: 'Intel 4004 (manufacturing)',
    vendor: 'Intel',
    year: 1971,
    facts: { waferInch: 2, dieMm2: 12, minLineUm: 10, channel: 'p-channel silicon gate MOS' },
    source: {
      title: 'Computer History Museum, Revolution: Intel’s Microprocessor',
      url: 'https://www.computerhistory.org/revolution/story/285',
      quote: 'The 4004 chip was manufactured on 2-inch diameter, p-channel silicon gate MOS technology wafers with a die size of 12 sq mm and minimum line width of 10 microns.',
    },
    checked: '2027-01-01',
  },
  {
    id: 'ti-sn74hc00',
    name: 'Texas Instruments SN74HC00',
    vendor: 'Texas Instruments',
    year: 1982,
    facts: { gates: 4, inputsPerGate: 2, tpdTypNsAt4V5: 9, tpdMaxNsAt4V5: 18, fanoutLsttl: 10 },
    source: {
      title: 'Texas Instruments: SNx4HC00 Quadruple 2-Input NAND Gates, data sheet SCLS181H (December 1982, revised August 2021)',
      url: 'https://www.ti.com/lit/ds/symlink/sn74hc00.pdf',
      quote: 'This device contains four independent 2-input NAND Gates. … Supports fanout up to 10 LSTTL loads … tpd Propagation delay A or B Y 4.5 V 9 18 ns',
    },
    checked: '2027-01-01',
  },
  {
    id: 'ti-sn74hc125',
    name: 'Texas Instruments SN74HC125',
    vendor: 'Texas Instruments',
    year: 1984,
    facts: { buffers: 4, fanoutLsttl: 10 },
    source: {
      title: 'Texas Instruments: SNx4HC125 Quadruple Buffers with 3-State Outputs, data sheet SCLS104F (August 1984, revised April 2021)',
      url: 'https://www.ti.com/lit/ds/symlink/sn74hc125.pdf',
      quote: 'This device contains four independent buffers with 3-state outputs. … Supports fanout up to 10 LSTTL loads … 3-State outputs can be placed into a high-impedance state. In this state, the output will neither source nor sink current',
    },
    checked: '2027-01-01',
  },
  {
    id: 'mpc79',
    name: 'MPC79 multiproject chip set',
    vendor: 'Xerox PARC',
    year: 1979,
    facts: { projects: 82, designers: 124, dieTypes: 12, maskSets: 2, turnaroundDays: 29, universities: 'about a dozen' },
    source: {
      title: 'Conway L. The MPC Adventures: Experiences with the Generation of VLSI Design and Implementation Methodologies. Xerox PARC, Technical Report VLSI-81-2 (transcript of a lecture of 19 January 1981)',
      url: 'https://ftp.mirrorservice.org/sites/www.bitsavers.org/pdf/xerox/parc/techReports/VLSI-81-2_The_MPC_Adventures.pdf',
      published: '1981-01-19',
      quote: 'About a dozen universities joined to participate in MPC79. … For MPC79, the implementation system produced MEBES mask specifications containing 82 projects from 124 participating designers, merged into 12 die-types that were distributed over two mask sets. … Just 29 days after the design deadline time at the end of the courses, packaged custom wire-bonded chips were shipped back to all the MPC79 designers.',
    },
    checked: '2027-01-01',
  },
  {
    id: 'lattice-ice40-lp-hx',
    name: 'Lattice iCE40 LP/HX',
    vendor: 'Lattice Semiconductor',
    year: 2011,
    facts: { lutInputs: 4, lutWords: 16, logicCellsPerPlb: 8, lutsMin: 384, lutsMax: 7680 },
    source: {
      title: 'Lattice Semiconductor: iCE40 LP/HX Family Data Sheet, FPGA-DS-02029-4.3 (February 2025; revision 1.0 of July 2011)',
      url: 'https://www.latticesemi.com/view_document?document_id=49312',
      quote: 'Five devices with 384 to 7,680 LUT4s … 8 Logic Cells = Programmable Logic Block … A four-input Look-Up Table (LUT) builds any combinational logic function, of any complexity, requiring up to four inputs. Similarly, the LUT4 element behaves as a 16 x 1 Read-Only Memory (ROM). Combine and cascade multiple LUT4s to create wider logic functions.',
    },
    checked: '2027-01-01',
  },
  {
    id: 'ti-sn74ls181',
    name: 'Texas Instruments SN74LS181',
    vendor: 'Texas Instruments',
    year: 1972,
    facts: { bits: 4, equivalentGates: 75, arithmeticOps: 16, add4TypNs: 24, add8RippleTypNs: 40, add16LookaheadTypNs: 44 },
    source: {
      title: 'Texas Instruments: SN54LS181, SN54S181, SN74LS181, SN74S181 Arithmetic Logic Units/Function Generators, data sheet SDLS136 (December 1972, revised March 1988)',
      url: 'https://www.ti.com/lit/ds/symlink/sn54ls181.pdf',
      quote: 'Full Look-Ahead for High-Speed Operations on Long Words … The \'LS181 and \'S181 are arithmetic logic units (ALU)/function generators that have a complexity of 75 equivalent gates on a monolithic chip. These circuits perform 16 binary arithmetic operations on two 4-bit words … TYPICAL ADDITION TIMES USING \'LS181 AND \'S182: 1 to 4 bits 24 ns … NONE … 5 to 8 bits 40 ns … RIPPLE … 9 to 16 bits 44 ns … FULL LOOK-AHEAD',
    },
    checked: '2027-01-01',
  },
  {
    id: 'ti-sn74hc74',
    name: 'Texas Instruments SN74HC74',
    vendor: 'Texas Instruments',
    year: 1982,
    facts: { flipFlops: 2, setupNsAt4V5: 20, holdNsAt4V5: 0, tpdClkQTypNsAt4V5: 20, tpdClkQMaxNsAt4V5: 35, fclockMHzAt4V5: 31 },
    source: {
      title: 'Texas Instruments: SNx4HC74 Dual D-Type Positive-Edge-Triggered Flip-Flops With Clear and Preset, data sheet SCLS094F (December 1982, revised June 2021)',
      url: 'https://www.ti.com/lit/ds/symlink/sn74hc74.pdf',
      quote: 'fclock Clock frequency 4.5 V 31 … tsu Setup time before CLK↑ Data 4.5 V 20 … th Hold time, data after CLK↑ 4.5 V 0 … tpd Propagation delay CLK Q or Q 4.5 V 20 35 … Setup time: ensure that the data has changed at least one setup time prior to the triggering event',
    },
    checked: '2027-01-01',
  },
  {
    id: 'manchester-baby',
    name: 'Manchester Small-Scale Experimental Machine (the Baby)',
    vendor: 'University of Manchester',
    year: 1948,
    facts: { firstProgram: '1948-06-21', firstProgramTask: 'highest factor of 2^18', runMinutes: 52, instructionsApprox: 2100000 },
    source: {
      title: 'The University of Manchester, School of Computer Science: Digital 60, The Baby',
      url: 'https://curation.cs.manchester.ac.uk/digital60/www.digital60.org/birth/thebaby/index.html',
      quote: 'The first program to run successfully, on June 21st 1948, was to determine the highest factor of a number. … within days they had built up to trying the program on 218 [2^18], and the correct answer was found in 52 minutes, involving about 2.1 million instructions',
    },
    checked: '2027-01-01',
  },
  {
    id: 'riscv-rv32i',
    name: 'RISC-V RV32I base integer instruction set',
    vendor: 'UC Berkeley / RISC-V International',
    year: 2010,
    facts: { instructions: 40, registers: 32, registerBits: 32, started: 'May 2010' },
    source: {
      title: 'The RISC-V Instruction Set Manual, Volume I: Unprivileged ISA, version 20260120, chapter «RV32I Base Integer Instruction Set»; the start date from Asanović K., Patterson D., UCB/EECS-2014-146',
      url: 'https://docs.riscv.org/reference/isa/v20260120/unpriv/rv32.html',
      quote: 'RV32I contains 40 unique instructions … For RV32I, the 32 x registers are each 32 bits wide … Register x0 is hardwired with all bits equal to 0. (UCB/EECS-2014-146: In 2010, partly inspired by ARM\'s IP restrictions … we and our grad students Andrew Waterman and Yunsup Lee developed RISC-V)',
    },
    checked: '2027-01-01',
  },
  {
    id: 'ibm-system-360',
    name: 'IBM System/360',
    vendor: 'IBM',
    year: 1964,
    facts: { models: 6, performanceRangeFactor: 50, model30DataFlowBits: 8, model70DataFlowBits: 64, model30ControlCycleUs: 1.0, readOnlyStoreModels: '30, 40, 50, 60, 62', model70Control: 'conventional circuits' },
    source: {
      title: 'Amdahl G. M., Blaauw G. A., Brooks F. P. Architecture of the IBM System/360. IBM Journal of Research and Development, vol. 8, no. 2, April 1964, pp. 87–101 (Figure 1, p. 90)',
      url: 'https://www.ece.ucdavis.edu/~vojin/CLASSES/EEC272/S2005/Papers/IBM360-Amdahl_april64.pdf',
      published: '1964-04-01',
      quote: 'Strict upward and downward machine-language compatibility over a line of six models having a performance range factor of 50. … read-only storage for microprogram control … Figure 1 Machine structure and implementation. CONTROL MODEL TYPE CYCLE µs 30 READ ONLY STORE 1.0 40 READ ONLY STORE 0.625 50 READ ONLY STORE 0.5 60 READ ONLY STORE 0.25 62 READ ONLY STORE 0.25 70 CONVENTIONAL CIRCUITS … DATA FLOW MODEL WIDTH BITS EXCLUDING PARITY 30 8 40 8 50 32 60 64 62 64 70 64',
    },
    checked: '2027-01-01',
  },
  {
    id: 'wilkes-1951-microprogram',
    name: 'Wilkes microprogrammed control (design, 1951)',
    vendor: 'University of Cambridge Mathematical Laboratory',
    year: 1951,
    facts: { microOrders: 40 },
    source: {
      title: 'Wilkes M. V. The Best Way to Design an Automatic Calculating Machine. Manchester University Computer Inaugural Conference, July 1951; reprinted in The Early British Computer Conferences (Charles Babbage Institute Reprint Series, vol. 14), pp. 182–184',
      url: 'https://www.cs.princeton.edu/courses/archive/fall09/cos375/BestWay.pdf',
      quote: 'Each true machine operation is thus made up of a sequence or \'micro-programme\' of micro-operations. … each row of rectifiers in matrix A corresponds to one of the micro-orders in the sequence required to perform a machine operation. … Only 40 micro-orders are required to perform all these operations.',
    },
    checked: '2027-01-01',
  },
];
