import { useMemo, useState } from 'react';
import { Check, Copy, Download, Plus, Trash2, ShieldAlert } from 'lucide-react';

interface SmbUnit {
  id: string;
  name: string;
  group: string;
  subnet: string;
  users: string;
  mode: 'rw' | 'ro';
  allowSsh: boolean;
}

const INITIAL_UNITS: SmbUnit[] = [
  {
    id: 'unit-commerce',
    name: 'Commerce',
    group: 'commerce',
    subnet: '10.20.20.0/24',
    users: 'sara, ali',
    mode: 'rw',
    allowSsh: false,
  },
  {
    id: 'unit-it',
    name: 'IT',
    group: 'it',
    subnet: '10.20.10.0/24',
    users: 'parsa, nima',
    mode: 'rw',
    allowSsh: true,
  },
  {
    id: 'unit-hr',
    name: 'HR',
    group: 'hr',
    subnet: '10.20.30.0/24',
    users: 'mina',
    mode: 'rw',
    allowSsh: false,
  },
];

type OutputTab = 'setup' | 'smbconf' | 'ufw' | 'clients';

function slugifyGroup(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'dept';
}

function parseUsers(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((u) => u.trim().toLowerCase().replace(/[^a-z0-9_-]/g, ''))
    .filter(Boolean);
}

