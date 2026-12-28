import { Printer, X } from 'lucide-react';
import { TERMINAL_COMMANDS } from '../data/debianGuideData';

interface PrintableCheatSheetProps {
  open: boolean;
  onClose: () => void;
  bookmarkedIds: string[];
}

export function PrintableCheatSheet({
  open,
  onClose,
  bookmarkedIds,
}: PrintableCheatSheetProps) {
  if (!open) return null;

  const savedCommands = TERMINAL_COMMANDS.filter((c) => bookmarkedIds.includes(c.id));

  const sections = [
    {
      title: '1. Safe Package Updates',
      rows: [
        ['sudo apt update', 'Refresh package index from mirrors'],
        ['apt list --upgradable', 'Preview waiting package updates'],
        ['sudo apt upgrade', 'Apply routine updates (no removals)'],
        ['sudo apt upgrade -s', 'Dry-run simulation only'],
        ['ls /var/run/reboot-required', 'Check if restart is needed'],
      ],
    },
    {
      title: '2. Dependency & Cache Cleanup',
      rows: [
        ['du -sh /var/cache/apt/archives', 'Measure downloaded .deb cache'],
        ['sudo apt autoremove --dry-run', 'Preview orphaned libs & kernels'],
        ['sudo apt autoremove', 'Remove reviewed unused dependencies'],
        ['sudo apt autoclean', 'Delete obsolete cached installers'],
        ['sudo apt clean', 'Empty entire APT archive cache'],
      ],
    },
    {
      title: '3. Disk Space & Files',
      rows: [
        ['df -hT', 'Partition usage & filesystem type'],
        ['df -ih', 'Check free inode count'],
        ['lsblk -f', 'List drives, UUIDs & mounts'],
        ['sudo du -h --max-depth=1 /var | sort -hr', 'Find largest folders in /var'],
        ['find ~ -type f -size +500M', 'Locate large files in home'],
      ],
    },
    {
      title: '4. Logs, Services & Firewall',
      rows: [
        ['systemctl --failed', 'Show crashed/failed services'],
        ['sudo journalctl -p err -b', 'Errors since current boot'],
        ['sudo journalctl -u ssh -n 25', 'Last 25 lines for SSH'],
        ['sudo ufw allow from <LAN>/24 to any port 445 proto tcp', 'Scoped SMB rule'],
        ['sudo ufw status numbered', 'List rules to audit or delete'],
      ],
    },
    {
      title: '5. Everyday Terminal Basics',
      rows: [
        ['pwd  /  ls -lah  /  cd ..', 'Where am I, list all, move up'],
        ['cp -iv src dst  /  mv -i src dst', 'Safe copy / rename with prompt'],
        ['less file  /  grep -rin "txt" .', 'Page through or search files'],
        ['free -h  /  cat /etc/debian_version', 'Check RAM and Debian release'],
        ['man <cmd>  /  <cmd> --help', 'Offline docs and quick flags'],
      ],
    },
    {
      title: '6. SMB Users & Recovery',
      rows: [
        ['sudo smbpasswd -a / -d / -x <user>', 'Add / disable / delete SMB user'],
        ['sudo pdbedit -L  /  sudo smbstatus', 'List SMB users & live sessions'],
        ['sudo chmod 2770 /srv/samba/<unit>', 'Group-inherited share folder'],
        ['sudo dpkg --configure -a', 'Finish interrupted installs'],
        ['sudo apt --fix-broken install', 'Repair missing dependencies'],
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 print:static print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-label="Printable Debian terminal cheat sheet"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px] print:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-xl bg-white text-[#18191B] border border-[#D8D8D2] shadow-2xl print:max-w-none print:max-h-none print:rounded-none print:border-0 print:shadow-none print:overflow-visible">
        <div className="sticky top-0 flex items-center justify-between px-6 py-4 bg-white border-b border-[#E1E1DC] print:hidden">
          <div>
            <h2 className="font-display text-lg font-semibold">
              One-Page Debian Cheat Sheet
            </h2>
            <p className="text-xs text-[#6B7078]">
              Formatted cleanly for letter / A4 single-page printing or Save as PDF.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#A80030] hover:bg-[#8C0028] rounded-md transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#4A4E54] hover:bg-black/5 rounded-md cursor-pointer"
              aria-label="Close cheat sheet"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div id="printable-cheat-sheet" className="p-6 sm:p-8 print:p-4">
          <div className="flex items-end justify-between pb-4 mb-5 border-b-2 border-[#A80030]">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#18191B]">
                Debian Field Guide — Quick Reference
              </h1>
              <p className="text-xs text-[#5D626A] mt-0.5">
                Debian 12 (bookworm) &amp; 13 (trixie) · Maintenance, Terminal Basics &amp; Safe Recovery
              </p>
            </div>
            <span className="font-mono text-xs text-[#6B7078]">
              One-page desk sheet
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-5">
            {sections.map((section) => (
              <div key={section.title} className="break-inside-avoid">
                <h3 className="font-display text-sm font-semibold text-[#A80030] pb-1 mb-2 border-b border-[#E1E1DC]">
                  {section.title}
                </h3>
                <table className="w-full text-left border-collapse">
                  <tbody className="divide-y divide-[#F0EFEA]">
                    {section.rows.map(([cmd, desc]) => (
                      <tr key={cmd}>
                        <td className="py-1 pr-2 font-mono text-[11px] font-medium text-[#18191B] align-top whitespace-nowrap">
                          {cmd}
                        </td>
                        <td className="py-1 text-[11px] text-[#4A4E54] align-top">
                          {desc}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          {savedCommands.length > 0 && (
            <div className="mt-5 pt-3 border-t border-[#E1E1DC] break-inside-avoid">
              <h3 className="font-display text-sm font-semibold text-[#18191B] mb-2">
                Your Saved Commands
              </h3>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[11px]">
                {savedCommands.map((cmd) => (
                  <div key={cmd.id} className="flex items-baseline gap-2">
                    <code className="font-mono font-medium text-[#A80030] whitespace-nowrap">
                      {cmd.command}
                    </code>
                    <span className="text-[#5D626A] truncate">{cmd.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="mt-5 pt-2 border-t border-[#E1E1DC] text-[10px] text-[#6B7078] flex justify-between">
            <span>
              Golden Rule: Always read removal lists before confirming{' '}
              <code className="font-mono">full-upgrade</code> or{' '}
              <code className="font-mono">autoremove</code>.
            </span>
            <span>debian-field-guide</span>
          </p>
        </div>
      </div>
    </div>
  );
}
