import type { MaintenancePillar } from './debianGuideData';

export type DebianEnvironment = 'desktop' | 'server';

export interface EnvironmentTip {
  desktop: string;
  server: string;
}

export const PILLAR_ENVIRONMENT_TIPS: Record<string, EnvironmentTip> = {
  updates: {
    desktop:
      'Close web browsers before applying big Firefox/Chromium updates, and keep your laptop plugged in during kernel upgrades. GUI updaters like GNOME Software use the same APT database underneath.',
    server:
      'Start a `tmux` or `screen` session before upgrading over SSH so a dropped Wi-Fi connection cannot leave packages half-configured. Always inspect service restarts (`curl`, `nginx`, `postgresql`) right after upgrading.',
  },
  cleanup: {
    desktop:
      'Watch closely for desktop meta-packages like `gnome`, `kde-standard`, or `xfce4` inside `autoremove` previews. If removing one tiny app tries to pull out the whole desktop, press `n` immediately.',
    server:
      'On small VPS disks (20–40 GB), keeping `/boot` clean of old kernels and trimming `/var/cache/apt/archives` monthly prevents out-of-space upgrade failures.',
  },
  disk: {
    desktop:
      'Large Downloads folders, Flatpak runtimes (`flatpak uninstall --unused`), and browser caches often eclipse `/var`. Run `ncdu ~` alongside checking `/var`.',
    server:
      'Watch `/var/log`, container volumes, and database directories first. Set an alert or weekly cron check before `/` passes 80% used.',
  },
  logs: {
    desktop:
      'Use `journalctl -b -1 -p err` right after a graphics freeze or sudden shutdown to see what failed during the previous session.',
    server:
      'Combine `systemctl --failed` with `sudo journalctl -u ssh --since "today"` and `sudo journalctl -u nginx -n 50` to catch failed logins, crashes, and restart loops quickly.',
  },
  'release-upgrade': {
    desktop:
      'Save a copy of `/home` to an external drive and note any third-party apps (Flatpaks, AppImages) before upgrading Debian 12 to 13. Run the upgrade inside a full-screen console (`Ctrl+Alt+F3`) if possible.',
    server:
      'Take a provider snapshot or full backup before editing `sources.list`, enable a temporary fallback SSH port if recommended in the Debian Release Notes, and always run inside `tmux`.',
  },
  'backup-ufw': {
    desktop:
      'Back up `/home` weekly to an external USB drive or NAS. On a laptop that connects to café or hotel Wi-Fi, UFW with default-deny incoming gives effortless baseline protection.',
    server:
      'NEVER run `sudo ufw enable` until you have allowed your SSH port first (`sudo ufw allow OpenSSH`). Test opening a second SSH tab before closing your current session.',
  },
  'smb-sharing': {
    desktop:
      'Connect from GNOME Files (Nautilus) or Dolphin using `smb://server-ip/Commerce`. You can test share visibility from a Debian desktop using `smbclient -L //server-ip -U <user>`.',
    server:
      'Never open TCP port `445` to `Anywhere` on the public internet. Scope every UFW Samba rule strictly to your office LAN or department VLAN subnet (for example, `10.20.20.0/24` for Commerce).',
  },
};

export interface ExtendedPillar extends Omit<MaintenancePillar, 'id'> {
  id:
    | 'updates'
    | 'cleanup'
    | 'disk'
    | 'logs'
    | 'release-upgrade'
    | 'backup-ufw'
    | 'smb-sharing';
}

