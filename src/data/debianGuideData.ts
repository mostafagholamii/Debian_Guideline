export type SafetyLevel = 'safe' | 'caution' | 'root';

export interface GuideStep {
  id: string;
  stepNumber: string;
  title: string;
  summary: string;
  command: string;
  safety: SafetyLevel;
  safetyLabel: string;
  labCommand?: string;
  expectedOutput: string;
  whyItMatters: string;
  flags?: { flag: string; meaning: string }[];
  warning?: string;
}

export interface MaintenancePillar {
  id: 'updates' | 'cleanup' | 'disk' | 'logs';
  label: string;
  title: string;
  lead: string;
  recommendedFrequency: string;
  estimatedTime: string;
  keyTakeaway: string;
  goldenRule: string;
  steps: GuideStep[];
  comparisonRows?: {
    command: string;
    behavior: string;
    bestFor: string;
    riskLevel: string;
  }[];
}

export type CommandCategory =
  | 'All'
  | 'Navigation'
  | 'Files'
  | 'Packages'
  | 'Disk & Storage'
  | 'Logs & Services'
  | 'Permissions'
  | 'Help & System';

export interface TerminalCommandItem {
  id: string;
  command: string;
  category: Exclude<CommandCategory, 'All'>;
  title: string;
  description: string;
  example: string;
  outputPreview: string;
  safety: SafetyLevel;
  tip: string;
  labCommand?: string;
}

export interface CadenceItem {
  frequency: string;
  task: string;
  command: string;
  duration: string;
  notes: string;
}

export interface RecoveryScenario {
  id: string;
  symptom: string;
  likelyCause: string;
  safeFixSteps: { instruction: string; command?: string }[];
  avoidThis: string;
}

export interface ChecklistItem {
  id: string;
  group: 'Before You Start' | 'Updates & Packages' | 'Cleanup' | 'Disk & Logs';
  label: string;
  command?: string;
  detail: string;
}

export const GUIDE_IMAGES = {
  hero: '/src/assets/images/hero_debian_manual_1798418051805.jpg',
  storage: '/src/assets/images/maintenance_storage_system_1798418052248.jpg',
  terminal: '/src/assets/images/terminal_basics_desk_1798418051998.jpg',
};

