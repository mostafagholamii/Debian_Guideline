import { useState } from 'react';
import { Check, Copy, RotateCcw, X, Download } from 'lucide-react';
import { INITIAL_CHECKLIST, MAINTENANCE_SCRIPT } from '../data/debianGuideData';
import { InlineCodeText } from './InlineCodeText';

interface ChecklistDrawerProps {
  open: boolean;
  onClose: () => void;
  checkedIds: string[];
  onToggleItem: (id: string) => void;
  onResetAll: () => void;
}

const GROUPS = ['Before You Start', 'Updates & Packages', 'Cleanup', 'Disk & Logs'] as const;

export function ChecklistDrawer({
  open,
  onClose,
  checkedIds,
  onToggleItem,
  onResetAll,
}: ChecklistDrawerProps) {
  const [copiedScript, setCopiedScript] = useState(false);

  if (!open) return null;

  const progressPct = Math.round((checkedIds.length / INITIAL_CHECKLIST.length) * 100);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(MAINTENANCE_SCRIPT);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = MAINTENANCE_SCRIPT;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedScript(true);
    window.setTimeout(() => setCopiedScript(false), 1800);
  };

  const handleDownloadScript = () => {
    const blob = new Blob([MAINTENANCE_SCRIPT], { type: 'text/x-shellscript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'debian-maintenance.sh';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Debian maintenance checklist"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md bg-[#F8F8F6] dark:bg-[#14161A] border-l border-[#E1E1DC] dark:border-[#262930] h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E1E1DC] dark:border-[#262930]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#18191B] dark:text-[#EDEDEF]">
              Maintenance Checklist
            </h2>
            <p className="text-xs text-[#6B7078] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
              {checkedIds.length} of {INITIAL_CHECKLIST.length} completed ({progressPct}%) · Saved locally
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-[#4A4E54] dark:text-[#A5AAB2] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close checklist"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="h-1 bg-[#E7E7E2] dark:bg-[#23262D]">
          <div
            className="h-full bg-[#A80030] dark:bg-[#D62851] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {GROUPS.map((group) => {
            const items = INITIAL_CHECKLIST.filter((item) => item.group === group);
            return (
              <div key={group}>
                <h3 className="text-xs font-semibold text-[#6B7078] dark:text-[#9CA3AF] mb-2.5">
                  {group}
                </h3>
                <div className="divide-y divide-[#ECECE8] dark:divide-[#23262D] border-t border-b border-[#ECECE8] dark:border-[#23262D]">
                  {items.map((item) => {
                    const checked = checkedIds.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className="flex items-start gap-3 py-3 cursor-pointer group"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleItem(item.id)}
                          className="mt-0.5 w-4 h-4 accent-[#A80030] shrink-0 cursor-pointer"
                        />
                        <div className="min-w-0">
                          <span
                            className={`block text-sm font-medium transition-colors ${
                              checked
                                ? 'line-through text-[#7A7F88] dark:text-[#6B7280]'
                                : 'text-[#18191B] dark:text-[#EDEDEF]'
                            }`}
                          >
                            {item.label}
                          </span>
                          <span className="block text-xs text-[#5D626A] dark:text-[#9CA3AF] mt-0.5">
                            <InlineCodeText text={item.detail} />
                          </span>
                          {item.command && (
                            <code className="inline-block mt-1 font-mono text-[11px] text-[#A80030] dark:text-[#F07C95]">
                              {item.command}
                            </code>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-5 border-t border-[#E1E1DC] dark:border-[#262930] bg-white dark:bg-[#17191D] space-y-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyScript}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#A80030] hover:bg-[#8C0028] dark:bg-[#C71E46] dark:hover:bg-[#A8163A] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedScript ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Script copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy bash script</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadScript}
              className="inline-flex items-center justify-center px-3 py-2.5 text-sm font-medium text-[#18191B] dark:text-[#EDEDEF] bg-[#F0F0EC] hover:bg-[#E4E4DE] dark:bg-[#23262D] dark:hover:bg-[#2D313B] rounded-md transition-colors cursor-pointer"
              title="Download debian-maintenance.sh"
              aria-label="Download maintenance bash script"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={onResetAll}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-[#6B7078] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset checklist</span>
          </button>
        </div>
      </div>
    </div>
  );
}