export const EXTRA_MAINTENANCE_PILLARS: ExtendedPillar[] = [
  {
    id: 'release-upgrade',
    label: '12 → 13 Upgrade',
    title: 'Debian 12 (bookworm) to 13 (trixie) Upgrade Walkthrough',
    lead: 'Major Debian release upgrades are remarkably reliable when done in sequence: back up first, fully update Debian 12, update your APT sources, upgrade in two careful stages, then reboot and prune obsolete packages.',
    recommendedFrequency: 'Every ~2 years (major release)',
    estimatedTime: '25–60 minutes',
    keyTakeaway:
      'Always perform major release upgrades in two commands: first `apt upgrade --without-new-pkgs`, then `apt full-upgrade`. That minimizes dependency conflicts and makes errors easy to spot.',
    goldenRule:
      'Do not skip Debian versions (never jump 11 → 13 directly), and never start a major upgrade without a verified backup or snapshot.',
    steps: [
      {
        id: 'rel-1',
        stepNumber: '01',
        title: 'Fully update your current Debian 12 system',
        summary:
          'Bring every Debian 12 (bookworm) package up to its latest point release before touching repository sources.',
        command: 'sudo apt update && sudo apt upgrade && sudo apt full-upgrade\ncat /etc/debian_version',
        safety: 'root',
        safetyLabel: 'Requires sudo',
        labCommand: 'cat /etc/debian_version',
        expectedOutput: `12.9
All packages are up to date.`,
        whyItMatters:
          'Starting from a fully patched Debian 12 avoids edge-case bugs in `apt`, `dpkg`, and systemd that older point releases had.',
      },
      {
        id: 'rel-2',
        stepNumber: '02',
        title: 'Check for held packages and non-Debian repos',
        summary:
          'Packages pinned with `apt-mark hold` or third-party repositories in `/etc/apt/sources.list.d/` can stall the upgrade resolver.',
        command: 'apt-mark showhold\nls -la /etc/apt/sources.list.d/',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'apt-mark showhold',
        expectedOutput: `(empty output means no packages are held back)`,
        whyItMatters:
          'Temporarily disabling third-party repositories during the OS jump keeps the upgrade purely official and predictable.',
        warning:
          'Make sure you also have at least 5–8 GB of free disk space (`df -hT`) before starting a major release upgrade.',
      },
      {
        id: 'rel-3',
        stepNumber: '03',
        title: 'Back up sources and switch bookworm → trixie',
        summary:
          'Save a backup copy of `/etc/apt/sources.list`, then replace `bookworm` with `trixie`. Verify every line cleanly before running `apt update`.',
        command:
          'sudo cp /etc/apt/sources.list /etc/apt/sources.list.bookworm.bak\nsudo sed -i "s/bookworm/trixie/g" /etc/apt/sources.list\nsudo apt update',
        safety: 'caution',
        safetyLabel: 'Review file before updating',
        expectedOutput: `Hit:1 http://deb.debian.org/debian trixie InRelease
Get:2 http://security.debian.org/debian-security trixie-security InRelease
Reading package lists... Done`,
        whyItMatters:
          'Keeping a `.bak` copy lets you compare or revert your repository list in seconds if there is a typo.',
      },
      {
        id: 'rel-4',
        stepNumber: '04',
        title: 'Run the two-stage upgrade carefully',
        summary:
          'Upgrade existing packages without installing new ones first, then run `full-upgrade` to transition the kernel, systemd, and libraries.',
        command: 'sudo apt upgrade --without-new-pkgs\nsudo apt full-upgrade',
        safety: 'caution',
        safetyLabel: 'Read removal list carefully',
        labCommand: 'sudo apt upgrade --without-new-pkgs',
        expectedOutput: `Stage 1: Minimal system upgrade complete.
Stage 2: Review packages to be removed/installed before confirming [Y/n].`,
        whyItMatters:
          'When prompted about modified config files in `/etc`, read the diff (`D`) before choosing whether to keep your local edits (`N`, default) or install the package maintainer’s version (`Y`).',
      },
      {
        id: 'rel-5',
        stepNumber: '05',
        title: 'Reboot, verify Debian 13, and clean up',
        summary:
          'Restart into the new kernel, verify your release version, and preview leftover packages before pruning.',
        command: 'sudo reboot\n# After reboot:\ncat /etc/debian_version\nsudo apt autoremove --dry-run',
        safety: 'safe',
        safetyLabel: 'Verify after reboot',
        labCommand: 'sudo apt autoremove --dry-run',
        expectedOutput: `13.0
0 upgraded, 0 newly installed, ...`,
        whyItMatters:
          'Always verify critical apps and network access *after* rebooting before running `autoremove` or `modernize-sources`.',
      },
    ],
    comparisonRows: [
      {
        command: 'apt upgrade --without-new-pkgs',
        behavior: 'Stage 1: upgrades packages without adding or removing anything',
        bestFor: 'Minimal safe start to a release jump',
        riskLevel: 'Low',
      },
      {
        command: 'apt full-upgrade',
        behavior: 'Stage 2: installs new transitions & removes obsolete packages',
        bestFor: 'Completing the Debian 12 → 13 switch',
        riskLevel: 'Medium — read removals first',
      },
      {
        command: 'apt-mark showhold',
        behavior: 'Lists manually pinned packages',
        bestFor: 'Pre-upgrade blocker check',
        riskLevel: 'None (read-only)',
      },
    ],
  },
  {
    id: 'backup-ufw',
    label: 'Backup & Firewall',
    title: 'Beginner Backup Workflow & UFW Firewall Setup',
    lead: 'Good maintenance includes protecting your files before mistakes happen and closing unneeded network ports. Debian ships `rsync` and `tar` for reliable backups, and `ufw` makes firewall rules readable for beginners.',
    recommendedFrequency: 'Weekly backups · Review firewall after new apps',
    estimatedTime: '5–10 minutes',
    keyTakeaway:
      'Practice restoring one file from your backup at least once. On any remote machine, always allow SSH *before* enabling UFW.',
    goldenRule:
      'Use the dry-run flag (`rsync -avh --dry-run`) whenever syncing folders with `--delete` so you never accidentally wipe destination files.',
    steps: [
      {
        id: 'sec-1',
        stepNumber: '01',
        title: 'Preview a fast incremental backup with rsync',
        summary:
          '`rsync` copies only new or changed files, making weekly backups fast. Start with `--dry-run` to see what will be copied without touching anything.',
        command: 'rsync -avh --dry-run ~/documents/ /mnt/backup/documents/',
        safety: 'safe',
        safetyLabel: 'Dry run',
        expectedOutput: `sending incremental file list
notes.txt
projects/debian-checklist.md
sent 1.42K bytes  received 28 bytes  total size is 48.6M (DRY RUN)`,
        whyItMatters:
          'Trailing slashes matter in `rsync`. Putting `/` on `~/documents/` copies the *contents* into `/mnt/backup/documents/` instead of nesting another folder.',
        flags: [
          { flag: '-a', meaning: 'Archive mode: preserves permissions, timestamps, and subfolders.' },
          { flag: '-v / -h', meaning: 'Verbose file list with human-readable byte sizes.' },
          { flag: '--dry-run', meaning: 'Prints what would copy without changing a single byte.' },
        ],
      },
      {
        id: 'sec-2',
        stepNumber: '02',
        title: 'Save a compressed snapshot of key configs',
        summary:
          'Before editing system files in `/etc`, create a dated archive so you can inspect or restore your exact original settings.',
        command: 'sudo tar -czf ~/etc-backup-$(date +%F).tar.gz /etc/apt /etc/ssh /etc/fstab',
        safety: 'root',
        safetyLabel: 'Requires sudo',
        expectedOutput: `Created ~/etc-backup-2026-12-27.tar.gz`,
        whyItMatters:
          'A tiny kilobyte archive of `/etc/apt`, `/etc/ssh`, and `/etc/fstab` makes recovery effortless after misconfiguration.',
      },
      {
        id: 'sec-3',
        stepNumber: '03',
        title: 'Install UFW and configure safe default rules',
        summary:
          'UFW (Uncomplicated Firewall) blocks unsolicited incoming connections while letting your outgoing browsing and updates work normally.',
        command:
          'sudo apt install ufw\nsudo ufw default deny incoming\nsudo ufw default allow outgoing',
        safety: 'root',
        safetyLabel: 'Requires sudo',
        expectedOutput: `Default incoming policy changed to 'deny'
Default outgoing policy changed to 'allow'`,
        whyItMatters:
          'Setting defaults first creates a clean baseline before explicitly opening only the ports you actually use.',
      },
      {
        id: 'sec-4',
        stepNumber: '04',
        title: 'Allow SSH (if needed) before turning UFW on',
        summary:
          'If you connect remotely over SSH, allow `OpenSSH` **before** enabling the firewall. Desktop users who do not run SSH can skip straight to `ufw enable`.',
        command: 'sudo ufw allow OpenSSH\nsudo ufw enable',
        safety: 'caution',
        safetyLabel: 'Allow SSH first on servers',
        labCommand: 'sudo ufw allow OpenSSH',
        expectedOutput: `Rule added
Rule added (v6)
Firewall is active and enabled on system startup`,
        whyItMatters:
          'Enabling `default deny incoming` without allowing SSH locks you out of a remote VPS immediately.',
        warning:
          'After enabling UFW on a server, keep your current SSH window open and test connecting from a *second* terminal to verify access still works.',
      },
      {
        id: 'sec-5',
        stepNumber: '05',
        title: 'Verify active firewall rules anytime',
        summary:
          'Check whether UFW is enabled, confirm default policies, and inspect every allowed port or service.',
        command: 'sudo ufw status verbose',
        safety: 'safe',
        safetyLabel: 'Read-only',
        labCommand: 'sudo ufw status verbose',
        expectedOutput: `Status: active
Default: deny (incoming), allow (outgoing), disabled (routed)
To                         Action      From
--                         ------      ----
22/tcp (OpenSSH)           ALLOW IN    Anywhere`,
        whyItMatters:
          'To delete a rule later, run `sudo ufw status numbered` and then `sudo ufw delete <number>`.',
      },
    ],
  },
  {
    id: 'smb-sharing',
    label: 'SMB & Sharing',
    title: 'Samba (SMB) File Sharing, User Management & UFW Rules',
    lead: 'Share folders across Windows, macOS, and Linux office units like Commerce, IT, and HR using Debian’s native Samba server. Pair Linux groups with SGID permissions and subnet-scoped UFW firewall rules so each department only reaches its own share.',
    recommendedFrequency: 'Review users monthly · Audit UFW after VLAN changes',
    estimatedTime: '10–15 minutes',
    keyTakeaway:
      'Create one Linux group per department (`commerce`, `it`, `hr`), apply `chmod 2770` so new files inherit the group, and restrict TCP port `445` in UFW strictly to internal office subnets.',
    goldenRule:
      'Always allow `OpenSSH` for your IT/admin subnet **before** enabling UFW, and never allow port `445` from `Anywhere` on a server exposed to the internet.',
    steps: [
      {
        id: 'smb-1',
        stepNumber: '01',
        title: 'Install Samba and helper tools',
        summary:
          'Install the Samba daemon (`smbd`), configuration tester (`testparm`), and user database tools.',
        command: 'sudo apt update && sudo apt install samba samba-common-bin smbclient',
        safety: 'root',
        safetyLabel: 'Requires sudo',
        expectedOutput: `Setting up samba-common-bin ...
Setting up samba ...
Created symlink /etc/systemd/system/multi-user.target.wants/smbd.service.`,
        whyItMatters:
          '`smbclient` lets you verify shares right from the Debian terminal before asking users to connect from Windows or macOS.',
      },
      {
        id: 'smb-2',
        stepNumber: '02',
        title: 'Create department groups & SMB-only users',
        summary:
          'Organize accounts by unit (`commerce`, `it`). Creating Samba accounts with `--no-create-home` and `/usr/sbin/nologin` prevents file-share users from logging into SSH.',
        command:
          'sudo groupadd commerce\nsudo groupadd it\nsudo useradd -M -s /usr/sbin/nologin -G commerce sara\nsudo useradd -M -s /usr/sbin/nologin -G it parsa',
        safety: 'root',
        safetyLabel: 'Requires sudo',
        expectedOutput: `groups sara  ->  sara : sara commerce
groups parsa ->  parsa : parsa it`,
        whyItMatters:
          'Separating SMB-only accounts from shell login accounts drastically shrinks your server’s attack surface. For an existing user, run `sudo usermod -aG commerce alice`.',
        flags: [
          { flag: '-M', meaning: 'Do not create a `/home/<user>` directory for SMB-only accounts.' },
          { flag: '-s /usr/sbin/nologin', meaning: 'Blocks interactive SSH/console shell logins.' },
          { flag: '-G <group>', meaning: 'Adds the user to that department group (`-aG` appends for existing users).' },
        ],
      },
      {
        id: 'smb-3',
        stepNumber: '03',
        title: 'Set & manage Samba passwords',
        summary:
          'Samba keeps its own password database separate from `/etc/shadow`. Add each Linux user to Samba, verify the list, and disable or delete departing staff cleanly.',
        command:
          'sudo smbpasswd -a sara\nsudo smbpasswd -a parsa\nsudo pdbedit -L\n# Disable/remove a departing user:\n# sudo smbpasswd -d sara   # disable\n# sudo smbpasswd -x sara   # delete from Samba',
        safety: 'root',
        safetyLabel: 'Requires sudo',
        labCommand: 'sudo pdbedit -L',
        expectedOutput: `sara:1001:
parsa:1002:`,
        whyItMatters:
          'Disabling (`-d`) an employee’s SMB login preserves file ownership history while blocking immediate access.',
        flags: [
          { flag: '-a <user>', meaning: 'Adds an existing Linux user to Samba and sets their SMB password.' },
          { flag: '-d / -e <user>', meaning: 'Temporarily disables (`-d`) or re-enables (`-e`) the account.' },
          { flag: '-x <user>', meaning: 'Permanently removes the user from Samba (does not delete Linux files).' },
          { flag: 'pdbedit -L -v', meaning: 'Lists every SMB user with account flags and password change dates.' },
        ],
      },
      {
        id: 'smb-4',
        stepNumber: '04',
        title: 'Create department folders with SGID permissions',
        summary:
          'Store shares cleanly under `/srv/samba/`. Setting mode `2770` enables the SGID bit (`2`), so every new file created by one Commerce teammate stays editable by the whole `commerce` group.',
        command:
          'sudo mkdir -p /srv/samba/{commerce,it}\nsudo chown root:commerce /srv/samba/commerce\nsudo chown root:it /srv/samba/it\nsudo chmod 2770 /srv/samba/{commerce,it}',
        safety: 'root',
        safetyLabel: 'Requires sudo',
        expectedOutput: `drwxrws--- 2 root commerce 4096 Dec 27 16:50 /srv/samba/commerce
drwxrws--- 2 root it       4096 Dec 27 16:50 /srv/samba/it`,
        whyItMatters:
          'Without the `s` (SGID) bit, files uploaded by `sara` could become locked to `sara` only, blocking teammates from saving edits.',
      },
      {
        id: 'smb-5',
        stepNumber: '05',
        title: 'Configure shares in /etc/samba/smb.conf & test',
        summary:
          'Back up the default config, append department share blocks, verify syntax with `testparm`, and reload `smbd`.',
        command:
          'sudo cp /etc/samba/smb.conf /etc/samba/smb.conf.bak\nsudo testparm -s\nsudo systemctl restart smbd nmbd\nsudo smbstatus',
        safety: 'caution',
        safetyLabel: 'Test with testparm first',
        labCommand: 'testparm -s',
        expectedOutput: `Load smb config files from /etc/samba/smb.conf
Loaded services file OK.
[Commerce]
  path = /srv/samba/commerce
  valid users = @commerce
  force group = commerce
  create mask = 0660
  directory mask = 2770`,
        whyItMatters:
          'Use the interactive **SMB & UFW Unit Builder** section below to generate copy-ready `smb.conf` blocks for Commerce, IT, HR, and custom departments.',
      },
      {
        id: 'smb-6',
        stepNumber: '06',
        title: 'Restrict SMB access per department with UFW',
        summary:
          'Modern Windows 10/11, macOS, and Linux clients only need **TCP port 445** for SMB3. Allow each department’s internal subnet explicitly and give SSH (`22/tcp`) only to the IT subnet.',
        command:
          'sudo ufw allow from 10.20.10.0/24 to any port 22 proto tcp comment "SSH IT only"\nsudo ufw allow from 10.20.10.0/24 to any port 445 proto tcp comment "SMB IT dept"\nsudo ufw allow from 10.20.20.0/24 to any port 445 proto tcp comment "SMB Commerce dept"\nsudo ufw status numbered',
        safety: 'caution',
        safetyLabel: 'Allow IT SSH before enable',
        labCommand: 'sudo ufw allow from 10.20.20.0/24 to any port 445 proto tcp',
        expectedOutput: `To                         Action      From
--                         ------      ----
[ 1] 22/tcp                ALLOW IN    10.20.10.0/24   # SSH IT only
[ 2] 445/tcp               ALLOW IN    10.20.10.0/24   # SMB IT dept
[ 3] 445/tcp               ALLOW IN    10.20.20.0/24   # SMB Commerce dept`,
        whyItMatters:
          'If a guest Wi-Fi device or unrelated VLAN tries to reach port 445, UFW silently drops it. You can revoke any subnet rule later with `sudo ufw delete <number>`.',
        warning:
          'Only add `139/tcp` or `137,138/udp` (`app Samba`) if you still support legacy NetBIOS scanners or very old Windows machines.',
      },
    ],
    comparisonRows: [
      {
        command: 'ufw allow from <LAN>/24 to any port 445 proto tcp',
        behavior: 'Opens modern SMB3 only for that unit’s subnet',
        bestFor: 'Recommended for Windows 10/11, macOS, Linux',
        riskLevel: 'Low — minimal port surface',
      },
      {
        command: 'ufw allow from <LAN>/24 to any app Samba',
        behavior: 'Opens 137/udp, 138/udp, 139/tcp, and 445/tcp',
        bestFor: 'Legacy NetBIOS browsing / old printers',
        riskLevel: 'Low on isolated LAN only',
      },
      {
        command: 'ufw allow 445/tcp',
        behavior: 'Opens SMB to every IP address including internet',
        bestFor: 'Avoid — never use on public servers',
        riskLevel: 'High — ransomware target',
      },
      {
        command: 'smbpasswd -d <user>',
        behavior: 'Disables a user’s SMB login without losing files',
        bestFor: 'Offboarding or temporary suspension',
        riskLevel: 'None — reversible with -e',
      },
    ],
  },
];