export const MAINTENANCE_PILLARS: MaintenancePillar[] = [
  {
    id: 'updates',
    label: 'Update Packages',
    title: 'Safely Updating Debian Packages',
    lead: 'Updating on Debian is predictable because packages are tested together. Always refresh the package index first, preview what will change, and upgrade deliberately instead of blindly pressing Enter.',
    recommendedFrequency: 'Weekly (daily for servers)',
    estimatedTime: '3–8 minutes',
    keyTakeaway:
      'Use `apt upgrade` for routine patching. It installs updates without removing existing packages. Reserve `apt full-upgrade` for times you have read the full package removal plan.',
    goldenRule:
      'Never add random Ubuntu PPAs or mix Stable, Testing, and Unstable lines in `/etc/apt/sources.list`. Keeping your repositories pure prevents broken dependencies.',
    steps: [
      {
        id: 'upd-1',
        stepNumber: '01',
        title: 'Verify your Debian release first',
        summary:
          'Confirm which Debian version you are running before troubleshooting or reading online guides. Instructions for Debian 11, 12, and 13 occasionally differ.',
        command: 'cat /etc/debian_version && lsb_release -a',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'cat /etc/debian_version',
        expectedOutput: `12.9
No LSB modules are available.
Distributor ID: Debian
Description:    Debian GNU/Linux 12 (bookworm)
Release:        12
Codename:       bookworm`,
        whyItMatters:
          'Knowing your codename (such as bookworm or trixie) ensures you follow documentation and security advisories matching your installed system.',
      },
      {
        id: 'upd-2',
        stepNumber: '02',
        title: 'Refresh the local package index',
        summary:
          'Download the latest list of available package versions and security patches from your configured Debian mirrors. This command does not modify or install any software.',
        command: 'sudo apt update',
        safety: 'root',
        safetyLabel: 'Requires sudo',
        labCommand: 'sudo apt update',
        expectedOutput: `Hit:1 http://deb.debian.org/debian bookworm InRelease
Get:2 http://security.debian.org/debian-security bookworm-security InRelease [48.0 kB]
Get:3 http://deb.debian.org/debian bookworm-updates InRelease [55.4 kB]
Fetched 103 kB in 1s (89.4 kB/s)
Reading package lists... Done
14 packages can be upgraded. Run 'apt list --upgradable' to see them.`,
        whyItMatters:
          'Debian cannot know about new security fixes until your local cache is synchronized with the official mirrors.',
      },
      {
        id: 'upd-3',
        stepNumber: '03',
        title: 'Inspect pending upgrades before installing',
        summary:
          'Review every package that is waiting for an update. For higher-risk systems or servers, run a dry-run simulation so you see the exact plan without changing disk state.',
        command: 'apt list --upgradable',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'apt list --upgradable',
        expectedOutput: `Listing... Done
curl/stable-security 7.88.1-10+deb12u8 amd64 [upgradable from: 7.88.1-10+deb12u7]
firefox-esr/stable-security 128.5.0esr-1~deb12u1 amd64 [upgradable from: 128.4.0esr-1~deb12u1]
linux-image-amd64/stable-security 6.1.119-1 amd64 [upgradable from: 6.1.115-1]
openssl/stable-security 3.0.15-1~deb12u1 amd64 [upgradable from: 3.0.14-1~deb12u2]`,
        whyItMatters:
          'Seeing the kernel, browser, or database listed lets you prepare for a quick restart or back up critical configuration files beforehand.',
        flags: [
          {
            flag: '--simulate / -s',
            meaning: 'Add to `apt upgrade -s` to preview every install action with zero disk changes.',
          },
          {
            flag: 'stable-security',
            meaning: 'Indicates the update comes directly from Debian’s official security team.',
          },
        ],
      },
      {
        id: 'upd-4',
        stepNumber: '04',
        title: 'Apply routine updates safely',
        summary:
          'Install the newer versions of your currently installed packages. Read the summary line carefully: verify that `0 to remove` appears before typing `Y`.',
        command: 'sudo apt upgrade',
        safety: 'root',
        safetyLabel: 'Requires sudo',
        labCommand: 'sudo apt upgrade',
        expectedOutput: `Reading package lists... Done
Building dependency tree... Done
14 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
Need to get 118 MB of archives.
After this operation, 2,048 kB of additional disk space will be used.
Do you want to continue? [Y/n] y
Setting up curl (7.88.1-10+deb12u8) ...
Setting up openssl (3.0.15-1~deb12u1) ...`,
        whyItMatters:
          '`apt upgrade` never uninstalls existing software to satisfy a conflict, making it the safest default command for day-to-day updates.',
        warning:
          'If you ever run `sudo apt full-upgrade`, read the "The following packages will be REMOVED" section word by word. Press `n` if anything important (like your desktop environment) appears there.',
      },
      {
        id: 'upd-5',
        stepNumber: '05',
        title: 'Check whether a reboot is needed',
        summary:
          'Kernel and core C library (`libc6`) updates only take full effect after restarting. Check for the reboot flag file or enable automatic security updates.',
        command: '[ -f /var/run/reboot-required ] && cat /var/run/reboot-required || echo "No reboot required"',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'ls /var/run/reboot-required',
        expectedOutput: `*** System restart required ***`,
        whyItMatters:
          'Running an updated kernel patch keeps your machine protected against local privilege escalation bugs.',
        flags: [
          {
            flag: 'apt-mark hold <pkg>',
            meaning: 'Temporarily pin a package so updates skip it until you run `apt-mark unhold <pkg>`.',
          },
          {
            flag: 'unattended-upgrades',
            meaning: 'Install via `sudo apt install unattended-upgrades` to automate Debian security patches.',
          },
        ],
      },
    ],
    comparisonRows: [
      {
        command: 'apt update',
        behavior: 'Refreshes mirror index files only',
        bestFor: 'Always run first',
        riskLevel: 'None (read-only cache sync)',
      },
      {
        command: 'apt upgrade',
        behavior: 'Upgrades packages; installs new deps; never removes packages',
        bestFor: 'Routine weekly maintenance',
        riskLevel: 'Low — safest upgrade path',
      },
      {
        command: 'apt full-upgrade',
        behavior: 'May remove conflicting packages to complete major transitions',
        bestFor: 'Kernel transitions or release upgrades',
        riskLevel: 'Medium — always review removals',
      },
      {
        command: 'apt upgrade -s',
        behavior: 'Simulates changes without modifying the system',
        bestFor: 'Testing updates on critical machines',
        riskLevel: 'None (dry run)',
      },
    ],
  },
  {
    id: 'cleanup',
    label: 'Clean Dependencies',
    title: 'Cleaning Up Unnecessary Dependencies & Cache',
    lead: 'Over time, Debian accumulates downloaded `.deb` installers in `/var/cache/apt/archives`, old Linux kernel versions, and libraries installed only as dependencies for apps you have already removed.',
    recommendedFrequency: 'Monthly (or after removing large apps)',
    estimatedTime: '2–4 minutes',
    keyTakeaway:
      'Always preview removals with `--dry-run` first. Keep your current kernel and one previous working kernel before deleting anything kernel-related.',
    goldenRule:
      'Never blindly copy a cleanup command that includes `-y` (auto-yes) when removing packages. Reviewing the exact list takes five seconds and prevents accidental desktop removal.',
    steps: [
      {
        id: 'cln-1',
        stepNumber: '01',
        title: 'Measure your current APT download cache',
        summary:
          'Check how much space cached `.deb` installation packages are occupying before deciding whether to clear them.',
        command: 'du -sh /var/cache/apt/archives',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'du -sh /var/cache/apt/archives',
        expectedOutput: `1.4G    /var/cache/apt/archives`,
        whyItMatters:
          'Debian saves downloaded packages so you can reinstall them offline. On smaller SSDs or virtual machines, this cache can quietly grow to several gigabytes.',
      },
      {
        id: 'cln-2',
        stepNumber: '02',
        title: 'Dry-run orphaned dependency cleanup',
        summary:
          'Ask APT which automatically installed libraries and old kernels are no longer needed by any software you intentionally installed.',
        command: 'sudo apt autoremove --dry-run',
        safety: 'safe',
        safetyLabel: 'Dry run',
        labCommand: 'sudo apt autoremove --dry-run',
        expectedOutput: `Reading package lists... Done
Building dependency tree... Done
The following packages will be REMOVED:
  libgdk-pixbuf-xlib-2.0-0 libqt5printsupport5 linux-image-6.1.0-25-amd64
0 upgraded, 0 newly installed, 3 to remove and 0 not upgraded.`,
        whyItMatters:
          'Simulating first confirms you are not accidentally removing a meta-package (like `gnome` or `kde-standard`) or a tool you still rely on.',
        warning:
          'If you notice a package you actually use in the removal list, run `sudo apt-mark manual <package-name>` to tell Debian to keep it permanently.',
      },
      {
        id: 'cln-3',
        stepNumber: '03',
        title: 'Remove unused dependencies safely',
        summary:
          'Once the dry-run list looks right, remove the orphaned packages. Add `--purge` only if you also want to wipe their leftover configuration files in `/etc`.',
        command: 'sudo apt autoremove',
        safety: 'caution',
        safetyLabel: 'Review list first',
        labCommand: 'sudo apt autoremove',
        expectedOutput: `The following packages will be REMOVED:
  libgdk-pixbuf-xlib-2.0-0 libqt5printsupport5 linux-image-6.1.0-25-amd64
After this operation, 412 MB disk space will be freed.
Do you want to continue? [Y/n] y
Removing linux-image-6.1.0-25-amd64 (6.1.106-3) ...
Generating grub configuration file ... done`,
        whyItMatters:
          'Removing old unused kernels shrinks `/boot` usage and prevents upgrade failures caused by a full boot partition.',
        flags: [
          {
            flag: '--purge',
            meaning: 'Also deletes system-wide configuration files left behind by those removed packages.',
          },
        ],
      },
      {
        id: 'cln-4',
        stepNumber: '04',
        title: 'Clear stale or all cached `.deb` archives',
        summary:
          'Use `autoclean` to delete only outdated package versions no longer available in Debian mirrors, or `clean` to empty the entire cache when reclaiming space.',
        command: 'sudo apt autoclean   # gentle (removes outdated only)\nsudo apt clean       # thorough (empties full cache)',
        safety: 'root',
        safetyLabel: 'Requires sudo',
        labCommand: 'sudo apt clean',
        expectedOutput: `Cache emptied. Reclaimed 1.4G from /var/cache/apt/archives.`,
        whyItMatters:
          'Both commands are completely safe and never remove installed programs. They only clear downloaded installer archives.',
      },
      {
        id: 'cln-5',
        stepNumber: '05',
        title: 'Audit leftover residual configuration files',
        summary:
          'When you uninstall a package with `apt remove`, Debian keeps its config files in case you reinstall later. Find those `rc` (removed, config remains) entries.',
        command: "dpkg -l | grep '^rc'",
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: "dpkg -l | grep '^rc'",
        expectedOutput: `rc  nginx-common    1.22.1-9    all    small, powerful, scalable web/proxy server - common files
rc  vlc-data        3.0.21-0    all    common data for VLC`,
        whyItMatters:
          'Cleaning residual configs keeps `/etc` tidy. Once verified, you can remove a single leftover config explicitly with `sudo dpkg --purge nginx-common`.',
      },
    ],
    comparisonRows: [
      {
        command: 'apt autoremove',
        behavior: 'Removes unneeded dependencies and old kernels',
        bestFor: 'Monthly dependency hygiene',
        riskLevel: 'Low if previewed with --dry-run',
      },
      {
        command: 'apt autoclean',
        behavior: 'Deletes only obsolete `.deb` files from cache',
        bestFor: 'Gentle routine cache trimming',
        riskLevel: 'None — keeps current installers',
      },
      {
        command: 'apt clean',
        behavior: 'Empties all cached `.deb` installer files',
        bestFor: 'Low disk space emergencies',
        riskLevel: 'None — re-downloads if needed',
      },
      {
        command: 'dpkg --purge <pkg>',
        behavior: 'Deletes leftover config files for removed packages',
        bestFor: 'Tidying `/etc` after uninstalls',
        riskLevel: 'Medium — deletes saved settings',
      },
    ],
  },
  {
    id: 'disk',
    label: 'Disk Space',
    title: 'Checking Disk Space, Inodes & Large Folders',
    lead: 'When a Debian computer slows down or refuses to save files, disk space is often the culprit. Learn how to move from a whole-disk overview down to the exact folder or log file taking up space.',
    recommendedFrequency: 'Monthly (or whenever usage > 80%)',
    estimatedTime: '2–5 minutes',
    keyTakeaway:
      'Start wide with `df -hT` to spot which partition is filling up, then zoom in with `du -h --max-depth=1` or the interactive `ncdu` browser.',
    goldenRule:
      'Never run `rm -rf` on a directory inside `/`, `/var`, `/usr`, or `/etc` just because it looks big. Always inspect what owns a directory before deleting anything.',
    steps: [
      {
        id: 'dsk-1',
        stepNumber: '01',
        title: 'Check overall partition usage with `df`',
        summary:
          'View every mounted filesystem’s total size, used space, available space, percentage full, and filesystem type in human-readable units (MB/GB).',
        command: 'df -hT',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'df -hT',
        expectedOutput: `Filesystem     Type      Size  Used Avail Use% Mounted on
/dev/nvme0n1p2 ext4       92G   54G   34G  62% /
/dev/nvme0n1p1 vfat      511M   38M  474M   8% /boot/efi
tmpfs          tmpfs     7.8G  2.1M  7.8G   1% /dev/shm`,
        whyItMatters:
          'Keeping `/` and `/boot` below 85% prevents failed package upgrades, database corruption, and login-screen freezes.',
        flags: [
          { flag: '-h', meaning: 'Human-readable sizes (K, M, G instead of 1K blocks).' },
          { flag: '-T', meaning: 'Displays the filesystem type (`ext4`, `btrfs`, `vfat`, `tmpfs`).' },
        ],
      },
      {
        id: 'dsk-2',
        stepNumber: '02',
        title: 'Check inode availability (hidden "disk full" cause)',
        summary:
          'A partition can report 0% free space even with gigabytes left if millions of tiny files exhaust its inode table. Check inode usage quickly.',
        command: 'df -ih',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'df -ih',
        expectedOutput: `Filesystem     Inodes IUsed IFree IUse% Mounted on
/dev/nvme0n1p2   5.9M  412K  5.5M    7% /
/dev/nvme0n1p1      0     0     0     - /boot/efi`,
        whyItMatters:
          'If `IUse%` reaches 100% while `Use%` looks low, look for runaway cache directories, mail queues, or temporary session files.',
      },
      {
        id: 'dsk-3',
        stepNumber: '03',
        title: 'List drives and mount points with `lsblk`',
        summary:
          'Inspect physical disks, partitions, sizes, UUIDs, and where each drive is currently mounted—helpful when adding USB drives or secondary SSDs.',
        command: 'lsblk -f',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'lsblk -f',
        expectedOutput: `NAME        FSTYPE FSVER LABEL UUID                                 FSAVAIL FSUSE% MOUNTPOINTS
nvme0n1
├─nvme0n1p1 vfat   FAT32       A41C-92F0                             474M     8% /boot/efi
├─nvme0n1p2 ext4   1.0         8b2e3c10-91a4-4f2d-a9b0-2c1e6e7d4012   34G    59% /
└─nvme0n1p3 swap   1           55f1a9c2-74e8-4012-90ab-8f12c9a0e311                [SWAP]`,
        whyItMatters:
          'Confirms which physical drive corresponds to `/` before you format, partition, or configure `/etc/fstab`.',
      },
      {
        id: 'dsk-4',
        stepNumber: '04',
        title: 'Pinpoint the largest folders cleanly',
        summary:
          'Summarize the immediate subdirectories inside `/var` (or `/home` or `/`) sorted from largest to smallest so the biggest consumer jumps to the top.',
        command: 'sudo du -h --max-depth=1 /var 2>/dev/null | sort -hr',
        safety: 'safe',
        safetyLabel: 'Read-only (uses sudo)',
        labCommand: 'du -h --max-depth=1 /var',
        expectedOutput: `4.8G    /var
2.1G    /var/log
1.4G    /var/cache
1.1G    /var/lib
120M    /var/backups`,
        whyItMatters:
          'Inside `/var`, `/var/log` and `/var/cache` are almost always the safest and fastest places to reclaim space.',
        flags: [
          {
            flag: '--max-depth=1',
            meaning: 'Stops at one folder level so the terminal is not flooded with thousands of lines.',
          },
          {
            flag: 'sort -hr',
            meaning: 'Sorts human-readable sizes (`G`, `M`, `K`) in reverse (largest first).',
          },
        ],
      },
      {
        id: 'dsk-5',
        stepNumber: '05',
        title: 'Find huge files & trim systemd journal logs',
        summary:
          'Locate individual files over 500 MB in your home directory, or inspect and cap the systemd journal if `/var/log/journal` has grown large.',
        command: 'find ~ -type f -size +500M -exec ls -lh {} +\njournalctl --disk-usage\nsudo journalctl --vacuum-size=500M',
        safety: 'caution',
        safetyLabel: 'Review before vacuuming',
        labCommand: 'journalctl --disk-usage',
        expectedOutput: `Archived and active journals take up 1.6G in the file system.`,
        whyItMatters:
          'Tip for beginners: install `sudo apt install ncdu` to get an interactive arrow-key disk usage explorer right inside your terminal.',
        warning:
          'To cap journal growth permanently, edit `/etc/systemd/journald.conf` and set `SystemMaxUse=500M`, then run `sudo systemctl restart systemd-journald`.',
      },
    ],
  },
  {
    id: 'logs',
    label: 'System Logs',
    title: 'Viewing & Understanding Debian System Logs',
    lead: 'Modern Debian uses `systemd-journald` for structured system logs, supplemented by plain-text APT and dpkg histories. Learning five `journalctl` flags covers 90% of real-world debugging.',
    recommendedFrequency: 'Whenever an error occurs (quick check monthly)',
    estimatedTime: '2–6 minutes',
    keyTakeaway:
      'Filter logs by boot (`-b`), priority (`-p err`), or service (`-u ssh`) instead of scrolling through tens of thousands of harmless informational lines.',
    goldenRule:
      'You rarely need to open `/var/log` manually on Debian 12+. `journalctl` lets you slice logs by time, severity, and exact service in one command.',
    steps: [
      {
        id: 'log-1',
        stepNumber: '01',
        title: 'Check failed services at a glance',
        summary:
          'Start every troubleshooting session by asking systemd whether any background service has crashed or failed to start.',
        command: 'systemctl --failed',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'systemctl --failed',
        expectedOutput: `  UNIT                  LOAD   ACTIVE SUB    DESCRIPTION
● apache2.service       loaded failed failed The Apache HTTP Server

LOAD   = Reflects whether the unit definition was properly loaded.
ACTIVE = The high-level unit activation state, i.e. generalization of SUB.
1 loaded units listed.`,
        whyItMatters:
          'Gives you the exact unit name (`apache2.service`) so you can jump straight to its error log instead of guessing.',
      },
      {
        id: 'log-2',
        stepNumber: '02',
        title: 'Show only errors from the current boot',
        summary:
          'Filter out routine boot chatter and inspect warnings and errors generated since your last restart.',
        command: 'sudo journalctl -p err -b',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'journalctl -p err -b',
        expectedOutput: `Dec 27 14:12:08 debian kernel: bluetooth hci0: firmware file missing
Dec 27 14:12:19 debian apache2[1042]: AH00558: Could not reliably determine server name
Dec 27 14:12:19 debian systemd[1]: Failed to start apache2.service - The Apache HTTP Server.`,
        whyItMatters:
          'Reduces hours of scrolling to a few readable lines showing real problems from this boot session.',
        flags: [
          {
            flag: '-p err',
            meaning: 'Priority level error (also accepts `warning`, `crit`, or ranges like `err..emerg`).',
          },
          {
            flag: '-b',
            meaning: 'Current boot only. Use `-b -1` to inspect the previous boot after a sudden crash or reboot.',
          },
        ],
      },
      {
        id: 'log-3',
        stepNumber: '03',
        title: 'Inspect logs for one specific service',
        summary:
          'Read the latest 25 log lines for a service like `ssh`, `NetworkManager`, or `cron`, or watch new events arrive in real time.',
        command: 'sudo journalctl -u ssh -n 25 --no-pager\nsudo journalctl -u ssh -f   # follow live (Ctrl+C to exit)',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'journalctl -u ssh -n 10',
        expectedOutput: `Dec 27 15:40:02 debian sshd[812]: Server listening on 0.0.0.0 port 22.
Dec 27 15:52:14 debian sshd[1924]: Accepted publickey for learner from 192.168.1.18 port 53210 ssh2
Dec 27 16:04:41 debian sshd[2018]: Disconnected from user learner 192.168.1.18 port 53210`,
        whyItMatters:
          'Using `-f` (follow) in one terminal while restarting a service or plugging in hardware in another shows the exact moment an issue triggers.',
      },
      {
        id: 'log-4',
        stepNumber: '04',
        title: 'Jump to the latest events with explanations',
        summary:
          'Jump straight to the end of the system journal (`-e`) with helpful catalog explanations (`-x`) when something just failed moments ago.',
        command: 'sudo journalctl -xe --since "1 hour ago"',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'journalctl -xe',
        expectedOutput: `Dec 27 16:28:11 debian sudo[2341]: learner : TTY=pts/0 ; USER=root ; COMMAND=/usr/bin/apt update
Dec 27 16:29:04 debian systemd[1]: Starting apt-daily.service - Daily apt download activities...`,
        whyItMatters:
          'Combine `--since` with natural dates like `"today"`, `"yesterday"`, or `"2026-12-27 09:00"` for fast incident timelines.',
      },
      {
        id: 'log-5',
        stepNumber: '05',
        title: 'Read package history and hardware logs',
        summary:
          'APT records every install, upgrade, and removal in a plain text file—perfect when you want to see what changed yesterday before something broke.',
        command: 'tail -n 30 /var/log/apt/history.log\nsudo dmesg -T --level=err,warn',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'tail -n 15 /var/log/apt/history.log',
        expectedOutput: `Start-Date: 2026-12-27  09:14:22
Commandline: apt upgrade
Requested-By: learner (1000)
Upgrade: curl:amd64 (7.88.1-10+deb12u7, 7.88.1-10+deb12u8), openssl:amd64 (3.0.14-1~deb12u2, 3.0.15-1~deb12u1)
End-Date: 2026-12-27  09:14:38`,
        whyItMatters:
          '`/var/log/apt/history.log` lets you roll back mental guesswork immediately by showing exact timestamps and package versions. `dmesg -T` shows human-readable kernel/hardware warnings.',
      },
    ],
  },
];

