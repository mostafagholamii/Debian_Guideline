import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

interface HeaderProps {
  onOpenChecklist: () => void;
  checklistDoneCount: number;
  checklistTotalCount: number;
}

export function Header({
  onOpenChecklist,
  checklistDoneCount,
  checklistTotalCount,
}: HeaderProps) {
  const { t } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '#journey', label: t('navJourney') },
    { href: '#maintenance', label: t('navMaintenance') },
    { href: '#smb-sharing', label: t('navSmb') },
    { href: '#my-docs', label: t('navDocs') },
    { href: '#terminal-lab', label: t('navLab') },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F6F6F5]/95 dark:bg-[#111214]/95 backdrop-blur-sm border-b border-[#E1E1DC] dark:border-[#24272D]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-[#18191B] dark:text-[#EDEDEF] whitespace-nowrap shrink-0 hover:text-[#A80030] dark:hover:text-[#E0486A] transition-colors"
        >
          {t('brand')}
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A4E54] dark:text-[#A5AAB2]"
          aria-label="Primary navigation"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-[#18191B] dark:hover:text-white underline-offset-8 hover:underline decoration-[#A80030] dark:decoration-[#E0486A] transition-colors whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenChecklist}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#A80030] hover:bg-[#8C0028] dark:bg-[#C71E46] dark:hover:bg-[#A8163A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            {t('checklistCta')} ({checklistDoneCount}/{checklistTotalCount})
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#18191B] dark:text-[#EDEDEF] hover:bg-black/5 dark:hover:bg-white/10 rounded-md transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E1E1DC] dark:border-[#24272D] bg-[#F6F6F5] dark:bg-[#111214] px-5 py-4">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-2 text-sm font-medium text-[#18191B] dark:text-[#EDEDEF] hover:text-[#A80030] dark:hover:text-[#E0486A] transition-colors"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenChecklist();
              }}
              className="mt-2 w-full py-2.5 px-4 text-sm font-medium text-white bg-[#A80030] hover:bg-[#8C0028] rounded-md transition-colors text-center tabular-nums cursor-pointer"
            >
              {t('checklistCta')} ({checklistDoneCount}/{checklistTotalCount})
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