export interface LabMissionStep {
  id: string;
  label: string;
  hint: string;
  match: (normalizedCmd: string) => boolean;
}

export interface LabMission {
  id: string;
  title: string;
  summary: string;
  difficulty: string;
  steps: LabMissionStep[];
}

export const LAB_MISSIONS: LabMission[] = [
  {
    id: 'mission-update',
    title: '01. Safe Weekly Update',
    summary: 'Refresh Debian mirrors, inspect what will change, and apply routine updates.',
    difficulty: 'Beginner',
    steps: [
      {
        id: 'm1-s1',
        label: 'Refresh package index',
        hint: 'sudo apt update',
        match: (c) => c === 'sudo apt update' || c === 'apt update',
      },
      {
        id: 'm1-s2',
        label: 'Inspect pending upgrades',
        hint: 'apt list --upgradable',
        match: (c) => c === 'apt list --upgradable',
      },
      {
        id: 'm1-s3',
        label: 'Apply routine upgrade safely',
        hint: 'sudo apt upgrade',
        match: (c) => c === 'sudo apt upgrade' || c === 'apt upgrade',
      },
    ],
  },
  {
    id: 'mission-disk',
    title: '02. Reclaim Disk Space',
    summary: 'Check partition usage, preview unused dependencies, remove orphans, and clear APT cache.',
    difficulty: 'Beginner',
    steps: [
      {
        id: 'm2-s1',
        label: 'Check overall disk space',
        hint: 'df -hT',
        match: (c) => c === 'df -hT' || c === 'df -h',
      },
      {
        id: 'm2-s2',
        label: 'Dry-run orphaned dependency cleanup',
        hint: 'sudo apt autoremove --dry-run',
        match: (c) => c === 'sudo apt autoremove --dry-run' || c === 'apt autoremove --dry-run',
      },
      {
        id: 'm2-s3',
        label: 'Remove unused dependencies',
        hint: 'sudo apt autoremove',
        match: (c) => c === 'sudo apt autoremove' || c === 'apt autoremove',
      },
      {
        id: 'm2-s4',
        label: 'Empty the APT installer cache',
        hint: 'sudo apt clean',
        match: (c) => c === 'sudo apt clean' || c === 'sudo apt autoclean',
      },
    ],
  },
  {
    id: 'mission-logs',
    title: '03. Triage Errors & Trim Logs',
    summary: 'Spot a failed service, filter current-boot errors, and shrink oversized systemd journals.',
    difficulty: 'Intermediate',
    steps: [
      {
        id: 'm3-s1',
        label: 'List failed systemd services',
        hint: 'systemctl --failed',
        match: (c) => c === 'systemctl --failed',
      },
      {
        id: 'm3-s2',
        label: 'Read error-priority logs for this boot',
        hint: 'journalctl -p err -b',
        match: (c) => c.includes('journalctl -p err -b'),
      },
      {
        id: 'm3-s3',
        label: 'Measure systemd journal disk usage',
        hint: 'journalctl --disk-usage',
        match: (c) => c === 'journalctl --disk-usage',
      },
      {
        id: 'm3-s4',
        label: 'Vacuum archived logs down to 500M',
        hint: 'sudo journalctl --vacuum-size=500M',
        match: (c) =>
          c.startsWith('sudo journalctl --vacuum-size=') ||
          c.startsWith('journalctl --vacuum-time='),
      },
    ],
  },
  {
    id: 'mission-security',
    title: '04. Release & Firewall Check',
    summary: 'Confirm your Debian version, check held packages, and verify UFW firewall status.',
    difficulty: 'Intermediate',
    steps: [
      {
        id: 'm4-s1',
        label: 'Check Debian release version',
        hint: 'cat /etc/debian_version',
        match: (c) => c === 'cat /etc/debian_version',
      },
      {
        id: 'm4-s2',
        label: 'Check for held packages',
        hint: 'apt-mark showhold',
        match: (c) => c === 'apt-mark showhold',
      },
      {
        id: 'm4-s3',
        label: 'Inspect firewall rules with UFW',
        hint: 'sudo ufw status verbose',
        match: (c) => c === 'sudo ufw status verbose' || c === 'sudo ufw status',
      },
    ],
  },
  {
    id: 'mission-smb',
    title: '05. Samba & UFW Units',
    summary: 'List Samba users, validate smb.conf, scope port 445 for Commerce, and inspect active sessions.',
    difficulty: 'Intermediate',
    steps: [
      {
        id: 'm5-s1',
        label: 'List configured Samba users',
        hint: 'sudo pdbedit -L',
        match: (c) => c === 'sudo pdbedit -L' || c === 'sudo pdbedit -L -v',
      },
      {
        id: 'm5-s2',
        label: 'Validate smb.conf syntax',
        hint: 'testparm -s',
        match: (c) => c === 'testparm -s' || c === 'sudo testparm -s' || c === 'testparm',
      },
      {
        id: 'm5-s3',
        label: 'Allow Commerce VLAN on TCP 445',
        hint: 'sudo ufw allow from 10.20.20.0/24 to any port 445 proto tcp',
        match: (c) => c.includes('ufw allow from') && c.includes('445'),
      },
      {
        id: 'm5-s4',
        label: 'Check active SMB connections',
        hint: 'sudo smbstatus',
        match: (c) => c === 'sudo smbstatus' || c === 'smbstatus',
      },
    ],
  },
];