export const MAINTENANCE_CADENCE: CadenceItem[] = [
  {
    frequency: 'Weekly',
    task: 'Sync package lists and apply safe upgrades',
    command: 'sudo apt update && sudo apt upgrade',
    duration: '3–5 min',
    notes: 'Check if `/var/run/reboot-required` exists afterward and reboot at a convenient time.',
  },
  {
    frequency: 'Weekly',
    task: 'Check failed services & recent critical errors',
    command: 'systemctl --failed && sudo journalctl -p err -b',
    duration: '1 min',
    notes: 'Catches silently crashed services or recurring hardware warnings early.',
  },
  {
    frequency: 'Monthly',
    task: 'Preview and remove unused dependencies',
    command: 'sudo apt autoremove --dry-run && sudo apt autoclean',
    duration: '2 min',
    notes: 'Removes obsolete `.deb` archives and retired kernels once you review the list.',
  },
  {
    frequency: 'Monthly',
    task: 'Verify disk space, inodes, and journal size',
    command: 'df -hT && df -ih && journalctl --disk-usage',
    duration: '1 min',
    notes: 'Act before any partition crosses 85% full.',
  },
  {
    frequency: 'Quarterly',
    task: 'Inspect leftover package configs & large files',
    command: "dpkg -l | grep '^rc' && sudo du -h --max-depth=1 /var | sort -hr",
    duration: '5 min',
    notes: 'Confirm backups are running and test restoring one file to be certain.',
  },
];

