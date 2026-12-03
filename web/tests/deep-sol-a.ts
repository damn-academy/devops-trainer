// Reference solutions of the labs of lessons 0–3 (intro, ns, pid1, rootfs and the
// trainer's rootfs-main and rootfs-escape): the lines a learner types into
// the terminal of the first machine, interactive shells included. Consumed by
// deep-reallab-v86.test.ts, which judges every goal after its lines; earlier
// goals stay done, as in the widgets.

type Sol = { goal: string; lines: string[]; waitMs?: number }[];

const LAYERS: Sol = [
  { goal: 'layers', lines: ['ls /lab/img/base /lab/img/app', 'cat /lab/img/base/etc/motd /lab/img/app/etc/motd'] },
  { goal: 'mount', lines: ['mkdir -p /c/upper /c/work /c/merged && mount -t overlay overlay -o lowerdir=/lab/img/app:/lab/img/base,upperdir=/c/upper,workdir=/c/work /c/merged'] },
  { goal: 'cow', lines: ['echo extra >> /c/merged/etc/motd && rm /c/merged/etc/issue', 'ls -l /c/upper/etc', 'ls /lab/img/base/etc'] },
  {
    goal: 'pivot',
    lines: [
      'unshare --mount --pid --fork sh',
      'mount --bind /c/merged /c/merged && mkdir -p /c/merged/.oldroot && cd /c/merged && pivot_root . .oldroot && cd / && umount -l /.oldroot && mount -t proc proc /proc',
      'cat /etc/os-release',
    ],
  },
];

const ESCAPE = ['chroot /c/merged /bin/sh', 'mount -t proc proc /proc', 'ls /proc/1/root/'];

export const SOL_A: Record<string, Sol> = {
  intro: [
    { goal: 'spawn', lines: ['unshare --pid --fork --mount-proc sleep 1000 &', 'sleep 1', 'pgrep -a sleep'] },
    { goal: 'nspid', lines: ['P=$(pgrep -n -x sleep); grep NSpid /proc/$P/status'] },
    { goal: 'tree', lines: ['pstree -p -s $P'] },
  ],
  ns: [
    { goal: 'uts', lines: ['unshare --uts sh', 'hostname box', 'hostname', 'exit', 'hostname'] },
    { goal: 'lsns', lines: ['lsns'] },
    { goal: 'persist', lines: ['mkdir -p /run/ns && touch /run/ns/uts && unshare --uts=/run/ns/uts hostname keeper', 'nsenter --uts=/run/ns/uts hostname'] },
    { goal: 'nsenter', lines: ['unshare --net sleep 1000 &', 'sleep 1; nsenter --target $(pgrep -x sleep) --net ip link'] },
    { goal: 'pid', lines: ['unshare --pid --fork --mount-proc sh', 'ps'] },
  ],
  pid1: [
    { goal: 'ignore', lines: ['unshare --pid --fork --mount-proc sleep 1000 &', 'sleep 1; pgrep -x sleep', 'kill -TERM $(pgrep -x sleep); sleep 1'] },
    { goal: 'kill', lines: ['kill -KILL $(pgrep -x sleep); wait $!; echo $?'] },
    { goal: 'ordinary', lines: ['sleep 1000 &', 'kill -TERM $!; wait $!; echo $?'] },
    {
      goal: 'trap',
      lines: [`unshare --pid --fork --mount-proc sh -c 'trap "echo got TERM; exit 0" TERM; while true; do sleep 1; done' &`, "sleep 1; kill -TERM $(pgrep -n -f 'while true'); sleep 3"],
      waitMs: 3000,
    },
    { goal: 'zombie', lines: [`unshare --pid --fork --mount-proc sh -c 'sleep 1 & exec sleep 1000' &`, 'sleep 2; ps -eo pid,stat,comm | grep Z'], waitMs: 2000 },
  ],
  rootfs: [...LAYERS, { goal: 'escape', lines: ['exit', ...ESCAPE] }],
  'rootfs-main': LAYERS,
  'rootfs-escape': [{ goal: 'escape', lines: ESCAPE }],
};
