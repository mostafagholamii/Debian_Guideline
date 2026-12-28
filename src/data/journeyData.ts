import type { ExtendedPillar } from './guideExtensions';

export interface StageQuiz {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  coinReward: number;
}

export interface JourneyStage {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  targetType: 'pillar' | 'smb-builder' | 'terminal-lab';
  targetPillarId?: ExtendedPillar['id'];
  targetAnchor: string;
  linkedStepIds: string[];
  linkedMissionStepIds: string[];
  stageCoinBonus: number;
  quiz: StageQuiz;
}

export interface BonusGuideStep {
  title: string;
  command: string;
  note: string;
}

export interface UnlockPack {
  id: string;
  title: string;
  category: 'Bonus Guide' | 'Terminal Theme' | 'Boss Challenge';
  cost: number;
  summary: string;
  themeId?: 'amber' | 'emerald';
  steps?: BonusGuideStep[];
  challenge?: {
    id: string;
    rewardCoins: number;
    prompt: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface RankTier {
  name: string;
  minCoins: number;
  subtitle: string;
}

export const RANK_TIERS: RankTier[] = [
  { name: 'Novice Explorer', minCoins: 0, subtitle: 'Just opened your first Debian shell' },
  { name: 'Terminal Apprentice', minCoins: 100, subtitle: 'Comfortable updating and checking disks' },
  { name: 'System Caretaker', minCoins: 240, subtitle: 'Keeps logs clean and backups verified' },
  { name: 'Network Steward', minCoins: 400, subtitle: 'Manages SMB units & firewall VLANs' },
  { name: 'Debian Master', minCoins: 600, subtitle: 'Ready to guide others across major upgrades' },
];

export function getRankForEarned(totalEarned: number): {
  current: RankTier;
  next: RankTier | null;
  progressPct: number;
} {
  let currentIdx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (totalEarned >= RANK_TIERS[i].minCoins) {
      currentIdx = i;
    }
  }
  const current = RANK_TIERS[currentIdx];
  const next = RANK_TIERS[currentIdx + 1] ?? null;
  if (!next) {
    return { current, next: null, progressPct: 100 };
  }
  const span = next.minCoins - current.minCoins;
  const pct = Math.max(0, Math.min(100, Math.round(((totalEarned - current.minCoins) / span) * 100)));
  return { current, next, progressPct: pct };
}

export const JOURNEY_STAGES: JourneyStage[] = [
  {
    id: 'stage-updates',
    number: '01',
    title: 'Safe Updates',
    subtitle: 'Sync Debian mirrors, preview changes, and patch without breaking packages.',
    targetType: 'pillar',
    targetPillarId: 'updates',
    targetAnchor: '#maintenance',
    linkedStepIds: ['upd-1', 'upd-2', 'upd-3', 'upd-4', 'upd-5'],
    linkedMissionStepIds: ['m1-s1', 'm1-s2', 'm1-s3'],
    stageCoinBonus: 40,
    quiz: {
      id: 'quiz-updates',
      question: 'Which command safely updates installed packages without removing any existing software?',
      options: ['sudo apt full-upgrade', 'sudo apt upgrade', 'sudo apt autoremove --purge'],
      correctIndex: 1,
      explanation: '`apt upgrade` installs newer versions and new dependencies, never removing existing packages.',
      coinReward: 30,
    },
  },
  {
    id: 'stage-cleanup',
    number: '02',
    title: 'Dependency Cleanup',
    subtitle: 'Measure APT cache, dry-run orphan removal, and clear stale installers.',
    targetType: 'pillar',
    targetPillarId: 'cleanup',
    targetAnchor: '#maintenance',
    linkedStepIds: ['cln-1', 'cln-2', 'cln-3', 'cln-4', 'cln-5'],
    linkedMissionStepIds: ['m2-s2', 'm2-s3', 'm2-s4'],
    stageCoinBonus: 40,
    quiz: {
      id: 'quiz-cleanup',
      question: 'Why should you run `sudo apt autoremove --dry-run` before removing orphaned packages?',
      options: [
        'It makes the download speed faster',
        'It lets you inspect what will be removed without changing disk',
        'It automatically backs up your home directory',
      ],
      correctIndex: 1,
      explanation: 'A dry run previews every removal safely so you never accidentally drop a meta-package you still need.',
      coinReward: 30,
    },
  },
  {
    id: 'stage-disk',
    number: '03',
    title: 'Disk Rescue',
    subtitle: 'Check partitions, inodes, drive UUIDs, and track down oversized folders.',
    targetType: 'pillar',
    targetPillarId: 'disk',
    targetAnchor: '#maintenance',
    linkedStepIds: ['dsk-1', 'dsk-2', 'dsk-3', 'dsk-4', 'dsk-5'],
    linkedMissionStepIds: ['m2-s1'],
    stageCoinBonus: 40,
    quiz: {
      id: 'quiz-disk',
      question: 'A disk says "No space left on device" even though gigabytes look free. What should you check?',
      options: ['df -ih (inode usage)', 'cat /etc/debian_version', 'free -h (RAM usage)'],
      correctIndex: 0,
      explanation: 'Millions of tiny files can exhaust the inode table (`IUse% 100%`) even when raw gigabytes remain.',
      coinReward: 35,
    },
  },
  {
    id: 'stage-logs',
    number: '04',
    title: 'Log Detective',
    subtitle: 'Spot failed services, filter current-boot errors, and trim systemd journals.',
    targetType: 'pillar',
    targetPillarId: 'logs',
    targetAnchor: '#maintenance',
    linkedStepIds: ['log-1', 'log-2', 'log-3', 'log-4', 'log-5'],
    linkedMissionStepIds: ['m3-s1', 'm3-s2', 'm3-s3', 'm3-s4'],
    stageCoinBonus: 50,
    quiz: {
      id: 'quiz-logs',
      question: 'Which flag combination restricts `journalctl` to error-level entries from the current boot?',
      options: ['-f -u ssh', '-p err -b', '--vacuum-size=500M'],
      correctIndex: 1,
      explanation: '`-p err` filters by error priority and `-b` focuses on the current boot session.',
      coinReward: 35,
    },
  },
  {
    id: 'stage-firewall',
    number: '05',
    title: 'Backup & Firewall',
    subtitle: 'Protect files with rsync dry runs and lock down incoming ports with UFW.',
    targetType: 'pillar',
    targetPillarId: 'backup-ufw',
    targetAnchor: '#maintenance',
    linkedStepIds: ['sec-1', 'sec-2', 'sec-3', 'sec-4', 'sec-5'],
    linkedMissionStepIds: ['m4-s3'],
    stageCoinBonus: 50,
    quiz: {
      id: 'quiz-firewall',
      question: 'On a remote Debian server, what MUST you do before running `sudo ufw enable`?',
      options: [
        'Run `sudo apt clean`',
        'Allow SSH (`sudo ufw allow OpenSSH` or your IT subnet)',
        'Restart the entire server',
      ],
      correctIndex: 1,
      explanation: 'With default-deny incoming enabled, turning UFW on without allowing SSH locks you out immediately.',
      coinReward: 40,
    },
  },
  {
    id: 'stage-smb',
    number: '06',
    title: 'Office SMB & Units',
    subtitle: 'Manage Commerce, IT, and HR Samba groups, SGID folders, and VLAN-scoped port 445.',
    targetType: 'smb-builder',
    targetPillarId: 'smb-sharing',
    targetAnchor: '#smb-sharing',
    linkedStepIds: ['smb-1', 'smb-2', 'smb-3', 'smb-4', 'smb-5', 'smb-6'],
    linkedMissionStepIds: ['m5-s1', 'm5-s2', 'm5-s3', 'm5-s4'],
    stageCoinBonus: 65,
    quiz: {
      id: 'quiz-smb',
      question: 'Why do we apply `chmod 2770` to `/srv/samba/commerce`?',
      options: [
        'To allow anonymous guest uploads from the internet',
        'So new files automatically inherit the `commerce` group (SGID)',
        'To encrypt the folder with a password',
      ],
      correctIndex: 1,
      explanation: 'The leading `2` sets SGID, ensuring every file a teammate creates remains editable by the entire department group.',
      coinReward: 45,
    },
  },
  {
    id: 'stage-upgrade',
    number: '07',
    title: '12 → 13 Mastery',
    subtitle: 'Check held packages, switch bookworm to trixie, and finish the two-stage upgrade.',
    targetType: 'pillar',
    targetPillarId: 'release-upgrade',
    targetAnchor: '#maintenance',
    linkedStepIds: ['rel-1', 'rel-2', 'rel-3', 'rel-4', 'rel-5'],
    linkedMissionStepIds: ['m4-s1', 'm4-s2'],
    stageCoinBonus: 80,
    quiz: {
      id: 'quiz-upgrade',
      question: 'What is the safest Stage 1 command during a Debian 12 → 13 major release upgrade?',
      options: [
        'sudo apt upgrade --without-new-pkgs',
        'sudo rm -rf /var/lib/apt/lists/*',
        'sudo dpkg --force-all',
      ],
      correctIndex: 0,
      explanation: 'Updating existing packages without adding new ones first reduces dependency conflicts before `apt full-upgrade`.',
      coinReward: 50,
    },
  },
];

export const UNLOCK_PACKS: UnlockPack[] = [
  {
    id: 'pack-ssh-hardening',
    title: 'SSH Hardening & Fail2ban Pack',
    category: 'Bonus Guide',
    cost: 60,
    summary: 'Key-only SSH authentication, safe sshd config tweaks, and Fail2ban brute-force protection.',
    steps: [
      {
        title: 'Copy your public SSH key to the Debian server',
        command: 'ssh-copy-id -i ~/.ssh/id_ed25519.pub admin@10.20.10.5',
        note: 'Test logging in with the key in a new terminal before turning off passwords.',
      },
      {
        title: 'Create a clean drop-in SSH hardening file',
        command:
          'sudo tee /etc/ssh/sshd_config.d/99-hardening.conf <<EOF\nPermitRootLogin no\nPasswordAuthentication no\nPubkeyAuthentication yes\nEOF\nsudo sshd -t && sudo systemctl reload ssh',
        note: 'Always run `sshd -t` first to validate syntax before reloading.',
      },
      {
        title: 'Install & verify Fail2ban for automatic bot blocking',
        command: 'sudo apt install fail2ban && sudo fail2ban-client status sshd',
        note: 'Automatically bans IPs making repeated failed SSH attempts.',
      },
    ],
  },
  {
    id: 'pack-smb-advanced',
    title: 'Advanced SMB: Recycle Bin & ACLs',
    category: 'Bonus Guide',
    cost: 90,
    summary: 'Give Commerce and HR a network undo-bin using `vfs_recycle` and fine-grained multi-group ACLs.',
    steps: [
      {
        title: 'Add a safe Trash/Recycle bin inside a Samba share',
        command:
          'vfs objects = recycle\nrecycle:repository = .recycle/%U\nrecycle:keeptree = yes\nrecycle:versions = yes',
        note: 'Place inside `[Commerce]` in `smb.conf`. Deleted files move into `.recycle/<username>` instead of vanishing forever.',
      },
      {
        title: 'Grant IT read-only audit access without moving users into HR',
        command: 'sudo apt install acl\nsudo setfacl -R -m g:it:rx /srv/samba/hr\nsudo getfacl /srv/samba/hr',
        note: 'POSIX ACLs let you grant cross-department access cleanly alongside primary groups.',
      },
      {
        title: 'Schedule monthly cleanup of recycled files older than 30 days',
        command: 'find /srv/samba/commerce/.recycle -type f -mtime +30 -delete',
        note: 'Add `-print` instead of `-delete` first as a dry run!',
      },
    ],
  },
  {
    id: 'pack-systemd-timers',
    title: 'Systemd Timers & Automated Backups',
    category: 'Bonus Guide',
    cost: 75,
    summary: 'Inspect built-in Debian timers and schedule reliable automated weekly rsync backups.',
    steps: [
      {
        title: 'List every scheduled maintenance timer on Debian',
        command: 'systemctl list-timers --all',
        note: 'Shows when `apt-daily`, `logrotate`, and `fstrim` last ran and will run next.',
      },
      {
        title: 'Check unattended-upgrades status & dry run',
        command: 'sudo unattended-upgrades --dry-run --debug | tail -n 20',
        note: 'Confirms automatic Debian security patches are applying smoothly.',
      },
      {
        title: 'Add a Sunday 2:00 AM backup cron job for your user',
        command: 'crontab -e\n# Add this line:\n0 2 * * 0 rsync -a ~/documents/ /mnt/backup/documents/',
        note: 'Test the exact `rsync` command manually with `--dry-run` before saving.',
      },
    ],
  },
  {
    id: 'pack-boss-outage',
    title: 'Boss Quest: Office Outage Rescue',
    category: 'Boss Challenge',
    cost: 80,
    summary: 'Commerce cannot reach the file server after a firewall change. Solve the incident to earn +160 coins.',
    challenge: {
      id: 'boss-outage-quiz',
      rewardCoins: 160,
      prompt:
        'IT enabled UFW on the Debian file server. IT can still SSH in from 10.20.10.0/24, and `sudo smbstatus` shows no errors — yet Commerce PCs on 10.20.20.0/24 time out connecting to `\\\\10.20.10.5\\Commerce`.',
      question: 'Which command fixes Commerce access safely without exposing SMB to the whole network?',
      options: [
        'sudo ufw disable',
        'sudo ufw allow 445/tcp',
        'sudo ufw allow from 10.20.20.0/24 to any port 445 proto tcp comment "SMB Commerce"',
      ],
      correctIndex: 2,
      explanation:
        'Scoping port `445/tcp` strictly to `10.20.20.0/24` restores Commerce access immediately while keeping guest VLANs and the internet blocked!',
    },
  },
  {
    id: 'pack-theme-amber',
    title: 'Terminal Theme: Amber CRT',
    category: 'Terminal Theme',
    cost: 40,
    summary: 'Unlocks a classic warm amber phosphor display style for the interactive Terminal Lab.',
    themeId: 'amber',
  },
  {
    id: 'pack-theme-emerald',
    title: 'Terminal Theme: Emerald Phosphor',
    category: 'Terminal Theme',
    cost: 40,
    summary: 'Unlocks a crisp green mainframe console theme for the interactive Terminal Lab.',
    themeId: 'emerald',
  },
];

export const COIN_REWARDS = {
  startingCoins: 50,
  perReviewedStep: 10,
  perMissionStep: 15,
  perChecklistItem: 8,
};