export function SmbDepartmentBuilder() {
  const [units, setUnits] = useState<SmbUnit[]>(INITIAL_UNITS);
  const [serverIp, setServerIp] = useState('10.20.10.5');
  const [includeNetbios, setIncludeNetbios] = useState(false);
  const [activeTab, setActiveTab] = useState<OutputTab>('ufw');
  const [copied, setCopied] = useState(false);

  const [newName, setNewName] = useState('');
  const [newSubnet, setNewSubnet] = useState('10.20.40.0/24');
  const [newUsers, setNewUsers] = useState('');

  const updateUnit = (id: string, patch: Partial<SmbUnit>) => {
    setUnits((prev) =>
      prev.map((unit) => {
        if (unit.id !== id) return unit;
        const next = { ...unit, ...patch };
        if (patch.name !== undefined) {
          next.group = slugifyGroup(patch.name);
        }
        return next;
      })
    );
  };

  const addUnit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    if (!cleanName) return;
    setUnits((prev) => [
      ...prev,
      {
        id: `unit-${Date.now()}`,
        name: cleanName,
        group: slugifyGroup(cleanName),
        subnet: newSubnet.trim() || '10.20.50.0/24',
        users: newUsers.trim() || 'user1',
        mode: 'rw',
        allowSsh: false,
      },
    ]);
    setNewName('');
    setNewUsers('');
  };

  const removeUnit = (id: string) => {
    setUnits((prev) => (prev.length > 1 ? prev.filter((u) => u.id !== id) : prev));
  };

  const hasAnySshSubnet = units.some((u) => u.allowSsh);

  const outputs = useMemo(() => {
    const setupLines: string[] = [
      '#!/usr/bin/env bash',
      '# 1. Install Samba on Debian',
      'sudo apt update && sudo apt install -y samba samba-common-bin smbclient',
      '',
      '# 2. Create department groups, SMB-only users & SGID shared folders',
    ];

    const seenUsers = new Set<string>();
    for (const unit of units) {
      const grp = slugifyGroup(unit.group);
      const userList = parseUsers(unit.users);
      setupLines.push(`# --- ${unit.name} ---`);
      setupLines.push(`sudo groupadd -f ${grp}`);
      setupLines.push(`sudo mkdir -p /srv/samba/${grp}`);
      setupLines.push(`sudo chown root:${grp} /srv/samba/${grp}`);
      setupLines.push(`sudo chmod 2770 /srv/samba/${grp}`);
      for (const user of userList) {
        if (!seenUsers.has(user)) {
          seenUsers.add(user);
          setupLines.push(`sudo useradd -M -s /usr/sbin/nologin -G ${grp} ${user} || sudo usermod -aG ${grp} ${user}`);
          setupLines.push(`sudo smbpasswd -a ${user}`);
        } else {
          setupLines.push(`sudo usermod -aG ${grp} ${user}`);
        }
      }
      setupLines.push('');
    }

    setupLines.push('# 3. Verify users and restart Samba after updating /etc/samba/smb.conf');
    setupLines.push('sudo pdbedit -L');
    setupLines.push('sudo testparm -s');
    setupLines.push('sudo systemctl restart smbd nmbd');

    const smbConfLines: string[] = [
      '# Append these department share blocks to /etc/samba/smb.conf',
      '# Back up first: sudo cp /etc/samba/smb.conf /etc/samba/smb.conf.bak',
      '',
    ];
    for (const unit of units) {
      const grp = slugifyGroup(unit.group);
      const isRo = unit.mode === 'ro';
      smbConfLines.push(`[${unit.name}]`);
      smbConfLines.push(`   comment = ${unit.name} Department Share`);
      smbConfLines.push(`   path = /srv/samba/${grp}`);
      smbConfLines.push(`   browseable = yes`);
      smbConfLines.push(`   guest ok = no`);
      smbConfLines.push(`   valid users = @${grp}`);
      smbConfLines.push(`   force group = ${grp}`);
      smbConfLines.push(`   read only = ${isRo ? 'yes' : 'no'}`);
      if (!isRo) {
        smbConfLines.push(`   writeable = yes`);
        smbConfLines.push(`   create mask = 0660`);
        smbConfLines.push(`   directory mask = 2770`);
      }
      smbConfLines.push('');
    }

    const ufwLines: string[] = [
      '#!/usr/bin/env bash',
      '# Safe UFW firewall configuration scoped by department subnet',
      'sudo ufw default deny incoming',
      'sudo ufw default allow outgoing',
      '',
    ];
    for (const unit of units) {
      const cidr = unit.subnet.trim() || '192.168.1.0/24';
      if (unit.allowSsh) {
        ufwLines.push(
          `# Allow SSH management strictly from ${unit.name} subnet`
        );
        ufwLines.push(
          `sudo ufw allow from ${cidr} to any port 22 proto tcp comment "SSH ${unit.name}"`
        );
      }
      ufwLines.push(
        `sudo ufw allow from ${cidr} to any port 445 proto tcp comment "SMB ${unit.name}"`
      );
      if (includeNetbios) {
        ufwLines.push(
          `sudo ufw allow from ${cidr} to any port 139 proto tcp comment "NetBIOS ${unit.name}"`
        );
        ufwLines.push(
          `sudo ufw allow from ${cidr} to any port 137,138 proto udp comment "NetBIOS discovery ${unit.name}"`
        );
      }
      ufwLines.push('');
    }
    ufwLines.push('# Enable only after verifying an admin SSH rule above exists!');
    ufwLines.push('sudo ufw enable');
    ufwLines.push('sudo ufw status numbered');

    const ip = serverIp.trim() || '10.20.10.5';
    const clientLines: string[] = [
      '# Connect from client computers in each unit',
      '',
      ...units.flatMap((unit) => {
        const firstUser = parseUsers(unit.users)[0] || 'username';
        return [
          `# ${unit.name} (${unit.subnet})`,
          `Windows File Explorer:   \\\\${ip}\\${unit.name}`,
          `macOS Finder (Cmd+K):    smb://${ip}/${unit.name}`,
          `Linux quick test:        smbclient //${ip}/${unit.name} -U ${firstUser}`,
          '',
        ];
      }),
      '# List all shares advertised by the server:',
      `smbclient -L //${ip} -U ${parseUsers(units[0]?.users || 'user')[0] || 'user'}`,
    ];

    return {
      setup: setupLines.join('\n'),
      smbconf: smbConfLines.join('\n'),
      ufw: ufwLines.join('\n'),
      clients: clientLines.join('\n'),
    };
  }, [units, serverIp, includeNetbios]);

  const activeText = outputs[activeTab];
  const fileName =
    activeTab === 'smbconf'
      ? 'smb-departments.conf'
      : activeTab === 'ufw'
      ? 'ufw-samba-rules.sh'
      : activeTab === 'clients'
      ? 'smb-client-guide.txt'
      : 'setup-samba-users.sh';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = activeText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleDownload = () => {
    const blob = new Blob([activeText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="smb-sharing"
      className="py-16 sm:py-24 border-t border-[#E1E1DC] dark:border-[#24272D]"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-3">
              Department File Sharing Lab
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#18191B] dark:text-[#EDEDEF] mb-3">
              SMB users, groups &amp; UFW rules by unit
            </h2>
            <p className="text-base leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2] max-w-[64ch]">
              Customize office units like Commerce, IT, and HR below to generate matching Samba
              groups, <code className="font-mono text-sm">smb.conf</code> share blocks, and
              subnet-locked UFW firewall commands.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="smb-server-ip"
              className="text-xs font-medium text-[#5D626A] dark:text-[#9CA3AF] whitespace-nowrap"
            >
              Server IP
            </label>
            <input
              id="smb-server-ip"
              type="text"
              value={serverIp}
              onChange={(e) => setServerIp(e.target.value)}
              className="w-36 px-3 py-1.5 font-mono text-xs rounded-md bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF]"
            />
          </div>
        </div>

        {/* Editable Units Table */}
        <div className="rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] overflow-hidden mb-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#E1E1DC] dark:border-[#262930] bg-[#F2F2EE] dark:bg-[#1D2026] text-xs font-semibold text-[#4A4E54] dark:text-[#A5AAB2]">
                  <th className="py-3 px-4">Unit / Share</th>
                  <th className="py-3 px-4">Linux group</th>
                  <th className="py-3 px-4">Allowed subnet (CIDR)</th>
                  <th className="py-3 px-4">Users (comma-separated)</th>
                  <th className="py-3 px-4">Access</th>
                  <th className="py-3 px-4">SSH (22)</th>
                  <th className="py-3 px-4 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE8] dark:divide-[#23262D] text-sm">
                {units.map((unit) => (
                  <tr key={unit.id}>
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        value={unit.name}
                        onChange={(e) => updateUnit(unit.id, { name: e.target.value })}
                        aria-label="Unit name"
                        className="w-28 px-2.5 py-1.5 text-xs font-medium rounded border border-[#E1E1DC] dark:border-[#2B2F37] bg-[#FAF9F7] dark:bg-[#111214] text-[#18191B] dark:text-[#EDEDEF]"
                      />
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#A80030] dark:text-[#F07C95]">
                      @{unit.group}
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        value={unit.subnet}
                        onChange={(e) => updateUnit(unit.id, { subnet: e.target.value })}
                        aria-label={`${unit.name} subnet CIDR`}
                        className="w-36 px-2.5 py-1.5 font-mono text-xs rounded border border-[#E1E1DC] dark:border-[#2B2F37] bg-[#FAF9F7] dark:bg-[#111214] text-[#18191B] dark:text-[#EDEDEF]"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        value={unit.users}
                        onChange={(e) => updateUnit(unit.id, { users: e.target.value })}
                        aria-label={`${unit.name} users`}
                        className="w-40 px-2.5 py-1.5 font-mono text-xs rounded border border-[#E1E1DC] dark:border-[#2B2F37] bg-[#FAF9F7] dark:bg-[#111214] text-[#18191B] dark:text-[#EDEDEF]"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <select
                        value={unit.mode}
                        onChange={(e) =>
                          updateUnit(unit.id, { mode: e.target.value as 'rw' | 'ro' })
                        }
                        aria-label={`${unit.name} access level`}
                        className="px-2 py-1.5 text-xs rounded border border-[#E1E1DC] dark:border-[#2B2F37] bg-[#FAF9F7] dark:bg-[#111214] text-[#18191B] dark:text-[#EDEDEF]"
                      >
                        <option value="rw">Read &amp; Write</option>
                        <option value="ro">Read Only</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-4">
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#4A4E54] dark:text-[#A5AAB2] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={unit.allowSsh}
                          onChange={(e) =>
                            updateUnit(unit.id, { allowSsh: e.target.checked })
                          }
                          className="w-4 h-4 accent-[#A80030]"
                        />
                        <span>{unit.allowSsh ? 'Allowed' : 'Blocked'}</span>
                      </label>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => removeUnit(unit.id)}
                        disabled={units.length <= 1}
                        className="p-1.5 text-[#6B7078] hover:text-[#A80030] dark:hover:text-[#F07C95] disabled:opacity-30 cursor-pointer"
                        aria-label={`Remove ${unit.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Unit Row */}
          <form
            onSubmit={addUnit}
            className="p-4 border-t border-[#ECECE8] dark:border-[#23262D] bg-[#FAF9F7] dark:bg-[#131519] flex flex-wrap items-center gap-2.5"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New unit (e.g. Finance)"
              aria-label="New unit name"
              className="px-3 py-1.5 text-xs rounded-md bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF]"
            />
            <input
              type="text"
              value={newSubnet}
              onChange={(e) => setNewSubnet(e.target.value)}
              placeholder="Subnet (10.20.40.0/24)"
              aria-label="New unit subnet"
              className="w-40 px-3 py-1.5 font-mono text-xs rounded-md bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF]"
            />
            <input
              type="text"
              value={newUsers}
              onChange={(e) => setNewUsers(e.target.value)}
              placeholder="Users (e.g. reza, lida)"
              aria-label="New unit users"
              className="px-3 py-1.5 font-mono text-xs rounded-md bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#18191B] hover:bg-[#2F333B] dark:bg-[#EDEDEF] dark:text-[#111214] dark:hover:bg-white rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add unit</span>
            </button>

            <label className="ml-auto inline-flex items-center gap-2 text-xs text-[#5D626A] dark:text-[#9CA3AF] cursor-pointer">
              <input
                type="checkbox"
                checked={includeNetbios}
                onChange={(e) => setIncludeNetbios(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#A80030]"
              />
              <span>Include legacy NetBIOS ports (137–139)</span>
            </label>
          </form>
        </div>

        {!hasAnySshSubnet && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg bg-[#FAF2F4] dark:bg-[#231519] border border-[#EAD0D6] dark:border-[#49252E] px-4 py-3 text-xs text-[#8C0028] dark:text-[#F3A8B9]">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              No unit currently has SSH (port 22) allowed. On a remote Debian server, enable SSH
              for your IT/admin subnet before running <code className="font-mono">sudo ufw enable</code>.
            </span>
          </div>
        )}

        {/* Output Tabs & Generated Config */}
        <div className="rounded-xl overflow-hidden bg-[#14161A] dark:bg-[#0B0C0F] border border-[#262930]">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-white/10 bg-[#1B1E24] dark:bg-[#111318]">
            <div className="flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="Generated SMB config files">
              {([
                ['ufw', 'UFW Firewall Rules'],
                ['setup', 'Users & Folders'],
                ['smbconf', 'smb.conf Shares'],
                ['clients', 'Client Connect'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === key}
                  onClick={() => setActiveTab(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === key
                      ? 'bg-[#A80030] text-white'
                      : 'text-neutral-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:text-white bg-white/10 hover:bg-white/15 rounded-md transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-white/15 hover:bg-white/25 rounded-md transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{fileName}</span>
              </button>
            </div>
          </div>

          <pre className="p-5 overflow-x-auto text-[12.5px] leading-relaxed font-mono text-[#F4F4F2] max-h-[420px] overflow-y-auto">
            <code>{activeText}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
