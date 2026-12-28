import { useState } from 'react';
import { Check, Copy, Play, ChevronDown, ChevronUp, ShieldCheck, AlertTriangle, Lock } from 'lucide-react';
import type { SafetyLevel } from '../data/debianGuideData';

interface CodeBlockProps {
  command: string;
  safety?: SafetyLevel;
  safetyLabel?: string;
  expectedOutput?: string;
  labCommand?: string;
  onRunInLab?: (command: string) => void;
  compact?: boolean;
}

export function CodeBlock({
  command,
  safety,
  safetyLabel,
  expectedOutput,
  labCommand,
  onRunInLab,
  compact = false,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [showOutput, setShowOutput] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = command;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const renderSafetyMeta = () => {
    if (!safety && !safetyLabel) return null;
    if (safety === 'caution') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-amber-300/90 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{safetyLabel || 'Review before confirming'}</span>
        </span>
      );
    }
    if (safety === 'root') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-[#F3A8B9] whitespace-nowrap">
          <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{safetyLabel || 'Requires sudo'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300/90 whitespace-nowrap">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{safetyLabel || 'Read-only'}</span>
      </span>
    );
  };

  const commandLines = command.split('\n');

  return (
    <div className="rounded-lg bg-[#16181C] dark:bg-[#0D0E11] border border-[#262930] overflow-hidden">
      <div className={`flex items-center justify-between gap-4 border-b border-white/10 ${compact ? 'px-3.5 py-2' : 'px-4 py-2.5'}`}>
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-mono text-neutral-400 whitespace-nowrap">Shell</span>
          {safetyLabel && (
            <>
              <span className="text-neutral-600" aria-hidden="true">·</span>
              {renderSafetyMeta()}
            </>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {labCommand && onRunInLab && (
            <button
              type="button"
              onClick={() => onRunInLab(labCommand)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-neutral-200 hover:text-white hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Run this command in the practice terminal"
            >
              <Play className="w-3 h-3" aria-hidden="true" />
              <span>Run in lab</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-neutral-200 hover:text-white hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={copied ? 'Command copied' : 'Copy command'}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <pre className={`overflow-x-auto text-[13px] leading-relaxed font-mono text-[#F4F4F2] ${compact ? 'px-3.5 py-3' : 'px-4 py-3.5'}`}>
        <code>
          {commandLines.map((line, idx) => (
            <div key={idx} className="whitespace-pre">
              {!line.trim().startsWith('#') && !line.trim().startsWith('[') && (
                <span className="select-none text-[#E0486A] mr-2.5">$</span>
              )}
              <span>{line}</span>
            </div>
          ))}
        </code>
      </pre>

      {expectedOutput && (
        <div className="border-t border-white/10">
          <button
            type="button"
            onClick={() => setShowOutput((prev) => !prev)}
            className="w-full flex items-center justify-between px-4 py-2 text-xs text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.03] transition-colors cursor-pointer"
          >
            <span>{showOutput ? 'Hide sample output' : 'View sample Debian output'}</span>
            {showOutput ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          {showOutput && (
            <pre className="px-4 py-3 bg-[#101216] dark:bg-[#090A0C] text-[12px] leading-relaxed font-mono text-neutral-300 overflow-x-auto border-t border-white/5">
              <code>{expectedOutput}</code>
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