export const COMMAND_CATEGORIES: CommandCategory[] = [
  'All',
  'Navigation',
  'Files',
  'Packages',
  'Disk & Storage',
  'Logs & Services',
  'Permissions',
  'Help & System',
];

export const TERMINAL_COMMANDS: TerminalCommandItem[] = [
  {
    id: 'cmd-pwd',
    command: 'pwd',
    category: 'Navigation',
    title: 'Print working directory',
    description: 'Shows the exact full path of the folder you are currently inside.',
    example: 'pwd',
    outputPreview: '/home/learner/documents',
    safety: 'safe',
    tip: 'Whenever you feel lost in the terminal, run `pwd` before moving or deleting anything.',
    labCommand: 'pwd',
  },
  {
    id: 'cmd-ls',
    command: 'ls -lah',
    category: 'Navigation',
    title: 'List files with details & hidden dotfiles',
    description: 'Displays all files including hidden ones (starting with `.`), permissions, owners, and human-readable file sizes.',
    example: 'ls -lah ~',
    outputPreview: `drwxr-xr-x 1 learner learner 4.0K Dec 27 16:00 .
-rw-r--r-- 1 learner learner 3.5K Dec 10 08:12 .bashrc
drwxr-xr-x 1 learner learner 4.0K Dec 26 19:22 notes`,
    safety: 'safe',
    tip: 'On Debian, `ll` is often not defined by default—use `ls -la` or create an alias in `~/.bashrc`.',
    labCommand: 'ls -la',
  },
  {
    id: 'cmd-cd',
    command: 'cd <dir>',
    category: 'Navigation',
    title: 'Change directory',
    description: 'Moves you into another folder. Use `cd ..` to go up one level, `cd ~` (or plain `cd`) to return home, and `cd -` to jump back.',
    example: 'cd /var/log',
    outputPreview: 'learner@debian:/var/log$',
    safety: 'safe',
    tip: 'Press the Tab key after typing the first 2–3 letters of a folder name to auto-complete it without typos.',
    labCommand: 'cd /var/log',
  },
  {
    id: 'cmd-cp',
    command: 'cp -iv <src> <dst>',
    category: 'Files',
    title: 'Copy files safely with confirmation',
    description: 'Copies a file or folder (`-r` for directories). Adding `-i` prompts before overwriting an existing destination.',
    example: 'cp -iv notes.txt notes.backup.txt',
    outputPreview: "'notes.txt' -> 'notes.backup.txt'",
    safety: 'safe',
    tip: 'Always pass `-r` (recursive) when copying folders, e.g., `cp -r ~/docs ~/docs-bak`.',
  },
  {
    id: 'cmd-mv',
    command: 'mv -i <src> <dst>',
    category: 'Files',
    title: 'Move or rename files',
    description: 'Moves a file into another directory or renames it in place. `-i` asks before overwriting.',
    example: 'mv -i draft.md final.md',
    outputPreview: 'renamed draft.md to final.md',
    safety: 'caution',
    tip: 'Unlike deleting, moving within the same drive is instantaneous because only the path pointer changes.',
  },
  {
    id: 'cmd-less',
    command: 'less <file>',
    category: 'Files',
    title: 'Read long files one page at a time',
    description: 'Opens text files or logs safely without editing them. Use arrow keys to scroll, `/` to search, and `q` to quit.',
    example: 'less /etc/apt/sources.list',
    outputPreview: `deb http://deb.debian.org/debian bookworm main non-free-firmware
deb http://security.debian.org/debian-security bookworm-security main non-free-firmware`,
    safety: 'safe',
    tip: 'Prefer `less` over `cat` for large files so your terminal scrollback stays clean.',
  },
  {
    id: 'cmd-grep',
    command: 'grep -rin "text" <path>',
    category: 'Files',
    title: 'Search text inside files',
    description: 'Finds matching lines recursively (`-r`), ignoring uppercase/lowercase (`-i`), with line numbers (`-n`).',
    example: 'grep -rn "bookworm" /etc/apt/',
    outputPreview: '/etc/apt/sources.list:1:deb http://deb.debian.org/debian bookworm main',
    safety: 'safe',
    tip: 'Pipe any command into grep to filter output quickly, e.g., `dpkg -l | grep curl`.',
  },
  {
    id: 'cmd-apt-search',
    command: 'apt search <keyword>',
    category: 'Packages',
    title: 'Search official Debian packages',
    description: 'Queries your local package index for matching applications, utilities, and libraries without requiring sudo.',
    example: 'apt search ncdu',
    outputPreview: 'ncdu/stable 1.18-0.2 amd64\n  ncurses disk usage viewer',
    safety: 'safe',
    tip: 'Follow up with `apt show <package>` to read its description, size, and homepage before installing.',
  },
  {
    id: 'cmd-apt-install',
    command: 'sudo apt install <package>',
    category: 'Packages',
    title: 'Install a Debian package',
    description: 'Downloads the package and its required dependencies from Debian repositories and configures them automatically.',
    example: 'sudo apt install htop ncdu',
    outputPreview: 'Setting up htop (3.2.2-2) ...\nSetting up ncdu (1.18-0.2) ...',
    safety: 'root',
    tip: 'You can install several packages in one command by separating their names with spaces.',
  },
  {
    id: 'cmd-apt-upgrade',
    command: 'sudo apt update && sudo apt upgrade',
    category: 'Packages',
    title: 'Refresh index and apply updates',
    description: 'The classic two-step Debian maintenance sequence: sync mirrors first, then safely upgrade installed packages.',
    example: 'sudo apt update && sudo apt upgrade',
    outputPreview: '14 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.',
    safety: 'root',
    tip: 'Using `&&` ensures `apt upgrade` only runs if `apt update` succeeded without errors.',
    labCommand: 'sudo apt update',
  },
  {
    id: 'cmd-apt-autoremove',
    command: 'sudo apt autoremove --dry-run',
    category: 'Packages',
    title: 'Preview unneeded dependencies',
    description: 'Lists orphaned libraries and old Linux kernels safe to remove without actually deleting them yet.',
    example: 'sudo apt autoremove --dry-run',
    outputPreview: '0 upgraded, 0 newly installed, 3 to remove and 0 not upgraded.',
    safety: 'safe',
    tip: 'Remove `--dry-run` only after reviewing the exact list printed in your terminal.',
    labCommand: 'sudo apt autoremove --dry-run',
  },
  {
    id: 'cmd-df',
    command: 'df -hT',
    category: 'Disk & Storage',
    title: 'Show disk space & filesystem types',
    description: 'Displays total size, used space, free space, percentage full, and filesystem format for all mounted partitions.',
    example: 'df -hT',
    outputPreview: '/dev/nvme0n1p2 ext4  92G  54G  34G  62% /',
    safety: 'safe',
    tip: 'Pair with `df -ih` if a drive claims to be full while showing free gigabytes.',
    labCommand: 'df -hT',
  },
  {
    id: 'cmd-du',
    command: 'du -h --max-depth=1',
    category: 'Disk & Storage',
    title: 'Measure folder sizes in current path',
    description: 'Tallies disk usage for every immediate subfolder so you can track down what grew unexpectedly.',
    example: 'sudo du -h --max-depth=1 /var | sort -hr',
    outputPreview: '4.8G\t/var\n2.1G\t/var/log\n1.4G\t/var/cache',
    safety: 'safe',
    tip: 'Use `sudo` when scanning system directories like `/var` so permission errors do not skew totals.',
    labCommand: 'du -h --max-depth=1 /var',
  },
  {
    id: 'cmd-lsblk',
    command: 'lsblk -f',
    category: 'Disk & Storage',
    title: 'List disks, partitions & UUIDs',
    description: 'Prints a clean tree of every physical storage device, partition label, filesystem, and mount point.',
    example: 'lsblk -f',
    outputPreview: 'nvme0n1p2 ext4  1.0  8b2e3c10...  34G  59% /',
    safety: 'safe',
    tip: 'Essential before formatting a USB stick—double-check the drive size and mount point.',
    labCommand: 'lsblk -f',
  },
  {
    id: 'cmd-journalctl',
    command: 'journalctl -p err -b',
    category: 'Logs & Services',
    title: 'View errors from current boot',
    description: 'Filters the systemd journal down to error-priority entries recorded since the computer last started.',
    example: 'sudo journalctl -p err -b',
    outputPreview: 'Dec 27 14:12:19 debian systemd[1]: Failed to start apache2.service.',
    safety: 'safe',
    tip: 'Add `-b -1` to inspect logs from the previous boot after an unexpected crash.',
    labCommand: 'journalctl -p err -b',
  },
  {
    id: 'cmd-systemctl',
    command: 'systemctl status <service>',
    category: 'Logs & Services',
    title: 'Check a background service',
    description: 'Shows whether a service is active, enabled at boot, how long it has been running, and its last few log lines.',
    example: 'systemctl --failed',
    outputPreview: '● apache2.service loaded failed failed The Apache HTTP Server',
    safety: 'safe',
    tip: 'To inspect every failed unit at once, run `systemctl --failed`.',
    labCommand: 'systemctl --failed',
  },
  {
    id: 'cmd-chmod',
    command: 'chmod +x <script.sh>',
    category: 'Permissions',
    title: 'Make a file executable',
    description: 'Adds execute permission so you can run a shell script directly using `./script.sh`.',
    example: 'chmod +x backup.sh && ./backup.sh',
    outputPreview: '-rwxr-xr-x 1 learner learner 418 Dec 27 16:12 backup.sh',
    safety: 'caution',
    tip: 'Avoid using `chmod -R 777`. Always grant only the minimum permission required.',
  },
  {
    id: 'cmd-sudo',
    command: 'sudo <command>',
    category: 'Permissions',
    title: 'Run a single command as administrator',
    description: 'Temporarily elevates privileges for one specific command while keeping your normal user account protected.',
    example: 'sudo apt update',
    outputPreview: '[sudo] password for learner:',
    safety: 'root',
    tip: 'When typing your password in Linux terminals, no dots or stars appear—that is intentional security behavior.',
  },
  {
    id: 'cmd-man',
    command: 'man <command>',
    category: 'Help & System',
    title: 'Read the built-in manual page',
    description: 'Opens offline official documentation explaining every flag and option for almost any Debian command.',
    example: 'man apt',
    outputPreview: 'APT(8) — command-line interface for Debian package management',
    safety: 'safe',
    tip: 'For a short one-screen summary instead of a full manual, try `<command> --help`.',
    labCommand: 'man apt',
  },
  {
    id: 'cmd-free',
    command: 'free -h',
    category: 'Help & System',
    title: 'Check memory (RAM) & swap usage',
    description: 'Reports total, used, free, cached, and available RAM plus swap space in human-readable gigabytes.',
    example: 'free -h',
    outputPreview: 'Mem:  15Gi  4.2Gi  6.8Gi  420Mi  4.5Gi  10Gi',
    safety: 'safe',
    tip: 'Look at the **available** column—not **free**—because Linux wisely uses spare RAM for disk caching.',
    labCommand: 'free -h',
  },
];

