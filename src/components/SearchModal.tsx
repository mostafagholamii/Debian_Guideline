import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import {
  TERMINAL_COMMANDS,
  RECOVERY_SCENARIOS,
} from '../data/debianGuideData';
import type { ExtendedPillar, UserDoc } from '../data/guideExtensions';
import { ALL_MAINTENANCE_PILLARS } from './MaintenancePillarSection';

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  section: string;
  action: () => void;
}

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  userDocs: UserDoc[];
  onJumpToPillar: (id: ExtendedPillar['id']) => void;
  onRunInLab: (cmd: string) => void;
}

export function SearchModal({
  open,
  onClose,
  userDocs,
  onJumpToPillar,
  onRunInLab,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const allItems = useMemo<SearchResult[]>(() => {
    const items: SearchResult[] = [];

    for (const pillar of ALL_MAINTENANCE_PILLARS) {
      for (const step of pillar.steps) {
        items.push({
          id: `step-${step.id}`,
          title: step.title,
          subtitle: step.command,
          section: pillar.label,
          action: () => {
            onJumpToPillar(pillar.id);
            onClose();
          },
        });
      }
    }

    for (const doc of userDocs) {
      items.push({
        id: `doc-${doc.id}`,
        title: doc.title,
        subtitle: doc.content.replace(/[#`*]/g, '').slice(0, 90),
        section: `My Docs · ${doc.category}`,
        action: () => {
          document.getElementById('my-docs')?.scrollIntoView({ behavior: 'smooth' });
          onClose();
        },
      });
    }

    for (const cmd of TERMINAL_COMMANDS) {
      items.push({
        id: `cmd-${cmd.id}`,
        title: `${cmd.command} — ${cmd.title}`,
        subtitle: cmd.description,
        section: cmd.category,
        action: () => {
          if (cmd.labCommand) {
            onRunInLab(cmd.labCommand);
          } else {
            document.getElementById('commands')?.scrollIntoView({ behavior: 'smooth' });
          }
          onClose();
        },
      });
    }

    for (const rec of RECOVERY_SCENARIOS) {
      items.push({
        id: `rec-${rec.id}`,
        title: rec.symptom,
        subtitle: rec.likelyCause,
        section: 'Recovery',
        action: () => {
          document.getElementById('recovery')?.scrollIntoView({ behavior: 'smooth' });
          onClose();
        },
      });
    }

    return items;
  }, [onJumpToPillar, onRunInLab, onClose, userDocs]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 8);
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.section.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [query, allItems]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search Debian Field Guide"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl rounded-xl bg-white dark:bg-[#17191D] border border-[#DFDFDA] dark:border-[#2B2F37] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#ECECE8] dark:border-[#262930]">
          <Search className="w-4 h-4 text-[#747982] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a topic or command (e.g. autoremove, journalctl, lock)..."
            className="flex-1 min-w-0 bg-transparent text-sm text-[#18191B] dark:text-[#EDEDEF] placeholder:text-[#7A7F88] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#747982] hover:text-[#18191B] dark:hover:text-white rounded cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto divide-y divide-[#F0EFEA] dark:divide-[#23262D]">
          {results.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#6B7078] dark:text-[#9CA3AF]">
              No matching guide entries found for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="w-full text-left px-4 py-3 hover:bg-[#F7F7F4] dark:hover:bg-white/[0.04] transition-colors flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2 mb-0.5">
                    <span className="text-sm font-medium text-[#18191B] dark:text-[#EDEDEF] truncate">
                      {item.title}
                    </span>
                    <span className="text-xs text-[#747982] dark:text-[#9CA3AF] shrink-0">
                      {item.section}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-[#5D626A] dark:text-[#9CA3AF] truncate">
                    {item.subtitle}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#9FA4AC] shrink-0" aria-hidden="true" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
