import { useMemo, useRef, useState } from 'react';
import {
  Download,
  FilePlus2,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
  FolderOpen,
} from 'lucide-react';
import { USER_DOC_CATEGORIES, type UserDoc } from '../data/guideExtensions';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MyDocsLibraryProps {
  docs: UserDoc[];
  onSaveDoc: (doc: UserDoc) => void;
  onImportDocs: (newDocs: UserDoc[]) => void;
  onDeleteDoc: (id: string) => void;
  onRunInLab: (command: string) => void;
}

export function MyDocsLibrary({
  docs,
  onSaveDoc,
  onImportDocs,
  onDeleteDoc,
  onRunInLab,
}: MyDocsLibraryProps) {
  const [selectedId, setSelectedId] = useState<string | null>(docs[0]?.id ?? null);
  const [category, setCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [editorTab, setEditorTab] = useState<'write' | 'preview'>('write');
  const [notice, setNotice] = useState<string | null>(null);

  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState('Maintenance');
  const [draftContent, setDraftContent] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return docs.filter((doc) => {
      if (category !== 'All' && doc.category !== category) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.content.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q)
      );
    });
  }, [docs, category, searchQuery]);

  const activeDoc = docs.find((d) => d.id === selectedId) ?? filteredDocs[0] ?? null;

  const startNewDoc = () => {
    setDraftId(null);
    setDraftTitle('');
    setDraftCategory(category !== 'All' ? category : 'Maintenance');
    setDraftContent(
      `# My Debian Note\n\nPaste or write your own steps here.\n\n\`\`\`bash\nsudo apt update\n\`\`\`\n`
    );
    setEditorTab('write');
    setMode('edit');
  };

  const startEditDoc = (doc: UserDoc) => {
    setDraftId(doc.id);
    setDraftTitle(doc.title);
    setDraftCategory(doc.category);
    setDraftContent(doc.content);
    setEditorTab('write');
    setMode('edit');
  };

  const handleSave = () => {
    const cleanTitle = draftTitle.trim() || 'Untitled Debian Note';
    const doc: UserDoc = {
      id: draftId ?? `doc-${Date.now()}`,
      title: cleanTitle,
      category: draftCategory,
      content: draftContent,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveDoc(doc);
    setSelectedId(doc.id);
    setMode('view');
    showNotice(draftId ? 'Note updated locally.' : 'Note added to your library.');
  };

  const handleMarkdownUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const imported: UserDoc[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const text = await file.text();
      const titleFromFile = file.name.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' ');
      const headingMatch = text.match(/^#\s+(.+)$/m);
      imported.push({
        id: `doc-${Date.now()}-${i}`,
        title: headingMatch ? headingMatch[1].trim() : titleFromFile,
        category: category !== 'All' ? category : 'General',
        content: text,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
    }

    onImportDocs(imported);
    if (imported[0]) {
      setSelectedId(imported[0].id);
      setMode('view');
    }
    showNotice(`Imported ${imported.length} ${imported.length === 1 ? 'document' : 'documents'}.`);
    e.target.value = '';
  };

  const handleDownloadMd = (doc: UserDoc) => {
    const slug = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'note';
    const blob = new Blob([doc.content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportLibraryJson = () => {
    const blob = new Blob([JSON.stringify(docs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'debian-docs-library.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotice('Exported full library backup.');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed)) {
        const validDocs: UserDoc[] = parsed
          .filter((item) => item && typeof item.title === 'string' && typeof item.content === 'string')
          .map((item, idx) => ({
            id: typeof item.id === 'string' ? item.id : `imp-${Date.now()}-${idx}`,
            title: item.title,
            category: typeof item.category === 'string' ? item.category : 'General',
            content: item.content,
            updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString().slice(0, 10),
          }));
        if (validDocs.length > 0) {
          onImportDocs(validDocs);
          setSelectedId(validDocs[0].id);
          setMode('view');
          showNotice(`Restored ${validDocs.length} notes from backup.`);
        }
      }
    } catch {
      showNotice('Could not read JSON backup file.');
    }
    e.target.value = '';
  };

  const handleDelete = (doc: UserDoc) => {
    onDeleteDoc(doc.id);
    if (selectedId === doc.id) {
      const next = docs.find((d) => d.id !== doc.id);
      setSelectedId(next?.id ?? null);
    }
    setMode('view');
    showNotice('Removed note from library.');
  };

  return (
    <section
      id="my-docs"
      className="py-16 sm:py-24 border-t border-[#E1E1DC] dark:border-[#24272D]"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-3">
              Personal Debian Library
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#18191B] dark:text-[#EDEDEF] mb-3">
              Import and organize your own Debian docs
            </h2>
            <p className="text-base leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2] max-w-[60ch]">
              Upload <code className="font-mono text-sm">.md</code> or <code className="font-mono text-sm">.txt</code> files or paste Markdown notes directly. Everything stays stored
              locally in your browser, with searchable text and copyable code blocks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".md,.markdown,.txt"
              onChange={handleMarkdownUpload}
              className="sr-only"
              aria-label="Upload Markdown or text files"
            />
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              onChange={handleImportJson}
              className="sr-only"
              aria-label="Import library JSON backup"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#18191B] dark:text-[#EDEDEF] bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] hover:border-[#A80030] dark:hover:border-[#E0486A] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Upload .md / .txt</span>
            </button>
            <button
              type="button"
              onClick={startNewDoc}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#A80030] hover:bg-[#8C0028] dark:bg-[#C71E46] dark:hover:bg-[#A8163A] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              <span>New note</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="mb-5 rounded-lg bg-[#FAF2F4] dark:bg-[#231519] border border-[#EAD0D6] dark:border-[#49252E] px-4 py-2.5 text-sm text-[#8C0028] dark:text-[#F3A8B9] flex items-center justify-between">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-0.5 hover:opacity-70 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Library List */}
          <div className="lg:col-span-4 rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] overflow-hidden">
            <div className="p-4 border-b border-[#ECECE8] dark:border-[#23262D] space-y-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#747982] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter my notes..."
                  aria-label="Filter personal Debian notes"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#F6F6F5] dark:bg-[#111214] border border-[#DFDFDA] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF] placeholder:text-[#7A7F88] focus:border-[#A80030] dark:focus:border-[#E0486A]"
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {USER_DOC_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      category === cat
                        ? 'bg-[#18191B] text-white dark:bg-[#EDEDEF] dark:text-[#111214]'
                        : 'text-[#5D626A] dark:text-[#9CA3AF] hover:bg-[#ECECE8] dark:hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[420px] overflow-y-auto divide-y divide-[#ECECE8] dark:divide-[#23262D]">
              {filteredDocs.length === 0 ? (
                <div className="py-10 px-5 text-center space-y-2">
                  <FolderOpen className="w-6 h-6 text-[#9FA4AC] mx-auto" aria-hidden="true" />
                  <p className="text-sm text-[#5D626A] dark:text-[#9CA3AF]">
                    No notes match this filter.
                  </p>
                </div>
              ) : (
                filteredDocs.map((doc) => {
                  const isActive = mode === 'view' && activeDoc?.id === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(doc.id);
                        setMode('view');
                      }}
                      className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#FAF2F4] dark:bg-[#231519]'
                          : 'hover:bg-[#FAF9F7] dark:hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="text-sm font-medium text-[#18191B] dark:text-[#EDEDEF] truncate">
                        {doc.title}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-[#6B7078] dark:text-[#9CA3AF]">
                        <span>{doc.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{doc.updatedAt}</span>
                        {doc.isSample && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Sample</span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-3 border-t border-[#ECECE8] dark:border-[#23262D] bg-[#FAF9F7] dark:bg-[#131519] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleExportLibraryJson}
                className="text-[#4A4E54] dark:text-[#A5AAB2] hover:text-[#18191B] dark:hover:text-white cursor-pointer"
              >
                Export JSON backup
              </button>
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="text-[#4A4E54] dark:text-[#A5AAB2] hover:text-[#18191B] dark:hover:text-white cursor-pointer"
              >
                Import backup
              </button>
            </div>
          </div>

          {/* Right Reader / Editor Pane */}
          <div className="lg:col-span-8 rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] min-h-[460px] flex flex-col">
            {mode === 'edit' ? (
              <>
                <div className="p-5 border-b border-[#ECECE8] dark:border-[#23262D] flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="Document title (e.g. Nginx Setup Notes)"
                    aria-label="Document title"
                    className="flex-1 min-w-0 px-3.5 py-2 text-sm font-medium rounded-md bg-[#F6F6F5] dark:bg-[#111214] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF]"
                  />
                  <select
                    value={draftCategory}
                    onChange={(e) => setDraftCategory(e.target.value)}
                    aria-label="Document category"
                    className="px-3 py-2 text-sm rounded-md bg-[#F6F6F5] dark:bg-[#111214] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF]"
                  >
                    {USER_DOC_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="px-5 py-2 border-b border-[#ECECE8] dark:border-[#23262D] flex items-center justify-between bg-[#FAF9F7] dark:bg-[#131519]">
                  <div className="flex items-center gap-1 p-0.5 bg-[#EAEAE6] dark:bg-[#1D2026] rounded-md">
                    <button
                      type="button"
                      onClick={() => setEditorTab('write')}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                        editorTab === 'write'
                          ? 'bg-white dark:bg-[#2A2E37] text-[#18191B] dark:text-white shadow-sm'
                          : 'text-[#5D626A] dark:text-[#9CA3AF]'
                      }`}
                    >
                      Write Markdown
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorTab('preview')}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                        editorTab === 'preview'
                          ? 'bg-white dark:bg-[#2A2E37] text-[#18191B] dark:text-white shadow-sm'
                          : 'text-[#5D626A] dark:text-[#9CA3AF]'
                      }`}
                    >
                      Preview
                    </button>
                  </div>
                  <span className="text-xs text-[#747982] dark:text-[#9CA3AF]">
                    Supports # headings, lists, `code`, and ```bash blocks
                  </span>
                </div>

                <div className="flex-1 p-5">
                  {editorTab === 'write' ? (
                    <textarea
                      value={draftContent}
                      onChange={(e) => setDraftContent(e.target.value)}
                      placeholder="Paste or type your Debian Markdown documentation here..."
                      className="w-full h-[300px] p-4 font-mono text-sm leading-relaxed rounded-lg bg-[#FAF9F7] dark:bg-[#111214] border border-[#E1E1DC] dark:border-[#262930] text-[#18191B] dark:text-[#EDEDEF] focus:border-[#A80030] dark:focus:border-[#E0486A] resize-y"
                    />
                  ) : (
                    <div className="min-h-[300px]">
                      <MarkdownRenderer markdown={draftContent} onRunInLab={onRunInLab} />
                    </div>
                  )}
                </div>

                <div className="px-5 py-4 border-t border-[#ECECE8] dark:border-[#23262D] flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMode('view')}
                    className="px-4 py-2 text-sm font-medium text-[#4A4E54] dark:text-[#A5AAB2] hover:text-[#18191B] dark:hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#A80030] hover:bg-[#8C0028] dark:bg-[#C71E46] dark:hover:bg-[#A8163A] rounded-md transition-colors cursor-pointer"
                  >
                    Save note
                  </button>
                </div>
              </>
            ) : activeDoc ? (
              <>
                <div className="px-6 py-4 border-b border-[#ECECE8] dark:border-[#23262D] flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-semibold text-[#18191B] dark:text-[#EDEDEF] truncate">
                      {activeDoc.title}
                    </h3>
                    <p className="text-xs text-[#6B7078] dark:text-[#9CA3AF] mt-0.5">
                      {activeDoc.category} · Updated {activeDoc.updatedAt}
                      {activeDoc.isSample ? ' · Sample note (editable)' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditDoc(activeDoc)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#18191B] dark:text-[#EDEDEF] hover:bg-[#ECECE8] dark:hover:bg-white/10 rounded-md transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadMd(activeDoc)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#18191B] dark:text-[#EDEDEF] hover:bg-[#ECECE8] dark:hover:bg-white/10 rounded-md transition-colors cursor-pointer"
                      aria-label="Download note as Markdown"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>.md</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(activeDoc)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#8C0028] dark:text-[#F3A8B9] hover:bg-[#FAF2F4] dark:hover:bg-[#2A171D] rounded-md transition-colors cursor-pointer"
                      aria-label="Delete note"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="p-6 flex-1 overflow-x-auto">
                  <MarkdownRenderer markdown={activeDoc.content} onRunInLab={onRunInLab} />
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-3">
                <FolderOpen className="w-8 h-8 text-[#9FA4AC]" aria-hidden="true" />
                <p className="text-sm font-medium text-[#18191B] dark:text-[#EDEDEF]">
                  Your personal Debian library is empty
                </p>
                <p className="text-xs text-[#6B7078] dark:text-[#9CA3AF] max-w-xs">
                  Upload existing `.md` or `.txt` documentation files, or create a new note to keep
                  all your Debian commands in one place.
                </p>
                <button
                  type="button"
                  onClick={startNewDoc}
                  className="mt-2 px-4 py-2 text-sm font-medium text-white bg-[#A80030] hover:bg-[#8C0028] rounded-md transition-colors cursor-pointer"
                >
                  Create your first note
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