export const RECOVERY_SCENARIOS: RecoveryScenario[] = [
  {
    id: 'rec-broken',
    symptom: 'Interrupted upgrade or "broken packages" error',
    likelyCause: 'An `apt upgrade` stopped mid-way due to a power cut, closed SSH session, or full disk.',
    safeFixSteps: [
      {
        instruction: 'Finish configuring any unpacked packages that were interrupted.',
        command: 'sudo dpkg --configure -a',
      },
      {
        instruction: 'Ask APT to resolve missing or broken dependencies cleanly.',
        command: 'sudo apt --fix-broken install',
      },
      {
        instruction: 'Re-run your package index sync to confirm a clean state.',
        command: 'sudo apt update',
      },
    ],
    avoidThis: 'Do not use `dpkg --force-all` unless a Debian maintainer explicitly tells you to.',
  },
  {
    id: 'rec-lock',
    symptom: '"Could not get lock /var/lib/dpkg/lock-frontend"',
    likelyCause: 'Another updater (such as `unattended-upgrades`, Synaptic, or GNOME Software) is actively running.',
    safeFixSteps: [
      {
        instruction: 'Wait 30–60 seconds and check which process holds the lock.',
        command: 'ps aux | grep -E "apt|dpkg"',
      },
      {
        instruction: 'Allow automatic updates to finish normally, then retry your command.',
        command: 'sudo apt update',
      },
      {
        instruction: 'Only if zero apt/dpkg processes exist after a reboot, clear stale lock files and reconfigure.',
        command: 'sudo dpkg --configure -a',
      },
    ],
    avoidThis: 'Never delete `/var/lib/dpkg/lock-frontend` while a background upgrade is still writing files.',
  },
  {
    id: 'rec-full',
    symptom: 'Disk at 100% — "No space left on device"',
    likelyCause: 'Oversized APT cache, runaway systemd journal logs, or accumulated old kernels filled `/` or `/boot`.',
    safeFixSteps: [
      {
        instruction: 'Empty the safe APT download cache immediately (never removes installed apps).',
        command: 'sudo apt clean',
      },
      {
        instruction: 'Trim older archived systemd journal logs down to 200 MB.',
        command: 'sudo journalctl --vacuum-size=200M',
      },
      {
        instruction: 'Re-check free space and remove unused old kernels safely.',
        command: 'df -hT && sudo apt autoremove',
      },
    ],
    avoidThis: 'Never run `rm -rf /var/log/*` — deleting active log files can prevent services from restarting properly.',
  },
];