export interface UserDoc {
  id: string;
  title: string;
  category: string;
  content: string;
  updatedAt: string;
  isSample?: boolean;
}

export const SAMPLE_USER_DOCS: UserDoc[] = [
  {
    id: 'sample-post-install',
    title: 'My Fresh Debian Post-Install Notes',
    category: 'Setup',
    updatedAt: '2026-12-27',
    isSample: true,
    content: `# Fresh Debian Checklist

These are my quick starter commands after installing Debian 12 on a laptop or VPS.

## 1. Install everyday CLI helpers
\`\`\`bash
sudo apt update && sudo apt install curl htop ncdu tmux ufw unzip
\`\`\`

## 2. Quick system health check
- Run \`df -hT\` to verify partition sizes
- Run \`free -h\` to confirm RAM & swap detection
- Run \`systemctl --failed\` to verify all services started cleanly

> Tip: Keep notes about any custom config files you edit in \`/etc\` so upgrades stay easy.`,
  },
  {
    id: 'sample-ssh-notes',
    title: 'SSH & Firewall Reminders',
    category: 'Security',
    updatedAt: '2026-12-27',
    isSample: true,
    content: `# Safe Firewall & SSH Rules

Always allow SSH **before** turning UFW on for a remote Debian server:

\`\`\`bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw enable
sudo ufw status verbose
\`\`\`

If you ever need to check recent SSH logins:
\`\`\`bash
sudo journalctl -u ssh -n 25 --no-pager
\`\`\``,
  },
];

export const USER_DOC_CATEGORIES = [
  'All',
  'Setup',
  'Maintenance',
  'Terminal',
  'Security',
  'Server',
  'Troubleshooting',
  'General',
];
