// Reference solutions of the real-machine labs of module 6 (m06-csi, the
// node side of a CSI volume in lesson deep.csi-inside, and m06-csi-grow, the
// homework lab): the lines a learner types into the terminal of the machine.
// Consumed by deep-reallab-v86.test.ts, which judges every goal after its lines.

import { IMG, PUB, STAGE } from '../src/blocks/deep/m06/csi-node';

type Sol = { goal: string; lines: string[]; waitMs?: number }[];

const LOOP = `$(losetup -j ${IMG} | cut -d: -f1)`;

const CSI: Sol = [
  { goal: 'create', lines: [`truncate -s 64M ${IMG}`, `ls -l ${IMG}`] },
  { goal: 'attach', lines: [`losetup -f --show ${IMG}`] },
  { goal: 'stage', lines: [`mkfs.ext4 -q ${LOOP}`, `mount ${LOOP} ${STAGE}`, `findmnt ${STAGE}`] },
  { goal: 'publish', lines: [`mount --bind ${STAGE} ${PUB}`, `findmnt ${PUB}`] },
  { goal: 'container', lines: [`lab-ctr run web ${PUB}`, `lab-ctr exec web 'echo order-1 > /data/orders.txt'`, `lab-ctr exec web 'grep " /data " /proc/self/mountinfo'`, `cat ${STAGE}/orders.txt`] },
  { goal: 'teardown', lines: ['lab-ctr stop web', `umount ${PUB}`, `umount ${STAGE}`, `losetup -d ${LOOP}`, `losetup -a; ls -l ${IMG}`] },
];

const GROW: Sol = [
  { goal: 'controller', lines: [`truncate -s 128M ${IMG}`, `losetup -c ${LOOP}`, `blockdev --getsize64 ${LOOP}`] },
  { goal: 'node', lines: [`resize2fs ${LOOP}`, `lab-ctr exec web 'df -h /data; cat /data/orders.txt'`] },
];

export const SOL_M06: Record<string, Sol> = {
  'm06-csi': CSI,
  'm06-csi-grow': GROW,
};
