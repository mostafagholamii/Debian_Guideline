import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Play,
  Search,
  X,
} from 'lucide-react';
import {
  COMMAND_CATEGORIES,
  GUIDE_IMAGES,
  TERMINAL_COMMANDS,
  type CommandCategory,
} from '../data/debianGuideData';
import { ImageWithFallback } from './ImageWithFallback';
import { InlineCodeText } from './InlineCodeText';

interface CommandDirectoryProps {
  bookmarkedIds: string[];
  onToggleBookmark: (id: string) => void;
  onRunInLab: (command: string) => void;
}

export function CommandDirectory({
  bookmarkedIds,
  onToggleBookmark,
  onRunInLab,
}: CommandDirectoryProps) {
  const [selectedCategory, setSelectedCategory] = useState<CommandCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>('cmd-df');

  const filteredCommands = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return TERMINAL_COMMANDS.filter((item) => {
      if (showSavedOnly && !bookmarkedIds.includes(item.id)) return false;
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (!query) return true;
      return (
        item.command.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    });
  }, [selectedCategory, searchQuery, showSavedOnly, bookmarkedIds]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <section
      id="commands"
      className="py-16 sm:py-24 border-t border-[#E1E1DC] dark:border-[#24272D]"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end mb-10">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-3">
              Beginner Terminal Reference
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#18191B] dark:text-[#EDEDEF] mb-4">
              Essential terminal commands in plain English
            </h2>
            <p className="text-base leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2] max-w-[62ch]">
              You do not need to memorize hundreds of flags. Filter by task, click any row to view
              sample Debian output and beginner tips, or save your favorites for quick lookup.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[16/9] lg:aspect-[16/8] w-full rounded-xl overflow-hidden border border-[#E1E1DC] dark:border-[#24272D]">
              <ImageWithFallback
                src={GUIDE_IMAGES.terminal}
                alt="Mechanical keyboard and open dotted notebook sketching a directory tree diagram"
                fallbackTitle="Terminal Command Reference"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#747982] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search commands (e.g. apt, df, journalctl, permissions)..."
              aria-label="Search terminal commands"
              className="w-full pl-10 pr-9 py-2.5 text-sm rounded-lg bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF] placeholder:text-[#7A7F88] focus:border-[#A80030] dark:focus:border-[#E0486A] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#747982] hover:text-[#18191B] dark:hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSavedOnly((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              showSavedOnly
                ? 'bg-[#A80030] text-white border-[#A80030] dark:bg-[#C71E46] dark:border-[#C71E46]'
                : 'bg-white dark:bg-[#17191D] text-[#4A4E54] dark:text-[#A5AAB2] border-[#D8D8D2] dark:border-[#2B2F37] hover:text-[#18191B] dark:hover:text-white'
            }`}
            aria-pressed={showSavedOnly}
          >
            <Bookmark className="w-4 h-4" aria-hidden="true" />
            <span>Saved ({bookmarkedIds.length})</span>
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-6"
          role="tablist"
          aria-label="Filter commands by category"
        >
          {COMMAND_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#18191B] text-white dark:bg-[#EDEDEF] dark:text-[#111214]'
                    : 'bg-[#EAEAE6] text-[#4A4E54] hover:text-[#18191B] dark:bg-[#1C1F25] dark:text-[#A5AAB2] dark:hover:text-white'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Command List (Single-elevation structured ledger) */}
        <div className="rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] divide-y divide-[#ECECE8] dark:divide-[#23262D] overflow-hidden">
          {filteredCommands.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <p className="text-sm font-medium text-[#18191B] dark:text-[#EDEDEF] mb-1">
                No commands match your current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setShowSavedOnly(false);
                }}
                className="text-sm text-[#A80030] dark:text-[#E0486A] hover:underline cursor-pointer mt-1"
              >
                Reset filters
              </button>
            </div>
          ) : (
            filteredCommands.map((item) => {
              const isExpanded = expandedId === item.id;
              const isSaved = bookmarkedIds.includes(item.id);
              const isCopied = copiedId === item.id;
              return (
                <div key={item.id} className="transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-[#FAF9F7] dark:hover:bg-white/[0.02]">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                      aria-expanded={isExpanded}
                    >
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-1">
                        <code className="font-mono text-sm font-semibold text-[#18191B] dark:text-[#F4F4F2]">
                          {item.command}
                        </code>
                        <span className="text-xs text-[#6B7078] dark:text-[#9CA3AF]">
                          {item.category}
                        </span>
                        <span className="text-xs text-[#9FA4AC]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-[#6B7078] dark:text-[#9CA3AF]">
                          {item.safety === 'root'
                            ? 'Uses sudo'
                            : item.safety === 'caution'
                            ? 'Use with care'
                            : 'Safe read-only'}
                        </span>
                      </div>
                      <p className="text-sm text-[#4A4E54] dark:text-[#A5AAB2] line-clamp-1">
                        {item.title} — <InlineCodeText text={item.description} />
                      </p>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.labCommand && (
                        <button
                          type="button"
                          onClick={() => onRunInLab(item.labCommand!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#18191B] dark:text-[#EDEDEF] hover:bg-[#ECECE7] dark:hover:bg-white/10 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                          title="Run in practice terminal"
                        >
                          <Play className="w-3.5 h-3.5 text-[#A80030] dark:text-[#E0486A]" aria-hidden="true" />
                          <span>Try</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.example)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4A4E54] dark:text-[#A5AAB2] hover:text-[#18191B] dark:hover:text-white hover:bg-[#ECECE7] dark:hover:bg-white/10 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        aria-label={`Copy ${item.example}`}
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(item.id)}
                        className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                          isSaved
                            ? 'text-[#A80030] dark:text-[#E0486A] bg-[#FAF2F4] dark:bg-[#2A171D]'
                            : 'text-[#6B7078] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white hover:bg-[#ECECE7] dark:hover:bg-white/10'
                        }`}
                        aria-label={isSaved ? 'Remove bookmark' : 'Save command'}
                        aria-pressed={isSaved}
                      >
                        <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 pb-5 pt-1 bg-[#FAF9F7] dark:bg-[#131519] border-t border-[#F0EFEA] dark:border-[#202329]">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-3">
                        <div className="lg:col-span-6 space-y-2.5">
                          <p className="text-sm leading-relaxed text-[#383C42] dark:text-[#C9CDD4]">
                            <InlineCodeText text={item.description} />
                          </p>
                          <p className="text-xs leading-relaxed text-[#5D626A] dark:text-[#9CA3AF]">
                            <span className="font-semibold text-[#18191B] dark:text-[#EDEDEF]">
                              Beginner tip:{' '}
                            </span>
                            <InlineCodeText text={item.tip} />
                          </p>
                        </div>
                        <div className="lg:col-span-6">
                          <pre className="rounded-lg bg-[#16181C] dark:bg-[#0B0C0F] text-[#F4F4F2] p-3.5 text-xs leading-relaxed font-mono overflow-x-auto border border-[#262930]">
                            <code>
                              <div className="text-[#F4F4F2] mb-1.5">
                                <span className="text-[#E0486A] select-none mr-2">$</span>
                                {item.example}
                              </div>
                              <div className="text-neutral-400">{item.outputPreview}</div>
                            </code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