export const INITIAL_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-1',
    group: 'Before You Start',
    label: 'Confirm Debian release version and codename',
    command: 'cat /etc/debian_version',
    detail: 'Verify whether you are on Debian 12 (bookworm), 13 (trixie), or another release.',
  },
  {
    id: 'chk-2',
    group: 'Before You Start',
    label: 'Check free disk space before upgrading',
    command: 'df -hT',
    detail: 'Make sure `/` and `/boot` have comfortable headroom (ideally 15%+ free).',
  },
  {
    id: 'chk-3',
    group: 'Updates & Packages',
    label: 'Refresh package index from Debian mirrors',
    command: 'sudo apt update',
    detail: 'Sync available security and maintenance updates locally.',
  },
  {
    id: 'chk-4',
    group: 'Updates & Packages',
    label: 'Review upgradable packages list',
    command: 'apt list --upgradable',
    detail: 'Check for kernel, database, or desktop environment updates.',
  },
  {
    id: 'chk-5',
    group: 'Updates & Packages',
    label: 'Run safe routine upgrade and read the prompt',
    command: 'sudo apt upgrade',
    detail: 'Confirm `0 to remove` before pressing Y.',
  },
  {
    id: 'chk-6',
    group: 'Updates & Packages',
    label: 'Check if a system restart is pending',
    command: 'ls /var/run/reboot-required',
    detail: 'Schedule a quick reboot if a new Linux kernel or glibc was installed.',
  },
  {
    id: 'chk-7',
    group: 'Cleanup',
    label: 'Preview unused dependencies & old kernels',
    command: 'sudo apt autoremove --dry-run',
    detail: 'Verify nothing you actively use is marked for removal.',
  },
  {
    id: 'chk-8',
    group: 'Cleanup',
    label: 'Clear obsolete cached .deb installers',
    command: 'sudo apt autoclean',
    detail: 'Frees old mirror downloads while keeping current installers.',
  },
  {
    id: 'chk-9',
    group: 'Cleanup',
    label: 'Check for residual removed-package configs',
    command: "dpkg -l | grep '^rc'",
    detail: 'Audit leftover settings files in `/etc`.',
  },
  {
    id: 'chk-10',
    group: 'Disk & Logs',
    label: 'Verify inode usage is healthy',
    command: 'df -ih',
    detail: 'Confirms no directory filled up with millions of tiny files.',
  },
  {
    id: 'chk-11',
    group: 'Disk & Logs',
    label: 'Review systemd journal size',
    command: 'journalctl --disk-usage',
    detail: 'Vacuum only if archived logs exceed your preferred cap (e.g., 500M).',
  },
  {
    id: 'chk-12',
    group: 'Disk & Logs',
    label: 'Inspect failed services and current-boot errors',
    command: 'systemctl --failed && sudo journalctl -p err -b',
    detail: 'Catch quiet crashes or configuration warnings right away.',
  },
];

export const MAINTENANCE_SCRIPT = `#!/usr/bin/env bash
# Safe routine Debian maintenance script
# Always review output before confirming removals.
set -euo pipefail

echo "==> 1. Checking Debian version & disk space"
cat /etc/debian_version
df -hT /

echo "==> 2. Refreshing package lists"
sudo apt update

echo "==> 3. Previewing & applying safe upgrades"
apt list --upgradable
sudo apt upgrade

echo "==> 4. Checking unused dependencies (dry-run only)"
sudo apt autoremove --dry-run

echo "==> 5. Cleaning obsolete package archives"
sudo apt autoclean

echo "==> 6. Checking journal size & failed services"
journalctl --disk-usage
systemctl --failed || true

if [ -f /var/run/reboot-required ]; then
  echo "==> Notice: A system reboot is recommended."
  cat /var/run/reboot-required
else
  echo "==> Complete. No reboot required."
fi
`;
