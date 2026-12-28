import { useMemo, useRef, useState } from 'react';
import { Check, Download, Globe, RotateCcw, Search, Upload, X } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { useI18n } from '../i18n/I18nContext';

interface LanguageModalProps {
  open: boolean;
  onClose: () => void;
}

export function LanguageModal({ open, onClose }: LanguageModalProps) {
  const {
    lang,
    setLang,
    t,
    customOverrides,
    importCustomPack,
    clearCustomPack,
    exportCurrentPack,
  } = useI18n();
  const [query, setQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      (l) =>
        l.nativeName.toLowerCase().includes(q) ||
        l.englishName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  const handleExport = () => {
    const json = exportCurrentPack();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `debian-field-guide-${lang}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ ok: true, text: `Exported debian-field-guide-${lang}.json` });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = importCustomPack(content);
      if (result.ok) {
        setStatusMessage({
          ok: true,
          text: `Imported ${result.count} translated strings.`,
        });
      } else {
        setStatusMessage({ ok: false, text: result.error ?? 'Could not import JSON.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={t('langModalTitle')}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E1E1DC] dark:border-[#262930]">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#A80030] dark:text-[#E0486A] mb-1">
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{SUPPORTED_LANGUAGES.length} built-in languages</span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#18191B] dark:text-[#EDEDEF]">
              {t('langModalTitle')}
            </h2>
            <p className="text-xs text-[#5D626A] dark:text-[#9CA3AF] mt-1 leading-relaxed">
              {t('langModalSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-[#5D626A] hover:text-[#18191B] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            aria-label={t('closeLabel')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#747982] absolute top-1/2 -translate-y-1/2 start-3.5"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('langSearchPlaceholder')}
              className="w-full ps-10 pe-4 py-2.5 text-sm rounded-lg bg-[#F6F6F5] dark:bg-[#111214] border border-[#E1E1DC] dark:border-[#262930] text-[#18191B] dark:text-[#EDEDEF] focus:outline-none focus:border-[#A80030] dark:focus:border-[#E0486A]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {filtered.map((item) => {
              const active = item.code === lang;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    setLang(item.code);
                    setStatusMessage({
                      ok: true,
                      text: `${item.nativeName} (${item.englishName}) active`,
                    });
                  }}
                  className={`text-start p-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-[#FAF2F4] dark:bg-[#231519] border-[#A80030] dark:border-[#E0486A]'
                      : 'bg-[#FAF9F7] dark:bg-[#121418] border-[#E1E1DC] dark:border-[#262930] hover:border-[#BDBDB5] dark:hover:border-[#3D434F]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#18191B] dark:text-[#EDEDEF] truncate">
                      {item.nativeName}
                    </p>
                    <p className="text-[11px] text-[#6B7078] dark:text-[#9CA3AF] truncate">
                      {item.englishName}
                      {item.dir === 'rtl' ? ' · RTL' : ''}
                    </p>
                  </div>
                  {active && (
                    <Check
                      className="w-4 h-4 text-[#A80030] dark:text-[#E0486A] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#E1E1DC] dark:border-[#262930] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF] hover:border-[#A80030] dark:hover:border-[#E0486A] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('langExportJson')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-[#18191B] dark:bg-[#EDEDEF] text-white dark:text-[#111214] hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('langImportJson')}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={handleFileChange}
                />
                {customOverrides && (
                  <button
                    type="button"
                    onClick={() => {
                      clearCustomPack();
                      setStatusMessage({ ok: true, text: 'Custom translation overrides cleared.' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md text-[#A80030] dark:text-[#F07C95] hover:bg-[#FAF2F4] dark:hover:bg-[#231519] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('langResetCustom')}</span>
                  </button>
                )}
              </div>
              {customOverrides && (
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  {t('langCustomActive')}
                </span>
              )}
            </div>

            {statusMessage && (
              <p
                className={`text-xs font-medium ${
                  statusMessage.ok
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-[#A80030] dark:text-[#F07C95]'
                }`}
              >
                {statusMessage.text}
              </p>
            )}

            <p className="text-[11px] text-[#6B7078] dark:text-[#9CA3AF]">
              {t('langEditorNote')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
