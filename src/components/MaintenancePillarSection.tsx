import { useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Monitor, RefreshCw, Server } from 'lucide-react';
import {
  MAINTENANCE_PILLARS,
  GUIDE_IMAGES,
} from '../data/debianGuideData';
import {
  EXTRA_MAINTENANCE_PILLARS,
  PILLAR_ENVIRONMENT_TIPS,
  type DebianEnvironment,
  type ExtendedPillar,
} from '../data/guideExtensions';
import { CodeBlock } from './CodeBlock';
import { ImageWithFallback } from './ImageWithFallback';
import { InlineCodeText } from './InlineCodeText';

export const ALL_MAINTENANCE_PILLARS: ExtendedPillar[] = [
  ...MAINTENANCE_PILLARS,
  ...EXTRA_MAINTENANCE_PILLARS,
];

interface MaintenancePillarSectionProps {
  activePillarId: ExtendedPillar['id'];
  onSelectPillar: (id: ExtendedPillar['id']) => void;
  environment: DebianEnvironment;
  onChangeEnvironment: (env: DebianEnvironment) => void;
  onRunInLab: (command: string) => void;
  completedStepIds: string[];
  onToggleStep: (stepId: string) => void;
}

export function MaintenancePillarSection({
  activePillarId,
  onSelectPillar,
  environment,
  onChangeEnvironment,
  onRunInLab,
  completedStepIds,
  onToggleStep,
}: MaintenancePillarSectionProps) {
  const [showAllComparison, setShowAllComparison] = useState(true);
  const activePillar =
    ALL_MAINTENANCE_PILLARS.find((p) => p.id === activePillarId) ?? ALL_MAINTENANCE_PILLARS[0];
  const envTip = PILLAR_ENVIRONMENT_TIPS[activePillar.id];

  const completedInPillar = activePillar.steps.filter((s) =>
    completedStepIds.includes(s.id)
  ).length;

  return (
    <section
      id="maintenance"
      className="py-16 sm:py-24 border-t border-[#E1E1DC] dark:border-[#24272D]"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        {/* Section Intro */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end mb-12">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-3">
              Core System Maintenance Guide
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#18191B] dark:text-[#EDEDEF] mb-4">
              Four habits that keep Debian steady for years
            </h2>
            <p className="text-base leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2] max-w-[62ch]">
              Select a maintenance area below for step-by-step instructions, safe preview flags,
              and realistic terminal output before you run anything on your own machine.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[16/9] lg:aspect-[16/8] w-full rounded-xl overflow-hidden border border-[#E1E1DC] dark:border-[#24272D]">
              <ImageWithFallback
                src={GUIDE_IMAGES.storage}
                alt="Brushed aluminum and matte black storage drives arranged neatly on pale slate"
                fallbackTitle="Debian Storage & Maintenance"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Environment Switcher + Interactive Segmented Pillar Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <p className="text-xs font-medium text-[#5D626A] dark:text-[#9CA3AF]">
            Tailoring guidance for{' '}
            <span className="text-[#18191B] dark:text-[#EDEDEF] font-semibold">
              Debian {environment === 'desktop' ? 'Desktop / Laptop' : 'Server / VPS'}
            </span>
          </p>
          <div
            className="inline-flex items-center gap-1 p-1 bg-[#EAEAE6] dark:bg-[#191B20] rounded-lg border border-[#DFDFDA] dark:border-[#24272D] self-start sm:self-auto"
            role="group"
            aria-label="Choose Debian setup context"
          >
            <button
              type="button"
              onClick={() => onChangeEnvironment('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                environment === 'desktop'
                  ? 'bg-white dark:bg-[#262930] text-[#18191B] dark:text-white shadow-sm'
                  : 'text-[#4A4E54] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white'
              }`}
              aria-pressed={environment === 'desktop'}
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeEnvironment('server')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                environment === 'server'
                  ? 'bg-white dark:bg-[#262930] text-[#18191B] dark:text-white shadow-sm'
                  : 'text-[#4A4E54] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white'
              }`}
              aria-pressed={environment === 'server'}
            >
              <Server className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Server</span>
            </button>
          </div>
        </div>

        <div
          className="flex items-center gap-1.5 p-1.5 bg-[#EAEAE6] dark:bg-[#191B20] rounded-lg overflow-x-auto mb-10 border border-[#DFDFDA] dark:border-[#24272D]"
          role="tablist"
          aria-label="System maintenance topics"
        >
          {ALL_MAINTENANCE_PILLARS.map((pillar) => {
            const isActive = pillar.id === activePillar.id;
            const doneCount = pillar.steps.filter((s) =>
              completedStepIds.includes(s.id)
            ).length;
            return (
              <button
                key={pillar.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectPillar(pillar.id)}
                className={`flex-1 min-w-[132px] px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-2 ${
                  isActive
                    ? 'bg-white dark:bg-[#262930] text-[#18191B] dark:text-white shadow-sm'
                    : 'text-[#4A4E54] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white'
                }`}
              >
                <span>{pillar.label}</span>
                <span
                  className={`text-xs tabular-nums ${
                    isActive
                      ? 'text-[#A80030] dark:text-[#E0486A]'
                      : 'text-[#747982] dark:text-[#6B7280]'
                  }`}
                >
                  {doneCount}/{pillar.steps.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Pillar Overview Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mb-12 pb-10 border-b border-[#E1E1DC] dark:border-[#24272D]">
          <div className="lg:col-span-7">
            <h3 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#18191B] dark:text-[#EDEDEF] mb-3">
              {activePillar.title}
            </h3>
            <p className="text-base leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2] mb-5 max-w-[65ch]">
              {activePillar.lead}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#5A5F66] dark:text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                {activePillar.recommendedFrequency}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {activePillar.estimatedTime}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {completedInPillar} of {activePillar.steps.length} steps reviewed
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="rounded-lg bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-5">
              <p className="text-xs font-semibold text-[#18191B] dark:text-[#EDEDEF] mb-1.5">
                Key takeaway
              </p>
              <p className="text-sm leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2]">
                <InlineCodeText text={activePillar.keyTakeaway} />
              </p>
            </div>
            <div className="rounded-lg bg-[#FAF2F4] dark:bg-[#231519] border border-[#EAD0D6] dark:border-[#49252E] p-5">
              <p className="text-xs font-semibold text-[#8C0028] dark:text-[#F3A8B9] mb-1.5">
                Golden safety rule
              </p>
              <p className="text-sm leading-relaxed text-[#4F2530] dark:text-[#E8CDD4]">
                <InlineCodeText text={activePillar.goldenRule} />
              </p>
            </div>
            {envTip && (
              <div className="rounded-lg bg-[#F1F5F8] dark:bg-[#151D24] border border-[#D4DFE8] dark:border-[#243442] p-5">
                <p className="text-xs font-semibold text-[#1E4B6E] dark:text-[#8CBEE4] mb-1.5 inline-flex items-center gap-1.5">
                  {environment === 'desktop' ? (
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Server className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {environment === 'desktop' ? 'Desktop tip' : 'Server / SSH tip'}
                  </span>
                </p>
                <p className="text-sm leading-relaxed text-[#2C4050] dark:text-[#C5D8E6]">
                  <InlineCodeText text={envTip[environment]} />
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Ordered Steps */}
        <div className="space-y-10">
          {activePillar.steps.map((step) => {
            const isDone = completedStepIds.includes(step.id);
            return (
              <article
                key={step.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 pb-10 border-b border-[#E7E7E2] dark:border-[#21242A] last:border-b-0 last:pb-0"
              >
                <div className="lg:col-span-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-2">
                      <span className="font-mono text-xs font-medium text-[#A80030] dark:text-[#E0486A] tabular-nums">
                        Step {step.stepNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleStep(step.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          isDone
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#666B73] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white'
                        }`}
                        aria-pressed={isDone}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isDone ? 'Reviewed' : 'Mark reviewed'}</span>
                      </button>
                    </div>
                    <h4 className="font-display text-xl font-semibold text-[#18191B] dark:text-[#EDEDEF] mb-2.5">
                      {step.title}
                    </h4>
                    <p className="text-[15px] leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2] mb-4">
                      <InlineCodeText text={step.summary} />
                    </p>
                    <p className="text-sm leading-relaxed text-[#5D626A] dark:text-[#949AA3]">
                      <span className="font-semibold text-[#18191B] dark:text-[#EDEDEF]">
                        Why it matters:{' '}
                      </span>
                      <InlineCodeText text={step.whyItMatters} />
                    </p>
                  </div>

                  {step.warning && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-[#FAF6EC] dark:bg-[#231F15] border border-[#E9DEC2] dark:border-[#493E23] p-3.5">
                      <AlertCircle
                        className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p className="text-xs leading-relaxed text-[#5C4B1D] dark:text-[#EAD8AB]">
                        <InlineCodeText text={step.warning} />
                      </p>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7 flex flex-col gap-4">
                  <CodeBlock
                    command={step.command}
                    safety={step.safety}
                    safetyLabel={step.safetyLabel}
                    expectedOutput={step.expectedOutput}
                    labCommand={step.labCommand}
                    onRunInLab={onRunInLab}
                  />

                  {step.flags && step.flags.length > 0 && (
                    <div className="rounded-lg bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] divide-y divide-[#ECECE8] dark:divide-[#23262D]">
                      {step.flags.map((item) => (
                        <div
                          key={item.flag}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 px-4 py-2.5 text-sm"
                        >
                          <code className="sm:col-span-4 font-mono text-xs font-medium text-[#A80030] dark:text-[#F07C95] self-center">
                            {item.flag}
                          </code>
                          <span className="sm:col-span-8 text-xs sm:text-[13px] leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2]">
                            <InlineCodeText text={item.meaning} />
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Comparison Matrix Table */}
        {activePillar.comparisonRows && (
          <div className="mt-12 pt-10 border-t border-[#E1E1DC] dark:border-[#24272D]">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h4 className="font-display text-lg font-semibold text-[#18191B] dark:text-[#EDEDEF]">
                Quick comparison: which command should I use?
              </h4>
              <button
                type="button"
                onClick={() => setShowAllComparison((prev) => !prev)}
                className="text-xs font-medium text-[#4A4E54] dark:text-[#A5AAB2] hover:text-[#18191B] dark:hover:text-white cursor-pointer whitespace-nowrap"
              >
                {showAllComparison ? 'Collapse table' : 'Expand table'}
              </button>
            </div>

            {showAllComparison && (
              <div className="overflow-x-auto rounded-lg border border-[#E1E1DC] dark:border-[#262930] bg-white dark:bg-[#17191D]">
                <table className="w-full text-left border-collapse min-w-[620px]">
                  <thead>
                    <tr className="border-b border-[#E1E1DC] dark:border-[#262930] bg-[#F2F2EE] dark:bg-[#1D2026] text-xs font-semibold text-[#4A4E54] dark:text-[#A5AAB2]">
                      <th className="py-3 px-4">Command</th>
                      <th className="py-3 px-4">What it does</th>
                      <th className="py-3 px-4">Best for</th>
                      <th className="py-3 px-4">Risk level</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECECE8] dark:divide-[#23262D] text-sm">
                    {activePillar.comparisonRows.map((row) => (
                      <tr key={row.command}>
                        <td className="py-3 px-4 font-mono text-xs font-medium text-[#18191B] dark:text-[#EDEDEF] whitespace-nowrap">
                          {row.command}
                        </td>
                        <td className="py-3 px-4 text-[#4A4E54] dark:text-[#A5AAB2]">
                          {row.behavior}
                        </td>
                        <td className="py-3 px-4 text-[#4A4E54] dark:text-[#A5AAB2]">
                          {row.bestFor}
                        </td>
                        <td className="py-3 px-4 text-[#18191B] dark:text-[#DCDFE4] font-medium whitespace-nowrap text-xs">
                          {row.riskLevel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
