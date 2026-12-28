import { useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import { InlineCodeText } from './InlineCodeText';

interface MarkdownRendererProps {
  markdown: string;
  onRunInLab?: (command: string) => void;
}

function CodeFence({
  code,
  language,
  onRunInLab,
}: {
  code: string;
  language: string;
  onRunInLab?: (command: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const firstRunnableLine = code
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith('#'));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="my-4 rounded-lg bg-[#16181C] dark:bg-[#0C0D10] border border-[#262930] overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10">
        <span className="font-mono text-[11px] text-neutral-400">
          {language || 'shell'}
        </span>
        <div className="flex items-center gap-2">
          {onRunInLab && firstRunnableLine && (
            <button
              type="button"
              onClick={() => onRunInLab(firstRunnableLine)}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-neutral-300 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer"
            >
              <Play className="w-3 h-3" aria-hidden="true" />
              <span>Run</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-neutral-300 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="p-3.5 overflow-x-auto text-[13px] leading-relaxed font-mono text-[#F4F4F2]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ markdown, onRunInLab }: MarkdownRendererProps) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let keyCounter = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const language = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push(
        <CodeFence
          key={`code-${keyCounter++}`}
          code={codeLines.join('\n')}
          language={language}
          onRunInLab={onRunInLab}
        />
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Headings (H1 - H6)
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2];
      if (level === 1) {
        blocks.push(
          <h3
            key={`h1-${keyCounter++}`}
            className="font-display text-2xl font-semibold text-[#18191B] dark:text-[#EDEDEF] mt-6 first:mt-0 mb-3"
          >
            <InlineCodeText text={content} />
          </h3>
        );
      } else if (level === 2) {
        blocks.push(
          <h4
            key={`h2-${keyCounter++}`}
            className="font-display text-lg font-semibold text-[#18191B] dark:text-[#EDEDEF] mt-5 first:mt-0 mb-2"
          >
            <InlineCodeText text={content} />
          </h4>
        );
      } else {
        blocks.push(
          <h5
            key={`h3-${keyCounter++}`}
            className="font-display text-base font-semibold text-[#18191B] dark:text-[#EDEDEF] mt-4 first:mt-0 mb-1.5"
          >
            <InlineCodeText text={content} />
          </h5>
        );
      }
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push(
        <hr
          key={`hr-${keyCounter++}`}
          className="my-5 border-[#E1E1DC] dark:border-[#262930]"
        />
      );
      i++;
      continue;
    }

    // Blockquote (styled softly with all-around hairline border, never border-l-4)
    if (line.trim().startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <div
          key={`quote-${keyCounter++}`}
          className="my-4 rounded-lg bg-[#F5F5F1] dark:bg-[#1C1F25] border border-[#E1E1DC] dark:border-[#292D36] px-4 py-3 text-sm leading-relaxed text-[#4A4E54] dark:text-[#B8BDC6]"
        >
          <InlineCodeText text={quoteLines.join(' ')} />
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul
          key={`ul-${keyCounter++}`}
          className="my-3 pl-5 list-disc space-y-1.5 text-[15px] leading-relaxed text-[#3D4148] dark:text-[#C5C9D1]"
        >
          {items.map((item, idx) => (
            <li key={idx}>
              <InlineCodeText text={item} />
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol
          key={`ol-${keyCounter++}`}
          className="my-3 pl-5 list-decimal space-y-1.5 text-[15px] leading-relaxed text-[#3D4148] dark:text-[#C5C9D1]"
        >
          {items.map((item, idx) => (
            <li key={idx}>
              <InlineCodeText text={item} />
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (always consume at least one line to prevent infinite loops)
    const paraLines: string[] = [];
    const startIdx = i;
    while (
      i < lines.length &&
      lines[i].trim() &&
      (i === startIdx ||
        (!/^(#{1,6})\s+/.test(lines[i]) &&
          !lines[i].trim().startsWith('```') &&
          !lines[i].trim().startsWith('>') &&
          !/^\s*[-*]\s+/.test(lines[i]) &&
          !/^\s*\d+\.\s+/.test(lines[i]) &&
          !/^(-{3,}|\*{3,})$/.test(lines[i].trim())))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p
        key={`p-${keyCounter++}`}
        className="my-3 first:mt-0 text-[15px] leading-relaxed text-[#3D4148] dark:text-[#C5C9D1]"
      >
        <InlineCodeText text={paraLines.join(' ')} />
      </p>
    );
  }

  return <div>{blocks}</div>;
}
