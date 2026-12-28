import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle, RotateCcw, CornerDownLeft, Lightbulb } from 'lucide-react';
import { InlineCodeText } from './InlineCodeText';
import { LAB_MISSIONS } from '../data/guideExtensions';

interface SandboxState {
  cwd: string;
  indexSynced: boolean;
  upgradableCount: number;
  aptCacheMb: number;
  orphanedMb: number;
  journalMb: number;
  rebootRequired: boolean;
}

interface TerminalEntry {
  id: number;
  cwd: string;
  command: string;
  output: string;
  explanation: string;
  isError?: boolean;
}

const INITIAL_SANDBOX: SandboxState = {
  cwd: '/home/learner',
  indexSynced: false,
  upgradableCount: 14,
  aptCacheMb: 1430,
  orphanedMb: 412,
  journalMb: 1640,
  rebootRequired: true,
};

const QUICK_COMMANDS = [
  'sudo apt update',
  'apt list --upgradable',
  'sudo apt upgrade',
  'sudo apt autoremove --dry-run',
  'sudo apt clean',
  'df -hT',
  'journalctl --disk-usage',
  'sudo journalctl --vacuum-size=500M',
  'journalctl -p err -b',
  'systemctl --failed',
];

const ALL_KNOWN_COMMANDS = [
  'help',
  'clear',
  'pwd',
  'ls',
  'ls -la',
  'ls -lah',
  'cd /var/log',
  'cd ~',
  'cd ..',
  'cat /etc/debian_version',
  'ls /var/run/reboot-required',
  'sudo apt update',
  'apt list --upgradable',
  'sudo apt upgrade',
  'sudo apt upgrade -s',
  'sudo apt autoremove --dry-run',
  'sudo apt autoremove',
  'sudo apt autoclean',
  'sudo apt clean',
  'du -sh /var/cache/apt/archives',
  "dpkg -l | grep '^rc'",
  'df -h',
  'df -hT',
  'df -ih',
  'lsblk -f',
  'du -h --max-depth=1 /var',
  'journalctl --disk-usage',
  'sudo journalctl --vacuum-size=500M',
  'journalctl -p err -b',
  'journalctl -u ssh -n 10',
  'journalctl -xe',
  'systemctl --failed',
  'tail -n 15 /var/log/apt/history.log',
  'free -h',
  'uname -a',
  'man apt',
  'sudo dpkg --configure -a',
  'apt-mark showhold',
  'sudo ufw status verbose',
  'sudo ufw status',
  'sudo ufw allow OpenSSH',
  'sudo ufw allow from 10.20.20.0/24 to any port 445 proto tcp',
  'sudo ufw status numbered',
  'sudo ufw enable',
  'sudo pdbedit -L',
  'testparm -s',
  'sudo smbstatus',
  'sudo apt upgrade --without-new-pkgs',
  'history',
];

