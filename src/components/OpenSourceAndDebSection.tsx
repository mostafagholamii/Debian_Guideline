import { useMemo, useState } from 'react';
import { Check, Copy, Download, Package } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

type FileTab = 'script' | 'control' | 'desktop' | 'license' | 'readme';

export function OpenSourceAndDebSection() {
  const { t } = useI18n();
  const [pkgName, setPkgName] = useState('debian-guideline');
  const [version, setVersion] = useState('1.0.0');
  const [maintainer, setMaintainer] = useState('Debian_Guideline Contributors <parsaghlmi@gmail.com>');
  const [repoUrl, setRepoUrl] = useState('https://github.com/parsaghlmi/Debian_Guideline');
  const [activeTab, setActiveTab] = useState<FileTab>('script');
  const [copied, setCopied] = useState(false);

  const safePkg = useMemo(
    () => pkgName.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-') || 'debian-guideline',
    [pkgName]
  );

  const safeVersion = useMemo(
    () => version.replace(/[^a-zA-Z0-9.+~-]/g, '') || '1.0.0',
    [version]
  );

  const generatedFiles: Record<FileTab, { filename: string; content: string }> = useMemo(() => {
    const buildDir = `${safePkg}_${safeVersion}_all`;

    const script = `#!/usr/bin/env bash
set -euo pipefail

# Build static web assets first
npm run build

PKG_DIR="build/${buildDir}"
rm -rf "$PKG_DIR"
mkdir -p "$PKG_DIR/DEBIAN"
mkdir -p "$PKG_DIR/usr/share/${safePkg}"
mkdir -p "$PKG_DIR/usr/bin"
mkdir -p "$PKG_DIR/usr/share/applications"
mkdir -p "releases"

# Copy built app and launcher files
cp -r dist/* "$PKG_DIR/usr/share/${safePkg}/"
sed "s/^Version:.*/Version: ${safeVersion}/" packaging/control > "$PKG_DIR/DEBIAN/control"
install -m 755 packaging/${safePkg}-launcher.py "$PKG_DIR/usr/bin/${safePkg}"
install -m 644 packaging/${safePkg}.desktop "$PKG_DIR/usr/share/applications/"

# Package into a lightweight architecture-independent .deb
dpkg-deb --build --root-owner-group "$PKG_DIR" "releases/${buildDir}.deb"
echo "Created releases/${buildDir}.deb"
echo "Install locally with: sudo apt install ./releases/${buildDir}.deb"`;

    const control = `Package: ${safePkg}
Version: ${safeVersion}
Section: doc
Priority: optional
Architecture: all
Maintainer: ${maintainer}
Depends: python3
Homepage: ${repoUrl}
Description: Debian_Guideline interactive beginner guide and Terminal Lab
 Offline-friendly field guide covering safe apt updates, dependency cleanup,
 disk space checks, systemd logs, SMB/UFW unit sharing, and a gamified
 learning journey with 14 UI languages.`;

    const desktop = `[Desktop Entry]
Name=Debian_Guideline
Comment=Interactive Debian beginner guide & Terminal Lab
Exec=/usr/bin/${safePkg}
Icon=help-browser
Terminal=false
Type=Application
Categories=Education;Documentation;System;`;

    const license = `MIT License

Copyright (c) ${new Date().getFullYear()} ${maintainer.replace(/<.*?>/g, '').trim() || 'Contributors'}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

    const readme = `# Debian_Guideline

Interactive beginner guide for Debian 12 & 13: safe updates, dependency cleanup,
disk space checks, journalctl logs, SMB/UFW unit sharing, custom Markdown notes,
a simulated Terminal Lab, and 14 selectable languages (including RTL).

## Run locally

\`\`\`bash
npm install
npm run dev
\`\`\`

## Build a .deb package

Save the generated control and desktop files into \`packaging/\`, then run:

\`\`\`bash
chmod +x build-deb.sh
./build-deb.sh
sudo apt install ./build/${buildDir}.deb
\`\`\`

## Contribute translations

Open **Languages & Translations** inside the app, click **Export JSON**,
translate the values, and submit a pull request adding your language pack.

## License

MIT — see [LICENSE](./LICENSE).
Repository: ${repoUrl}`;

    return {
      script: { filename: 'build-deb.sh', content: script },
      control: { filename: 'packaging/control', content: control },
      desktop: { filename: `packaging/${safePkg}.desktop`, content: desktop },
      license: { filename: 'LICENSE', content: license },
      readme: { filename: 'README.md', content: readme },
    };
  }, [safePkg, safeVersion, maintainer, repoUrl]);

  const activeFile = generatedFiles[activeTab];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = activeFile.content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleDownload = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.filename.split('/').pop() || 'file.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="open-source"
      className="py-16 sm:py-24 border-t border-[#E1E1DC] dark:border-[#24272D] bg-[#F1F1EE]/60 dark:bg-[#14161A]/60"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="mb-10 max-w-[68ch]">
          <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-3">
            {t('debEyebrow')}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#18191B] dark:text-[#EDEDEF] mb-3">
            {t('debTitle')}
          </h2>
          <p className="text-base leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2]">
            {t('debSubtitle')}
          </p>
        </div>

        {/* Distribution Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
          <article className="rounded-xl bg-white dark:bg-[#17191D] border border-[#A80030] dark:border-[#E0486A] p-5">
            <span className="text-xs font-medium text-[#A80030] dark:text-[#E0486A]">
              Recommended primary
            </span>
            <h3 className="font-display text-xl font-semibold text-[#18191B] dark:text-[#EDEDEF] mt-1 mb-2">
              Hosted Web App
            </h3>
            <p className="text-xs leading-relaxed text-[#5D626A] dark:text-[#9CA3AF]">
              Instant updates for all countries, works on Linux, Windows, macOS, and phones with zero install friction. Best for GitHub Pages, Netlify, or Cloud Run.
            </p>
          </article>

          <article className="rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-5">
            <span className="text-xs font-medium text-[#6B7078] dark:text-[#9CA3AF]">
              Great optional release
            </span>
            <h3 className="font-display text-xl font-semibold text-[#18191B] dark:text-[#EDEDEF] mt-1 mb-2">
              Offline .deb Docs Package
            </h3>
            <p className="text-xs leading-relaxed text-[#5D626A] dark:text-[#9CA3AF]">
              Very small (~1 MB) because it installs the static HTML/JS into /usr/share and opens in the user’s browser. Ideal for offline Debian labs and air-gapped offices.
            </p>
          </article>

          <article className="rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-5">
            <span className="text-xs font-medium text-[#6B7078] dark:text-[#9CA3AF]">
              Only if you need native UI
            </span>
            <h3 className="font-display text-xl font-semibold text-[#18191B] dark:text-[#EDEDEF] mt-1 mb-2">
              Tauri / Electron .deb
            </h3>
            <p className="text-xs leading-relaxed text-[#5D626A] dark:text-[#9CA3AF]">
              Bundles a dedicated desktop window. Heavier to build and maintain across architectures, so start with Web + lightweight offline .deb first.
            </p>
          </article>
        </div>

        {/* Interactive .deb & Open-Source File Generator */}
        <div className="rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 border-b border-[#E1E1DC] dark:border-[#262930] bg-[#FAF9F7] dark:bg-[#121418]">
            <label className="block">
              <span className="text-[11px] font-medium text-[#5D626A] dark:text-[#9CA3AF] block mb-1">
                Package name
              </span>
              <input
                type="text"
                value={pkgName}
                onChange={(e) => setPkgName(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-md bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF]"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-[#5D626A] dark:text-[#9CA3AF] block mb-1">
                Version
              </span>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-md bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF]"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-[#5D626A] dark:text-[#9CA3AF] block mb-1">
                Maintainer
              </span>
              <input
                type="text"
                value={maintainer}
                onChange={(e) => setMaintainer(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-md bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF]"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-[#5D626A] dark:text-[#9CA3AF] block mb-1">
                Repository URL
              </span>
              <input
                type="text"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-md bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-[#E1E1DC] dark:border-[#262930]">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'script', label: 'build-deb.sh' },
                  { id: 'control', label: 'debian/control' },
                  { id: 'desktop', label: '.desktop' },
                  { id: 'license', label: 'LICENSE (MIT)' },
                  { id: 'readme', label: 'README.md' },
                ] as { id: FileTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#A80030] text-white'
                      : 'text-[#4A4E54] dark:text-[#A5AAB2] hover:bg-[#F2F2EE] dark:hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#D8D8D2] dark:border-[#2B2F37] text-[#18191B] dark:text-[#EDEDEF] cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t('copiedLabel') : t('copyLabel')}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#18191B] dark:bg-[#EDEDEF] text-white dark:text-[#111214] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t('downloadLabel')}</span>
              </button>
            </div>
          </div>

          <pre
            dir="ltr"
            className="p-5 text-xs font-mono leading-relaxed bg-[#14161A] text-[#E6E8EC] overflow-x-auto text-left"
          >
            <code>{activeFile.content}</code>
          </pre>

          <div className="p-5 border-t border-[#E1E1DC] dark:border-[#262930] bg-[#FAF9F7] dark:bg-[#121418] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="flex gap-2.5">
              <Package className="w-4 h-4 text-[#A80030] dark:text-[#E0486A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#18191B] dark:text-[#EDEDEF]">1. Push to GitHub</p>
                <p className="text-[#5D626A] dark:text-[#9CA3AF] mt-0.5">
                  Create a public repo and add the MIT LICENSE &amp; README.
                </p>
              </div>
            </div>
            <div>
              <p className="font-semibold text-[#18191B] dark:text-[#EDEDEF]">2. Host free web build</p>
              <p className="text-[#5D626A] dark:text-[#9CA3AF] mt-0.5">
                Deploy the Vite <code>dist/</code> folder on GitHub Pages or Cloudflare Pages.
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#18191B] dark:text-[#EDEDEF]">3. Attach a .deb Release</p>
              <p className="text-[#5D626A] dark:text-[#9CA3AF] mt-0.5">
                Run <code>build-deb.sh</code> on Debian/Ubuntu and upload the <code>.deb</code> to GitHub Releases.
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#18191B] dark:text-[#EDEDEF]">4. Invite translations</p>
              <p className="text-[#5D626A] dark:text-[#9CA3AF] mt-0.5">
                Contributors export a JSON pack from the Language modal and open a pull request.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
