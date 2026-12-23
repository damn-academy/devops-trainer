// Manual pages of the simulated machine that belong to no command: file
// formats (volume 5) and overviews (volume 7) the Linux lessons point at.
// `man 5 crontab`, `man 7 hier`, `man 5 passwd` and `man 5 group` open them;
// `man crontab` still opens crontab(1), because findMan takes the lowest
// volume when none is given. Text condensed from the Linux man-pages project
// and from cron's crontab(5).

import type { DocPage } from '../../core/types';

const man7 = (name: string, sec: number) => `https://man7.org/linux/man-pages/man${sec}/${name}.${sec}.html`;
const MAN_PAGES = { license: 'condensed from the Linux man-pages documentation', version: 'man-pages 6.9' };

export const MANUAL_DOCS: DocPage[] = [
  {
    id: 'man/crontab.5',
    source: 'man',
    title: 'crontab(5)',
    url: 'https://manpages.debian.org/trixie/cron/crontab.5.en.html',
    license: 'condensed from the cron manual pages (ISC)',
    version: 'cron 3.0pl1',
    sections: [
      { id: 'NAME', body: 'crontab - tables for driving cron' },
      {
        id: 'DESCRIPTION',
        body: 'A crontab file contains instructions to the cron(8) daemon of the general form: "run this command at this time on this date". Each user has their own crontab, and commands in any given crontab are executed as the user who owns the crontab.\nBlank lines, leading spaces and tabs are ignored. Lines whose first non-space character is a hash sign (#) are comments.\nAn active line in a crontab is either an environment setting or a cron command.',
      },
      {
        id: 'ENVIRONMENT',
        body: 'An environment setting is of the form\n    name = value\nwhere the spaces around the equal sign are optional. Several variables are set up automatically by cron: SHELL is set to /bin/sh, and LOGNAME and HOME are set from the /etc/passwd line of the crontab\'s owner. PATH is set to "/usr/bin:/bin". HOME, SHELL and PATH may be overridden by settings in the crontab.\nIf MAILTO is defined, any output of the commands is mailed to that user; MAILTO="" sends no mail.',
      },
      {
        id: 'FIELDS',
        title: 'TIME FIELDS',
        body: 'The format of a cron command is five time and date fields followed by the command:\n    field          allowed values\n    -----          --------------\n    minute         0-59\n    hour           0-23\n    day of month   1-31\n    month          1-12 (or names)\n    day of week    0-7 (0 or 7 is Sunday, or names)\nA field may be an asterisk (*), which always stands for "first-last".\nRanges of numbers are allowed: 8-11 for an hour field means hours 8, 9, 10 and 11.\nLists are allowed: "1,2,5,9" or "0-4,8-12".\nStep values can be used with ranges: "0-23/2" in the hours field means every other hour; after an asterisk, "*/2" does the same.\nThe command runs when the minute, hour and month fields match the current time and at least one of the two day fields (day of month or day of week) matches.\nThe rest of the line is the command to run. It is executed by /bin/sh without the user\'s interactive environment.',
      },
      {
        id: 'EXAMPLES',
        body: '# use /bin/bash to run commands, instead of the default /bin/sh\nSHELL=/bin/bash\n# mail any output to paul, no matter whose crontab this is\nMAILTO=paul\n# run five minutes after midnight, every day\n5 0 * * *       $HOME/bin/daily.job >> $HOME/tmp/out 2>&1\n# run at 2:15pm on the first of every month\n15 14 1 * *     $HOME/bin/monthly\n# run at 10 pm on weekdays\n0 22 * * 1-5    /usr/local/bin/report\n# run every 15 minutes\n*/15 * * * *    /usr/local/bin/check-disk',
      },
      { id: 'SEE ALSO', body: 'crontab(1), cron(8)' },
    ],
  },
  {
    id: 'man/hier.7',
    source: 'man',
    title: 'hier(7)',
    url: man7('hier', 7),
    ...MAN_PAGES,
    sections: [
      { id: 'NAME', body: 'hier - description of the filesystem hierarchy' },
      {
        id: 'DESCRIPTION',
        body: 'A typical Linux system has, among others, the following directories:\n/      This is the root directory. This is where the whole tree starts.\n/bin   This directory contains executable programs which are needed in single user mode and to bring the system up or repair it. On modern systems it is a link to /usr/bin.\n/boot  Contains static files for the boot loader. This directory holds only the files which are needed during the boot process, such as the kernel.\n/dev   Special or device files, which refer to physical devices.\n/etc   Contains configuration files which are local to the machine.\n/home  On machines with home directories for users, these are usually beneath this directory, directly or not.\n/lib   This directory should hold those shared libraries that are necessary to boot the system and to run the commands in the root filesystem. On modern systems it is a link to /usr/lib.\n/mnt   This directory is a mount point for a temporarily mounted filesystem.\n/opt   This directory should contain add-on packages that contain static files.\n/proc  This is a mount point for the proc filesystem, which provides information about running processes and the kernel.\n/root  This directory is usually the home directory for the root user.\n/run   This directory contains information which describes the system since it was booted. It is cleared at every boot.\n/sbin  Like /bin, this directory holds commands needed to boot the system, but which are usually not executed by normal users. On modern systems it is a link to /usr/sbin.\n/srv   This directory contains site-specific data that is served by this system.\n/sys   This is a mount point for the sysfs filesystem, which provides information about the kernel like /proc, but better structured.\n/tmp   This directory contains temporary files which may be deleted with no notice, such as by a regular job or at system boot up.\n/usr   This directory is usually mounted from a separate partition. It should hold only shareable, read-only data: /usr/bin holds most user programs, /usr/lib their libraries, /usr/share data independent of the architecture, /usr/local software installed locally.\n/var   This directory contains files which may change in size, such as spool and log files: /var/log holds miscellaneous log files, /var/lib variable state information of programs, /var/spool queued work such as crontabs, /var/cache data cached by programs.',
      },
      { id: 'SEE ALSO', body: 'find(1), ln(1), mount(8)' },
    ],
  },
  {
    id: 'man/passwd.5',
    source: 'man',
    title: 'passwd(5)',
    url: man7('passwd', 5),
    ...MAN_PAGES,
    sections: [
      { id: 'NAME', body: 'passwd - password file' },
      {
        id: 'DESCRIPTION',
        body: 'The /etc/passwd file is a text file that describes user login accounts for the system. It should have read permission allowed for all users (many utilities, like ls(1), use it to map user IDs to usernames), but write access only for the superuser.\nEach line of the file describes a single user, and contains seven colon-separated fields:\n    name:password:UID:GID:GECOS:directory:shell\nThe fields are as follows:\nname       This is the user\'s login name. It should not contain capital letters.\npassword   This is either the encrypted user password, an asterisk (*), or the letter "x". The letter "x" means that the encrypted password is stored in the /etc/shadow file instead.\nUID        The privileged root login account (superuser) has the user ID 0.\nGID        This is the numeric primary group ID for this user. Additional groups for the user are defined in the system group file; see group(5).\nGECOS      This field is optional and used only for informational purposes. Usually, it contains the full username.\ndirectory  This is the user\'s home directory: the initial directory where the user is placed after logging in. The value in this field is used to set the HOME environment variable.\nshell      This is the program to run at login (if empty, use /bin/sh). If set to a nonexistent executable, the user will be unable to login through login(1). The value in this field is used to set the SHELL environment variable.',
      },
      { id: 'EXAMPLES', body: 'root:x:0:0:root:/root:/bin/bash\nlearner:x:1000:1000:Learner:/home/learner:/bin/bash' },
      { id: 'SEE ALSO', body: 'passwd(1), group(5), useradd(8)' },
    ],
  },
  {
    id: 'man/group.5',
    source: 'man',
    title: 'group(5)',
    url: man7('group', 5),
    ...MAN_PAGES,
    sections: [
      { id: 'NAME', body: 'group - user group file' },
      {
        id: 'DESCRIPTION',
        body: 'The /etc/group file is a text file that defines the groups on the system. There is one entry per line, with the following format:\n    group_name:password:GID:user_list\nThe fields are as follows:\ngroup_name  the name of the group.\npassword    the (encrypted) group password. If this field is empty, no password is needed. The letter "x" means the password, if any, is kept in /etc/gshadow.\nGID         the numeric group ID.\nuser_list   a list of the usernames that are members of this group, separated by commas. A user\'s primary group, set in the GID field of /etc/passwd, does not have to list the user here.',
      },
      { id: 'EXAMPLES', body: 'sudo:x:27:learner\ndev:x:1001:anna,bob' },
      { id: 'SEE ALSO', body: 'groups(1), passwd(5), usermod(8), groupadd(8)' },
    ],
  },
];