function formatSize(mb: number): string {
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(1)}G`;
  }
  return `${Math.round(mb)}M`;
}

function displayPromptPath(cwd: string): string {
  if (cwd === '/home/learner') return '~';
  if (cwd.startsWith('/home/learner/')) return `~${cwd.slice('/home/learner'.length)}`;
  return cwd;
}

interface TerminalLabProps {
  queuedCommand: { cmd: string; nonce: number } | null;
  completedMissionSteps: string[];
  onCompleteMissionSteps: (stepIds: string[]) => void;
  onResetMissions: () => void;
  terminalTheme?: 'classic' | 'amber' | 'emerald';
}

export function TerminalLab({
  queuedCommand,
  completedMissionSteps,
  onCompleteMissionSteps,
  onResetMissions,
  terminalTheme = 'classic',
}: TerminalLabProps) {
  const themeClasses =
    terminalTheme === 'amber'
      ? {
          shell: 'bg-[#171108] border-[#453113]',
          header: 'bg-[#21170A] border-amber-500/20',
          prompt: 'text-amber-400',
          cmd: 'text-amber-100',
          out: 'text-amber-200/85',
          form: 'bg-[#1D150A] border-amber-500/20',
        }
      : terminalTheme === 'emerald'
      ? {
          shell: 'bg-[#09140E] border-[#1D402C]',
          header: 'bg-[#0D1E15] border-emerald-500/20',
          prompt: 'text-emerald-400',
          cmd: 'text-emerald-100',
          out: 'text-emerald-200/85',
          form: 'bg-[#0C1912] border-emerald-500/20',
        }
      : {
          shell: 'bg-[#14161A] dark:bg-[#0B0C0F] border-[#262930]',
          header: 'bg-[#1B1E24] dark:bg-[#111318] border-white/10',
          prompt: 'text-[#E0486A]',
          cmd: 'text-[#F4F4F2]',
          out: 'text-neutral-300',
          form: 'bg-[#181B20] dark:bg-[#101216] border-white/10',
        };
  const [sandbox, setSandbox] = useState<SandboxState>(INITIAL_SANDBOX);
  const [activeMissionId, setActiveMissionId] = useState<string>(LAB_MISSIONS[0].id);
  const [showHints, setShowHints] = useState<boolean>(true);
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 1,
      cwd: '/home/learner',
      command: 'cat /etc/debian_version',
      output: '12.9',
      explanation:
        'Reads Debian’s release version file. This sandbox simulates Debian 12.9 (bookworm). Pick a guided mission above or run any command below to practice safely.',
    },
  ]);
  const [input, setInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>(['cat /etc/debian_version']);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextIdRef = useRef(2);
  const lastNonceRef = useRef<number | null>(null);
  const sandboxRef = useRef<SandboxState>(INITIAL_SANDBOX);
  const historyRef = useRef<string[]>(['cat /etc/debian_version']);

  useEffect(() => {
    sandboxRef.current = sandbox;
  }, [sandbox]);

  useEffect(() => {
    historyRef.current = cmdHistory;
  }, [cmdHistory]);

  const executeCommand = useCallback((rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    const current = sandboxRef.current;

    if (trimmed === 'clear') {
      setEntries([]);
      setInput('');
      setCmdHistory((prev) => [...prev, trimmed]);
      setHistoryIndex(-1);
      return;
    }

    let output = '';
    let explanation = '';
    let isError = false;
    let nextState = current;

    const normalized = trimmed.replace(/\s+/g, ' ');

    if (normalized === 'help') {
      output = `Available sandbox commands:
  Navigation:   pwd, ls, ls -la, cd /var/log, cd ~, cd ..
  Packages:     sudo apt update, apt list --upgradable, sudo apt upgrade,
                sudo apt upgrade -s, sudo apt autoremove --dry-run,
                sudo apt autoremove, sudo apt autoclean, sudo apt clean
  Disk Space:   df -hT, df -ih, lsblk -f, du -sh /var/cache/apt/archives,
                du -h --max-depth=1 /var
  System Logs:  systemctl --failed, journalctl --disk-usage,
                sudo journalctl --vacuum-size=500M, journalctl -p err -b,
                journalctl -u ssh -n 10, journalctl -xe,
                tail -n 15 /var/log/apt/history.log
  System Info:  cat /etc/debian_version, free -h, uname -a, man apt,
                dpkg -l | grep '^rc', ls /var/run/reboot-required, clear`;
      explanation =
        'Every command in this sandbox is simulated locally in your browser so you can practice safely without affecting any real computer.';
    } else if (normalized === 'pwd') {
      output = current.cwd;
      explanation =
        '`pwd` stands for Print Working Directory. It confirms exactly which folder you are working inside.';
    } else if (normalized === 'ls' || normalized === 'ls -la' || normalized === 'ls -lah') {
      if (current.cwd === '/var/log') {
        output =
          normalized === 'ls'
            ? 'apt  dpkg.log  journal  syslog  unattended-upgrades'
            : `drwxr-xr-x 2 root root 4.0K Dec 27 09:14 apt\n-rw-r----- 1 root adm   48K Dec 27 16:02 dpkg.log\ndrwxr-sr-x 3 root adm  4.0K Nov 02 10:00 journal\ndrwxr-x--- 2 root adm  4.0K Dec 27 06:25 unattended-upgrades`;
      } else {
        output =
          normalized === 'ls'
            ? 'backups  documents  notes.txt  scripts'
            : `drwxr-xr-x 1 learner learner 4.0K Dec 27 16:00 .\n-rw-r--r-- 1 learner learner 3.5K Dec 10 08:12 .bashrc\ndrwxr-xr-x 1 learner learner 4.0K Dec 26 11:20 backups\ndrwxr-xr-x 1 learner learner 4.0K Dec 25 18:04 documents\n-rw-r--r-- 1 learner learner 1.2K Dec 27 14:40 notes.txt\ndrwxr-xr-x 1 learner learner 4.0K Dec 24 09:15 scripts`;
      }
      explanation =
        normalized === 'ls'
          ? 'Lists visible files and folders in the current directory.'
          : 'The `-l` flag shows permissions, owner, size, and date; `-a` reveals hidden dotfiles starting with `.`.';
    } else if (normalized === 'cd /var/log') {
      nextState = { ...current, cwd: '/var/log' };
      output = '';
      explanation =
        'Moved into `/var/log`, where Debian stores plain-text logs like `apt/history.log` and `dpkg.log`. Run `ls -la` to inspect.';
    } else if (normalized === 'cd' || normalized === 'cd ~' || normalized === 'cd /home/learner') {
      nextState = { ...current, cwd: '/home/learner' };
      output = '';
      explanation = 'Returned to your home directory (`/home/learner`).';
    } else if (normalized === 'cd ..') {
      const parent =
        current.cwd === '/' ? '/' : current.cwd.split('/').slice(0, -1).join('/') || '/';
      nextState = { ...current, cwd: parent };
      output = '';
      explanation = `Moved up one directory level to \`${parent}\`.`;
    } else if (normalized === 'cat /etc/debian_version') {
      output = '12.9';
      explanation = 'Displays your installed Debian point release (Debian 12.9, codename bookworm).';
    } else if (normalized === 'ls /var/run/reboot-required') {
      output = current.rebootRequired
        ? '/var/run/reboot-required  (*** System restart required ***)'
        : "ls: cannot access '/var/run/reboot-required': No such file or directory";
      explanation = current.rebootRequired
        ? 'A recent kernel or core library update created this marker file, meaning a restart is recommended when convenient.'
        : 'No pending kernel restart is required right now.';
    } else if (normalized === 'sudo apt update' || normalized === 'apt update') {
      nextState = { ...current, indexSynced: true };
      output = `Hit:1 http://deb.debian.org/debian bookworm InRelease
Get:2 http://security.debian.org/debian-security bookworm-security InRelease [48.0 kB]
Get:3 http://deb.debian.org/debian bookworm-updates InRelease [55.4 kB]
Fetched 103 kB in 1s (94.2 kB/s)
Reading package lists... Done
${
  current.upgradableCount > 0
    ? `${current.upgradableCount} packages can be upgraded. Run 'apt list --upgradable' to see them.`
    : 'All packages are up to date.'
}`;
      explanation =
        'Synchronized the local package index with Debian’s official mirrors. No software was installed or removed yet.';
    } else if (normalized === 'apt list --upgradable') {
      output =
        current.upgradableCount > 0
          ? `Listing... Done
curl/stable-security 7.88.1-10+deb12u8 amd64 [upgradable from: 7.88.1-10+deb12u7]
firefox-esr/stable-security 128.5.0esr-1~deb12u1 amd64 [upgradable from: 128.4.0esr-1~deb12u1]
linux-image-amd64/stable-security 6.1.119-1 amd64 [upgradable from: 6.1.115-1]
openssl/stable-security 3.0.15-1~deb12u1 amd64 [upgradable from: 3.0.14-1~deb12u2]
... (${current.upgradableCount} total upgradable packages)`
          : `Listing... Done\n(no upgradable packages remaining)`;
      explanation =
        'Lists every package with a newer version available in your synced mirror index.';
    } else if (normalized === 'sudo apt upgrade -s' || normalized === 'apt upgrade --simulate') {
      output =
        current.upgradableCount > 0
          ? `NOTE: This is only a simulation!
${current.upgradableCount} upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
Inst curl [7.88.1-10+deb12u7] (7.88.1-10+deb12u8 Debian-Security:12/stable-security)
Inst openssl [3.0.14-1~deb12u2] (3.0.15-1~deb12u1 Debian-Security:12/stable-security)`
          : '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.';
      explanation =
        'Adding `-s` or `--simulate` previews every package update safely without touching disk.';
    } else if (normalized === 'sudo apt upgrade' || normalized === 'apt upgrade') {
      if (current.upgradableCount === 0) {
        output = '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\nYour system is already up to date.';
        explanation = 'Nothing needed upgrading. Good practice to run `sudo apt update` first.';
      } else {
        const count = current.upgradableCount;
        nextState = {
          ...current,
          indexSynced: true,
          upgradableCount: 0,
          rebootRequired: true,
          aptCacheMb: current.aptCacheMb + 118,
        };
        output = `Reading package lists... Done
Building dependency tree... Done
${count} upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
Fetched 118 MB in 4s.
Unpacking curl (7.88.1-10+deb12u8) ...
Setting up openssl (3.0.15-1~deb12u1) ...
Setting up linux-image-amd64 (6.1.119-1) ...
Done. Restart recommended when convenient.`;
        explanation = `Safely upgraded ${count} packages with zero removals. Notice that downloaded .deb files briefly grew the APT cache by ~118M — try \`sudo apt clean\` afterward to reclaim it.`;
      }
    } else if (normalized === 'sudo apt autoremove --dry-run' || normalized === 'apt autoremove --dry-run') {
      output =
        current.orphanedMb > 0
          ? `Reading package lists... Done
The following packages will be REMOVED:
  libgdk-pixbuf-xlib-2.0-0 libqt5printsupport5 linux-image-6.1.0-25-amd64
0 upgraded, 0 newly installed, 3 to remove and 0 not upgraded.
(Dry run only — nothing was removed.)`
          : '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.';
      explanation =
        'Always preview `autoremove` with `--dry-run` first so you can verify no needed packages appear in the removal list.';
    } else if (normalized === 'sudo apt autoremove' || normalized === 'apt autoremove') {
      if (current.orphanedMb === 0) {
        output = '0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.';
        explanation = 'Your dependency tree is already clean — no orphaned libraries remain.';
      } else {
        nextState = { ...current, orphanedMb: 0 };
        output = `The following packages will be REMOVED:
  libgdk-pixbuf-xlib-2.0-0 libqt5printsupport5 linux-image-6.1.0-25-amd64
After this operation, ${current.orphanedMb} MB disk space will be freed.
Removing linux-image-6.1.0-25-amd64 (6.1.106-3) ...
Generating grub configuration file ... done`;
        explanation =
          'Removed 3 orphaned packages and an old Linux kernel, freeing 412 MB safely. Watch the simulated disk readout on the right update.';
      }
    } else if (normalized === 'sudo apt autoclean') {
      const reclaimed = Math.round(current.aptCacheMb * 0.45);
      nextState = { ...current, aptCacheMb: Math.max(120, current.aptCacheMb - reclaimed) };
      output = `Reading package lists... Done\nDel obsolete archive files — reclaimed ${formatSize(reclaimed)}.`;
      explanation =
        '`autoclean` gently deletes only outdated `.deb` files no longer published in Debian mirrors while keeping current installers cached.';
    } else if (normalized === 'sudo apt clean') {
      const reclaimed = current.aptCacheMb;
      nextState = { ...current, aptCacheMb: 0 };
      output =
        reclaimed > 0
          ? `APT archive cache emptied. Reclaimed ${formatSize(reclaimed)} from /var/cache/apt/archives.`
          : 'APT archive cache is already empty (0M).';
      explanation =
        '`apt clean` safely deletes all cached `.deb` installer files. It never uninstalls any programs.';
    } else if (normalized === 'du -sh /var/cache/apt/archives') {
      output = `${formatSize(current.aptCacheMb)}\t/var/cache/apt/archives`;
      explanation =
        'Shows the total disk space consumed by downloaded `.deb` installer archives.';
    } else if (normalized === "dpkg -l | grep '^rc'") {
      output = `rc  nginx-common    1.22.1-9    all    small, powerful web/proxy server - common files
rc  vlc-data        3.0.21-0    all    common data for VLC`;
      explanation =
        'The `rc` status means Removed (`r`), Configuration remains (`c`). Run `sudo dpkg --purge <name>` only if you will not reinstall that app.';
    } else if (normalized === 'df -hT' || normalized === 'df -h') {
      const savedGb =
        ((INITIAL_SANDBOX.aptCacheMb - current.aptCacheMb) +
          (INITIAL_SANDBOX.orphanedMb - current.orphanedMb) +
          (INITIAL_SANDBOX.journalMb - current.journalMb)) /
        1024;
      const usedGb = Math.max(48, 54.0 - savedGb);
      const availGb = Math.min(44, 34.0 + savedGb);
      const pct = Math.round((usedGb / 92) * 100);
      output =
        normalized === 'df -hT'
          ? `Filesystem     Type      Size  Used Avail Use% Mounted on
/dev/nvme0n1p2 ext4       92G   ${usedGb.toFixed(1)}G   ${availGb.toFixed(1)}G  ${pct}% /
/dev/nvme0n1p1 vfat      511M   38M  474M   8% /boot/efi
tmpfs          tmpfs     7.8G  2.1M  7.8G   1% /dev/shm`
          : `Filesystem      Size  Used Avail Use% Mounted on
/dev/nvme0n1p2   92G   ${usedGb.toFixed(1)}G   ${availGb.toFixed(1)}G  ${pct}% /
/dev/nvme0n1p1  511M   38M  474M   8% /boot/efi`;
      explanation =
        'Reports total, used, and free space per mounted partition. Keeping `/` below 85% helps upgrades and logs succeed smoothly.';
    } else if (normalized === 'df -ih') {
      output = `Filesystem     Inodes IUsed IFree IUse% Mounted on
/dev/nvme0n1p2   5.9M  412K  5.5M    7% /
/dev/nvme0n1p1      0     0     0     - /boot/efi`;
      explanation =
        'Checks inode counts (file metadata slots). Healthy at 7% — useful when a disk reports full despite free gigabytes.';
    } else if (normalized === 'lsblk -f') {
      output = `NAME        FSTYPE FSVER LABEL UUID                                 FSAVAIL FSUSE% MOUNTPOINTS
nvme0n1
├─nvme0n1p1 vfat   FAT32       A41C-92F0                             474M     8% /boot/efi
├─nvme0n1p2 ext4   1.0         8b2e3c10-91a4-4f2d-a9b0-2c1e6e7d4012   34G    59% /
└─nvme0n1p3 swap   1           55f1a9c2-74e8-4012-90ab-8f12c9a0e311                [SWAP]`;
      explanation =
        'Lists physical drives, partition filesystems, unique UUIDs, and where each drive is mounted.';
    } else if (normalized.startsWith('du -h --max-depth=1 /var')) {
      const logMb = current.journalMb + 450;
      const totalMb = logMb + current.aptCacheMb + 1220;
      output = `${formatSize(totalMb)}\t/var
${formatSize(logMb)}\t/var/log
${formatSize(current.aptCacheMb)}\t/var/cache
1.1G\t/var/lib
120M\t/var/backups`;
      explanation =
        'Scans one level deep inside `/var` so you can see whether logs (`/var/log`) or cached installers (`/var/cache`) are using the most space.';
    } else if (normalized === 'journalctl --disk-usage') {
      output = `Archived and active journals take up ${formatSize(current.journalMb)} in the file system.`;
      explanation =
        'Reports how much space systemd’s binary system journal consumes. Use `sudo journalctl --vacuum-size=500M` to trim old archived logs.';
    } else if (normalized.startsWith('sudo journalctl --vacuum-size=') || normalized.startsWith('journalctl --vacuum-time=')) {
      if (current.journalMb <= 500) {
        output = 'Vacuuming done, freed 0B of archived journals.';
        explanation = 'The journal is already comfortably under 500M.';
      } else {
        const freed = current.journalMb - 480;
        nextState = { ...current, journalMb: 480 };
        output = `Vacuuming done, freed ${formatSize(freed)} of archived journals from /var/log/journal.`;
        explanation =
          'Trimmed old archived systemd journal logs down to 480M without touching active logs or running services.';
      }
    } else if (normalized.includes('journalctl -p err -b')) {
      output = `Dec 27 14:12:08 debian kernel: bluetooth hci0: firmware file missing
Dec 27 14:12:19 debian apache2[1042]: AH00558: Could not reliably determine server name
Dec 27 14:12:19 debian systemd[1]: Failed to start apache2.service - The Apache HTTP Server.`;
      explanation =
        '`-p err` filters for errors only, and `-b` restricts results to the current boot — cutting out thousands of noisy info lines.';
    } else if (normalized.includes('journalctl -u ssh')) {
      output = `Dec 27 15:40:02 debian sshd[812]: Server listening on 0.0.0.0 port 22.
Dec 27 15:52:14 debian sshd[1924]: Accepted publickey for learner from 192.168.1.18 port 53210 ssh2
Dec 27 16:04:41 debian sshd[2018]: Disconnected from user learner 192.168.1.18 port 53210`;
      explanation =
        'The `-u` flag filters the journal to one single systemd service unit (here `ssh`).';
    } else if (normalized.includes('journalctl -xe')) {
      output = `Dec 27 16:28:11 debian sudo[2341]: learner : TTY=pts/0 ; USER=root ; COMMAND=/usr/bin/apt update
Dec 27 16:29:04 debian systemd[1]: Starting apt-daily.service - Daily apt download activities...`;
      explanation =
        '`-e` jumps to the end (newest events) and `-x` adds extra diagnostic context when available.';
    } else if (normalized === 'systemctl --failed') {
      output = `  UNIT                  LOAD   ACTIVE SUB    DESCRIPTION
● apache2.service       loaded failed failed The Apache HTTP Server

1 loaded units listed.`;
      explanation =
        'Shows services that failed to start or crashed. Pair this with `sudo journalctl -u apache2.service -n 25` to inspect why.';
    } else if (normalized.includes('history.log')) {
      output = `Start-Date: 2026-12-27  09:14:22
Commandline: apt upgrade
Requested-By: learner (1000)
Upgrade: curl:amd64 (7.88.1-10+deb12u7, 7.88.1-10+deb12u8), openssl:amd64 (3.0.14-1~deb12u2, 3.0.15-1~deb12u1)
End-Date: 2026-12-27  09:14:38`;
      explanation =
        'APT keeps a human-readable history of every install, upgrade, and removal — ideal for checking what changed before a bug appeared.';
    } else if (normalized === 'free -h') {
      output = `               total        used        free      shared  buff/cache   available
Mem:            15Gi       4.2Gi       6.8Gi       420Mi       4.5Gi        10Gi
Swap:          4.0Gi          0B       4.0Gi`;
      explanation =
        'Focus on the `available` column (10Gi) rather than `free` — Linux automatically caches disk reads in spare RAM.';
    } else if (normalized === 'uname -a') {
      output = 'Linux debian 6.1.0-28-amd64 #1 SMP PREEMPT_DYNAMIC Debian 6.1.119-1 (2026-11-28) x86_64 GNU/Linux';
      explanation = 'Displays your running Linux kernel version, build date, and CPU architecture (`x86_64`).';
    } else if (normalized === 'man apt') {
      output = `APT(8) — command-line interface for Debian package management
SYNOPSIS: apt [options] command
  update   — resynchronize package index files from sources
  upgrade  — install newest versions of all packages (never removes)
  full-upgrade — may remove packages when needed to resolve conflicts
  autoremove   — remove automatically installed unused dependencies
(Press q to quit in a real terminal.)`;
      explanation =
        '`man <command>` opens offline official reference pages directly inside Debian without needing internet access.';
    } else if (normalized === 'sudo dpkg --configure -a') {
      output = 'No interrupted packages found. Package database is consistent.';
      explanation =
        'Finishes configuring packages left half-installed after an interrupted upgrade. Run this first whenever APT warns about dpkg being interrupted.';
    } else if (normalized === 'history') {
      output = historyRef.current.map((h, i) => `  ${i + 1}  ${h}`).join('\n');
      explanation =
        'Lists commands you ran recently in this terminal session. Use the Up and Down arrow keys to cycle through them quickly.';
    } else if (normalized === 'apt-mark showhold') {
      output = '(no packages currently on hold)';
      explanation =
        'Lists packages pinned against automatic upgrades. Empty output means you have no held-package blockers before a Debian 12 → 13 release upgrade.';
    } else if (normalized === 'sudo ufw allow OpenSSH' || normalized === 'sudo ufw allow ssh') {
      output = 'Rule added\nRule added (v6)';
      explanation =
        'Always allow SSH **before** enabling UFW on a remote server so you never lock yourself out.';
    } else if (normalized === 'sudo ufw enable') {
      output = 'Firewall is active and enabled on system startup';
      explanation =
        'Enables UFW using your configured default policies (typically deny incoming, allow outgoing).';
    } else if (normalized === 'sudo ufw status verbose' || normalized === 'sudo ufw status') {
      output = `Status: active
Default: deny (incoming), allow (outgoing), disabled (routed)
To                         Action      From
--                         ------      ----
22/tcp (OpenSSH)           ALLOW IN    10.20.10.0/24
445/tcp                    ALLOW IN    10.20.10.0/24
445/tcp                    ALLOW IN    10.20.20.0/24`;
      explanation =
        'Displays whether UFW is active, default traffic policies, and each department-scoped rule.';
    } else if (normalized === 'sudo ufw status numbered') {
      output = `Status: active

     To                         Action      From
     --                         ------      ----
[ 1] 22/tcp                     ALLOW IN    10.20.10.0/24              # SSH IT only
[ 2] 445/tcp                    ALLOW IN    10.20.10.0/24              # SMB IT dept
[ 3] 445/tcp                    ALLOW IN    10.20.20.0/24              # SMB Commerce dept`;
      explanation =
        'Numbered rules let you delete any specific subnet rule cleanly with `sudo ufw delete <number>`.';
    } else if (normalized.includes('ufw allow from') && normalized.includes('445')) {
      const subnetMatch = normalized.match(/from\s+([^\s]+)/);
      const subnet = subnetMatch ? subnetMatch[1] : '10.20.20.0/24';
      output = `Rule added (TCP 445 allowed only from ${subnet})`;
      explanation = `Scoped SMB3 port \`445/tcp\` strictly to \`${subnet}\`. Other VLANs and public internet hosts remain blocked by default-deny incoming.`;
    } else if (normalized === 'sudo pdbedit -L' || normalized === 'sudo pdbedit -L -v') {
      output = `sara:1001:
ali:1002:
parsa:1003:
mina:1004:`;
      explanation =
        'Lists every user registered in Samba’s password database. Use `sudo smbpasswd -d <user>` to disable or `-x <user>` to remove departing staff.';
    } else if (normalized === 'testparm -s' || normalized === 'sudo testparm -s' || normalized === 'testparm') {
      output = `Load smb config files from /etc/samba/smb.conf
Loaded services file OK.
[Commerce]
  path = /srv/samba/commerce
  valid users = @commerce
  force group = commerce
  create mask = 0660
  directory mask = 2770
[IT]
  path = /srv/samba/it
  valid users = @it`;
      explanation =
        'Validates `/etc/samba/smb.conf` for typos before you restart `smbd`. Always run this after editing department shares.';
    } else if (normalized === 'sudo smbstatus' || normalized === 'smbstatus') {
      output = `Samba version 4.17.12-Debian
PID     Username   Group      Machine                               Protocol
----------------------------------------------------------------------------
2418    sara       commerce   10.20.20.14 (ipv4:10.20.20.14:51842)  SMB3_11
2501    parsa      it         10.20.10.12 (ipv4:10.20.10.12:49210)  SMB3_11

Service      pid     Machine       Connected at
------------------------------------------------
Commerce     2418    10.20.20.14   Sun Dec 27 16:40:12 2026
IT           2501    10.20.10.12   Sun Dec 27 16:44:08 2026`;
      explanation =
        'Shows which users, department groups, and IP addresses are actively connected to your SMB shares right now.';
    } else if (normalized === 'sudo apt upgrade --without-new-pkgs') {
      output = `Reading package lists... Done
Stage 1 complete: existing packages upgraded without adding or removing packages.
Next step in a real Debian 12 → 13 jump: run 'sudo apt full-upgrade'.`;
      explanation =
        'Stage 1 of a major Debian release upgrade updates installed packages conservatively before Stage 2 (`full-upgrade`).';
    } else {
      isError = true;
      output = `bash: ${trimmed.split(' ')[0]}: command not simulated in this sandbox.\nType "help" to see all supported practice commands.`;
      explanation =
        'This lightweight browser sandbox simulates the core Debian beginner & maintenance commands covered in the guide.';
    }

    const newlyCompleted: string[] = [];
    if (!isError) {
      for (const mission of LAB_MISSIONS) {
        for (const step of mission.steps) {
          if (step.match(normalized)) {
            newlyCompleted.push(step.id);
          }
        }
      }
      if (newlyCompleted.length > 0) {
        onCompleteMissionSteps(newlyCompleted);
      }
    }

    setSandbox(nextState);
    setEntries((prev) => [
      ...prev,
      {
        id: nextIdRef.current++,
        cwd: current.cwd,
        command: trimmed,
        output,
        explanation,
        isError,
      },
    ]);
    setCmdHistory((prev) => [...prev, trimmed]);
    setHistoryIndex(-1);
    setInput('');
  }, [onCompleteMissionSteps]);

  useEffect(() => {
    if (queuedCommand?.cmd && queuedCommand.nonce !== lastNonceRef.current) {
      lastNonceRef.current = queuedCommand.nonce;
      executeCommand(queuedCommand.cmd);
      window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 450);
    }
  }, [queuedCommand, executeCommand]);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [entries]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextIdx = historyIndex < 0 ? cmdHistory.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setInput(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex < 0) return;
      const nextIdx = historyIndex + 1;
      if (nextIdx >= cmdHistory.length) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        setHistoryIndex(nextIdx);
        setInput(cmdHistory[nextIdx]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const val = input.trim();
      if (!val) return;
      const match = ALL_KNOWN_COMMANDS.find((cmd) => cmd.startsWith(val) && cmd !== val);
      if (match) setInput(match);
    }
  };

  const handleReset = () => {
    setSandbox(INITIAL_SANDBOX);
    onResetMissions();
    setEntries([
      {
        id: nextIdRef.current++,
        cwd: '/home/learner',
        command: 'cat /etc/debian_version',
        output: '12.9',
        explanation:
          'Sandbox state and mission progress reset. 14 package updates, 1.4G APT cache, 412M orphaned dependencies, and 1.6G journal logs are ready again.',
      },
    ]);
    setInput('');
  };

  const activeMission =
    LAB_MISSIONS.find((m) => m.id === activeMissionId) ?? LAB_MISSIONS[0];
  const missionDoneCount = activeMission.steps.filter((s) =>
    completedMissionSteps.includes(s.id)
  ).length;
  const missionAllDone = missionDoneCount === activeMission.steps.length;

  const lastEntry = entries[entries.length - 1];
  const savedMb =
    (INITIAL_SANDBOX.aptCacheMb - sandbox.aptCacheMb) +
    (INITIAL_SANDBOX.orphanedMb - sandbox.orphanedMb) +
    (INITIAL_SANDBOX.journalMb - sandbox.journalMb);
  const usedGb = Math.max(48, 54.0 - savedMb / 1024);
  const usedPct = Math.round((usedGb / 92) * 100);

  return (
    <section
      id="terminal-lab"
      className="py-16 sm:py-24 border-t border-[#E1E1DC] dark:border-[#24272D]"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-3">
              Interactive Practice Sandbox
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#18191B] dark:text-[#EDEDEF] mb-3">
              Practice Debian maintenance risk-free
            </h2>
            <p className="text-base leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2] max-w-[60ch]">
              Run real maintenance commands inside a simulated Debian 12 shell. Use arrow keys for
              history and Tab to autocomplete.
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#4A4E54] dark:text-[#A5AAB2] hover:text-[#18191B] dark:hover:text-white bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset sandbox</span>
          </button>
        </div>

        {/* Guided Hands-On Missions */}
        <div className="mb-6 rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {LAB_MISSIONS.map((mission) => {
                const done = mission.steps.filter((s) =>
                  completedMissionSteps.includes(s.id)
                ).length;
                const active = mission.id === activeMission.id;
                return (
                  <button
                    key={mission.id}
                    type="button"
                    onClick={() => setActiveMissionId(mission.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#18191B] text-white dark:bg-[#EDEDEF] dark:text-[#111214]'
                        : 'bg-[#F1F1ED] text-[#4A4E54] hover:text-[#18191B] dark:bg-[#1F2229] dark:text-[#A5AAB2] dark:hover:text-white'
                    }`}
                  >
                    <span>{mission.title}</span>
                    <span className="tabular-nums opacity-75">
                      {done}/{mission.steps.length}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setShowHints((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5D626A] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showHints ? 'Hide hints' : 'Show hints'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <p className="text-sm text-[#4A4E54] dark:text-[#A5AAB2]">
              {activeMission.summary}
            </p>
            {missionAllDone && (
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Mission complete ({missionDoneCount}/{activeMission.steps.length})
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {activeMission.steps.map((step) => {
              const done = completedMissionSteps.includes(step.id);
              return (
                <div
                  key={step.id}
                  className={`rounded-lg border px-3 py-2.5 text-xs transition-colors flex flex-col justify-between gap-1.5 ${
                    done
                      ? 'bg-[#F2F8F4] dark:bg-[#13221A] border-[#CBE2D2] dark:border-[#244432]'
                      : 'bg-[#FAF9F7] dark:bg-[#121418] border-[#ECECE8] dark:border-[#24272D]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {done ? (
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="w-4 h-4 text-[#9FA4AC] dark:text-[#555A64] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`font-medium ${
                        done
                          ? 'text-emerald-900 dark:text-emerald-200'
                          : 'text-[#18191B] dark:text-[#EDEDEF]'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {showHints && (
                    <button
                      type="button"
                      onClick={() => executeCommand(step.hint)}
                      className="text-left font-mono text-[11px] text-[#A80030] dark:text-[#F07C95] hover:underline truncate cursor-pointer pl-6"
                      title={`Click to run ${step.hint}`}
                    >
                      {step.hint}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick-run suggestion strip */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span className="text-xs font-medium text-[#6B7078] dark:text-[#9CA3AF] mr-1">
            Quick run:
          </span>
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => executeCommand(cmd)}
              className="px-2.5 py-1.5 text-xs font-mono bg-[#EAEAE6] hover:bg-[#DFDFDA] dark:bg-[#1C1F25] dark:hover:bg-[#272B33] text-[#18191B] dark:text-[#DCDFE4] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {cmd}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Interactive Terminal Window */}
          <div className={`lg:col-span-8 flex flex-col rounded-xl overflow-hidden border ${themeClasses.shell}`}>
            <div className={`flex items-center justify-between px-4 py-2.5 border-b ${themeClasses.header}`}>
              <span className="font-mono text-xs text-neutral-300">
                learner@debian: {displayPromptPath(sandbox.cwd)}
              </span>
              <span className="text-xs text-neutral-400">
                {terminalTheme === 'amber'
                  ? 'Amber CRT · Debian 12.9'
                  : terminalTheme === 'emerald'
                  ? 'Emerald Phosphor · Debian 12.9'
                  : 'Simulated Debian 12.9 shell'}
              </span>
            </div>

            <div
              ref={outputRef}
              onClick={() => inputRef.current?.focus({ preventScroll: true })}
              className="flex-1 min-h-[340px] max-h-[440px] overflow-y-auto p-4 font-mono text-[13px] leading-relaxed space-y-4 cursor-text"
            >
              {entries.length === 0 && (
                <p className="text-neutral-500">
                  Terminal cleared. Type <span className="text-neutral-300">help</span> to view available commands.
                </p>
              )}
              {entries.map((entry) => (
                <div key={entry.id} className="space-y-1">
                  <div className={`flex items-start gap-2 ${themeClasses.cmd}`}>
                    <span className={`${themeClasses.prompt} select-none shrink-0`}>
                      learner@debian:{displayPromptPath(entry.cwd)}$
                    </span>
                    <span className="break-all">{entry.command}</span>
                  </div>
                  {entry.output && (
                    <pre
                      className={`whitespace-pre-wrap break-words text-[12.5px] leading-relaxed ${
                        entry.isError ? 'text-amber-300' : themeClasses.out
                      }`}
                    >
                      {entry.output}
                    </pre>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeCommand(input);
              }}
              className={`flex items-center gap-2 px-4 py-3 border-t ${themeClasses.form}`}
            >
              <label
                htmlFor="debian-lab-input"
                className={`font-mono text-[13px] whitespace-nowrap shrink-0 ${themeClasses.prompt}`}
              >
                learner@debian:{displayPromptPath(sandbox.cwd)}$
              </label>
              <input
                ref={inputRef}
                id="debian-lab-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder='Type a command (e.g. help or df -hT)'
                autoComplete="off"
                spellCheck={false}
                className={`flex-1 min-w-0 bg-transparent font-mono text-[13px] placeholder:text-neutral-500 focus:outline-none ${themeClasses.cmd}`}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-neutral-200 hover:text-white bg-white/10 hover:bg-white/15 rounded-md transition-colors cursor-pointer shrink-0"
                aria-label="Run command"
              >
                <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Run</span>
              </button>
            </form>
          </div>

          {/* Live Sandbox State & Explanation Deck */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <div className="rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-5 flex-1">
              <p className="text-xs font-semibold text-[#A80030] dark:text-[#E0486A] mb-2">
                What just ran
              </p>
              <p className="text-sm leading-relaxed text-[#383C42] dark:text-[#C9CDD4]">
                {lastEntry ? (
                  <InlineCodeText text={lastEntry.explanation} />
                ) : (
                  'Run any command on the left to read a plain-English explanation of what it does on Debian.'
                )}
              </p>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#18191B] dark:text-[#EDEDEF]">
                    Practice disk (/)
                  </span>
                  <span className="font-mono text-[#4A4E54] dark:text-[#A5AAB2] tabular-nums">
                    {usedGb.toFixed(1)}G / 92G ({usedPct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#ECECE8] dark:bg-[#262930] overflow-hidden">
                  <div
                    className="h-full bg-[#A80030] dark:bg-[#D62851] transition-all duration-300"
                    style={{ width: `${usedPct}%` }}
                  />
                </div>
              </div>

              <div className="divide-y divide-[#ECECE8] dark:divide-[#23262D] text-xs">
                <div className="py-2 flex items-center justify-between">
                  <span className="text-[#4A4E54] dark:text-[#A5AAB2]">Pending upgrades</span>
                  <span className="font-mono font-medium text-[#18191B] dark:text-[#EDEDEF] tabular-nums">
                    {sandbox.upgradableCount}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-[#4A4E54] dark:text-[#A5AAB2]">APT package cache</span>
                  <span className="font-mono font-medium text-[#18191B] dark:text-[#EDEDEF] tabular-nums">
                    {formatSize(sandbox.aptCacheMb)}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-[#4A4E54] dark:text-[#A5AAB2]">Unused dependencies</span>
                  <span className="font-mono font-medium text-[#18191B] dark:text-[#EDEDEF] tabular-nums">
                    {formatSize(sandbox.orphanedMb)}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between">
                  <span className="text-[#4A4E54] dark:text-[#A5AAB2]">Systemd journal size</span>
                  <span className="font-mono font-medium text-[#18191B] dark:text-[#EDEDEF] tabular-nums">
                    {formatSize(sandbox.journalMb)}
                  </span>
                </div>
              </div>
              {savedMb > 0 && (
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                  Space reclaimed in this session: {formatSize(savedMb)}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
