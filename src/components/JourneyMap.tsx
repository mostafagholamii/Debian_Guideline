import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Lock,
  Sparkles,
  Trophy,
  Unlock,
  Palette,
} from 'lucide-react';
import {
  getRankForEarned,
  JOURNEY_STAGES,
  UNLOCK_PACKS,
  type JourneyStage,
  type UnlockPack,
} from '../data/journeyData';
import { InlineCodeText } from './InlineCodeText';
import { CodeBlock } from './CodeBlock';
import { useI18n } from '../i18n/I18nContext';

export type TerminalThemeId = 'classic' | 'amber' | 'emerald';

interface JourneyMapProps {
  coins: number;
  totalCoinsEarned: number;
  reviewedStepIds: string[];
  completedMissionSteps: string[];
  completedQuizIds: string[];
  unlockedPackIds: string[];
  terminalTheme: TerminalThemeId;
  onAnswerQuiz: (quizId: string, correct: boolean, reward: number) => void;
  onJumpToStage: (stage: JourneyStage) => void;
  onUnlockPack: (pack: UnlockPack) => void;
  onSelectTerminalTheme: (theme: TerminalThemeId) => void;
  onCompleteBossChallenge: (challengeId: string, reward: number) => void;
  completedBossIds: string[];
  onRunInLab: (cmd: string) => void;
}

export function JourneyMap({
  coins,
  totalCoinsEarned,
  reviewedStepIds,
  completedMissionSteps,
  completedQuizIds,
  unlockedPackIds,
  terminalTheme,
  onAnswerQuiz,
  onJumpToStage,
  onUnlockPack,
  onSelectTerminalTheme,
  onCompleteBossChallenge,
  completedBossIds,
  onRunInLab,
}: JourneyMapProps) {
  const { t } = useI18n();
  const [selectedStageId, setSelectedStageId] = useState<string>(JOURNEY_STAGES[0].id);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; text: string } | null>(null);
  const [bossFeedback, setBossFeedback] = useState<{ packId: string; correct: boolean; text: string } | null>(null);
  const [openPackId, setOpenPackId] = useState<string | null>(null);

  const { current: rank, next: nextRank, progressPct } = getRankForEarned(totalCoinsEarned);

  const activeStage =
    JOURNEY_STAGES.find((s) => s.id === selectedStageId) ?? JOURNEY_STAGES[0];
  const quizCompleted = completedQuizIds.includes(activeStage.quiz.id);

  const getStageCompletion = (stage: JourneyStage) => {
    const doneSteps = stage.linkedStepIds.filter((id) => reviewedStepIds.includes(id)).length;
    const doneMission = stage.linkedMissionStepIds.filter((id) =>
      completedMissionSteps.includes(id)
    ).length;
    const quizDone = completedQuizIds.includes(stage.quiz.id) ? 1 : 0;
    const total = stage.linkedStepIds.length + stage.linkedMissionStepIds.length + 1;
    const done = doneSteps + doneMission + quizDone;
    return {
      done,
      total,
      pct: total === 0 ? 0 : Math.round((done / total) * 100),
      complete: done === total,
    };
  };

  const completedStageCount = JOURNEY_STAGES.filter((s) => getStageCompletion(s).complete).length;

  const handleSelectStage = (stage: JourneyStage) => {
    setSelectedStageId(stage.id);
    setSelectedOption(null);
    setFeedback(null);
  };

  const handleSubmitQuiz = () => {
    if (selectedOption === null || quizCompleted) return;
    const isCorrect = selectedOption === activeStage.quiz.correctIndex;
    setFeedback({
      correct: isCorrect,
      text: isCorrect
        ? `Correct! +${activeStage.quiz.coinReward} coins earned. ${activeStage.quiz.explanation}`
        : `Not quite — try another answer. Hint: ${activeStage.quiz.explanation}`,
    });
    if (isCorrect) {
      onAnswerQuiz(activeStage.quiz.id, true, activeStage.quiz.coinReward);
    }
  };

  return (
    <section
      id="journey"
      className="py-16 sm:py-24 border-t border-[#E1E1DC] dark:border-[#24272D] bg-[#F1F1EE]/60 dark:bg-[#14161A]/60"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        {/* Header & Live Coin/Rank Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-3">
              {t('journeyEyebrow')}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#18191B] dark:text-[#EDEDEF] mb-3">
              {t('journeyTitle')}
            </h2>
            <p className="text-base leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2] max-w-[60ch]">
              {t('journeySubtitle')}
            </p>
          </div>

          {/* Crisp Single-Elevation Player Status Deck */}
          <div className="rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-4 sm:min-w-[340px]">
            <div className="flex items-center justify-between gap-6 mb-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#6B7078] dark:text-[#9CA3AF]">
                  <Trophy className="w-3.5 h-3.5 text-[#A80030] dark:text-[#E0486A]" aria-hidden="true" />
                  <span>{rank.name}</span>
                </div>
                <p className="text-xs text-[#747982] dark:text-[#8E949E] mt-0.5 tabular-nums">
                  {completedStageCount} / {JOURNEY_STAGES.length} {t('stagesMastered')}
                </p>
              </div>
              <div className="text-end">
                <div className="inline-flex items-center gap-1.5 font-mono text-lg font-semibold text-[#9A6300] dark:text-amber-300 tabular-nums">
                  <Coins className="w-4 h-4" aria-hidden="true" />
                  <span>{coins}</span>
                </div>
                <p className="text-[11px] text-[#747982] dark:text-[#8E949E]">
                  {t('coinsAvailable')}
                </p>
              </div>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#ECECE8] dark:bg-[#262930] overflow-hidden">
              <div
                className="h-full bg-[#A80030] dark:bg-[#D62851] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#6B7078] dark:text-[#9CA3AF] tabular-nums">
              <span>{totalCoinsEarned} {t('lifetimeCoins')}</span>
              <span>
                {nextRank
                  ? `${nextRank.minCoins - totalCoinsEarned} → ${nextRank.name}`
                  : t('topRankReached')}
              </span>
            </div>
          </div>
        </div>

        {/* Trail Map Strip (7 Connected Stations) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 mb-8">
          {JOURNEY_STAGES.map((stage) => {
            const stat = getStageCompletion(stage);
            const isSelected = stage.id === activeStage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => handleSelectStage(stage)}
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-white dark:bg-[#22262E] border-[#A80030] dark:border-[#E0486A]'
                    : stat.complete
                    ? 'bg-[#F2F8F4] dark:bg-[#13221A] border-[#CBE2D2] dark:border-[#244432]'
                    : 'bg-white dark:bg-[#17191D] border-[#E1E1DC] dark:border-[#262930] hover:border-[#C2C2BA] dark:hover:border-[#3A3F4A]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs text-[#A80030] dark:text-[#E0486A] tabular-nums">
                    {stage.number}
                  </span>
                  {stat.complete ? (
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <span className="font-mono text-[11px] text-[#747982] dark:text-[#9CA3AF] tabular-nums">
                      {stat.pct}%
                    </span>
                  )}
                </div>
                <span className="font-display text-sm font-semibold text-[#18191B] dark:text-[#EDEDEF] leading-tight">
                  {stage.title}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Stage Details + Quick Quiz */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-14 items-stretch">
          <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-xs text-[#A80030] dark:text-[#E0486A] tabular-nums">
                  Stage {activeStage.number}
                </span>
                <span className="text-xs text-[#6B7078] dark:text-[#9CA3AF] tabular-nums">
                  +{activeStage.quiz.coinReward} quiz · +{activeStage.stageCoinBonus} mastery bonus
                </span>
              </div>
              <h3 className="font-display text-2xl font-semibold text-[#18191B] dark:text-[#EDEDEF] mb-2">
                {activeStage.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2] mb-5">
                {activeStage.subtitle}
              </p>

              <div className="space-y-2.5 text-xs mb-6">
                {(() => {
                  const doneSteps = activeStage.linkedStepIds.filter((id) =>
                    reviewedStepIds.includes(id)
                  ).length;
                  const doneLab = activeStage.linkedMissionStepIds.filter((id) =>
                    completedMissionSteps.includes(id)
                  ).length;
                  return (
                    <>
                      <div className="flex items-center justify-between py-2 border-b border-[#ECECE8] dark:border-[#23262D]">
                        <span className="text-[#4A4E54] dark:text-[#A5AAB2]">Guide steps reviewed</span>
                        <span className="font-mono font-medium text-[#18191B] dark:text-[#EDEDEF] tabular-nums">
                          {doneSteps}/{activeStage.linkedStepIds.length}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-[#ECECE8] dark:border-[#23262D]">
                        <span className="text-[#4A4E54] dark:text-[#A5AAB2]">Lab mission steps</span>
                        <span className="font-mono font-medium text-[#18191B] dark:text-[#EDEDEF] tabular-nums">
                          {doneLab}/{activeStage.linkedMissionStepIds.length}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-[#4A4E54] dark:text-[#A5AAB2]">Stage knowledge check</span>
                        <span className="font-medium text-[#18191B] dark:text-[#EDEDEF]">
                          {quizCompleted ? 'Passed' : 'Ready'}
                        </span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onJumpToStage(activeStage)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#A80030] hover:bg-[#8C0028] dark:bg-[#C71E46] dark:hover:bg-[#A8163A] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t('openStageGuide')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href="#terminal-lab"
                className="text-sm font-medium text-[#4A4E54] dark:text-[#A5AAB2] hover:text-[#18191B] dark:hover:text-white transition-colors"
              >
                {t('goToLab')}
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 mb-3">
                <span className="text-xs font-semibold text-[#18191B] dark:text-[#EDEDEF]">
                  {t('stageKnowledgeCheck')}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-[#9A6300] dark:text-amber-300 tabular-nums">
                  <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{quizCompleted ? 'Claimed' : `+${activeStage.quiz.coinReward} coins`}</span>
                </span>
              </div>

              <p className="font-display text-lg font-medium text-[#18191B] dark:text-[#EDEDEF] mb-4">
                <InlineCodeText text={activeStage.quiz.question} />
              </p>

              <div className="space-y-2.5">
                {activeStage.quiz.options.map((option, idx) => {
                  const chosen = selectedOption === idx;
                  const showCorrect = quizCompleted && idx === activeStage.quiz.correctIndex;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={quizCompleted}
                      onClick={() => {
                        setSelectedOption(idx);
                        setFeedback(null);
                      }}
                      className={`w-full text-left px-4 py-3 text-sm rounded-lg border transition-colors cursor-pointer disabled:cursor-default ${
                        showCorrect
                          ? 'bg-[#F2F8F4] dark:bg-[#13221A] border-[#82B893] dark:border-[#346949] text-emerald-900 dark:text-emerald-200 font-medium'
                          : chosen
                          ? 'bg-[#FAF2F4] dark:bg-[#231519] border-[#A80030] dark:border-[#E0486A] text-[#18191B] dark:text-white font-medium'
                          : 'bg-[#FAF9F7] dark:bg-[#121418] border-[#E1E1DC] dark:border-[#262930] text-[#3D4148] dark:text-[#C5C9D1] hover:border-[#B6B6AE] dark:hover:border-[#3D434F]'
                      }`}
                    >
                      <InlineCodeText text={option} />
                    </button>
                  );
                })}
              </div>

              {(feedback || quizCompleted) && (
                <div
                  className={`mt-4 rounded-lg px-4 py-3 text-xs leading-relaxed border ${
                    quizCompleted || feedback?.correct
                      ? 'bg-[#F2F8F4] dark:bg-[#13221A] border-[#CBE2D2] dark:border-[#244432] text-emerald-900 dark:text-emerald-200'
                      : 'bg-[#FAF6EC] dark:bg-[#231F15] border-[#E9DEC2] dark:border-[#493E23] text-[#5C4B1D] dark:text-[#EAD8AB]'
                  }`}
                >
                  <InlineCodeText
                    text={
                      feedback?.text ??
                      `Completed! ${activeStage.quiz.explanation}`
                    }
                  />
                </div>
              )}
            </div>

            {!quizCompleted && (
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  disabled={selectedOption === null}
                  onClick={handleSubmitQuiz}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#18191B] hover:bg-[#2D313A] dark:bg-[#EDEDEF] dark:text-[#111214] dark:hover:bg-white rounded-md transition-colors disabled:opacity-40 cursor-pointer"
                >
                  {t('checkAnswer')}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Explorer's Unlock Shop */}
        <div id="unlock-shop" className="pt-10 border-t border-[#E1E1DC] dark:border-[#24272D]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-1.5">
                {t('shopEyebrow')}
              </p>
              <h3 className="font-display text-2xl font-semibold text-[#18191B] dark:text-[#EDEDEF]">
                {t('shopTitle')}
              </h3>
            </div>
            <div className="inline-flex items-center gap-1.5 text-sm font-mono font-semibold text-[#9A6300] dark:text-amber-300 tabular-nums">
              <Coins className="w-4 h-4" aria-hidden="true" />
              <span>{coins} {t('coinsReady')}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {UNLOCK_PACKS.map((pack) => {
              const unlocked = unlockedPackIds.includes(pack.id);
              const canAfford = coins >= pack.cost;
              const isExpanded = openPackId === pack.id;
              const isActiveTheme = pack.themeId && terminalTheme === pack.themeId;

              return (
                <article
                  key={pack.id}
                  className="rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-2">
                      <span className="text-[#6B7078] dark:text-[#9CA3AF]">
                        {pack.category}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono font-medium tabular-nums ${
                          unlocked
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#9A6300] dark:text-amber-300'
                        }`}
                      >
                        {unlocked ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('unlockedLabel')}</span>
                          </>
                        ) : (
                          <>
                            <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{pack.cost}</span>
                          </>
                        )}
                      </span>
                    </div>

                    <h4 className="font-display text-lg font-semibold text-[#18191B] dark:text-[#EDEDEF] mb-1.5">
                      {pack.title}
                    </h4>
                    <p className="text-xs leading-relaxed text-[#5D626A] dark:text-[#9CA3AF]">
                      <InlineCodeText text={pack.summary} />
                    </p>
                  </div>

                  {!unlocked ? (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        onUnlockPack(pack);
                        if (pack.steps || pack.challenge) setOpenPackId(pack.id);
                      }}
                      className={`w-full inline-flex items-center justify-center gap-2 py-2 px-3.5 text-xs font-medium rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed ${
                        canAfford
                          ? 'bg-[#A80030] hover:bg-[#8C0028] text-white'
                          : 'bg-[#ECECE8] dark:bg-[#23262D] text-[#747982] dark:text-[#6B7280]'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {canAfford
                          ? `Unlock for ${pack.cost} coins`
                          : `Need ${pack.cost - coins} more coins`}
                      </span>
                    </button>
                  ) : pack.themeId ? (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectTerminalTheme(isActiveTheme ? 'classic' : pack.themeId!)
                      }
                      className={`w-full inline-flex items-center justify-center gap-2 py-2 px-3.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        isActiveTheme
                          ? 'bg-[#18191B] text-white dark:bg-[#EDEDEF] dark:text-[#111214] border-transparent'
                          : 'bg-[#FAF9F7] dark:bg-[#121418] text-[#18191B] dark:text-[#EDEDEF] border-[#D8D8D2] dark:border-[#2B2F37]'
                      }`}
                    >
                      <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isActiveTheme ? 'Active in Terminal Lab (reset)' : 'Apply to Terminal Lab'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setOpenPackId(isExpanded ? null : pack.id)}
                      className="w-full inline-flex items-center justify-center gap-2 py-2 px-3.5 text-xs font-medium rounded-md bg-[#F2F8F4] dark:bg-[#13221A] text-emerald-800 dark:text-emerald-300 border border-[#CBE2D2] dark:border-[#244432] cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isExpanded ? t('hidePackBtn') : t('unlockPackBtn')}</span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          {/* Expanded Unlocked Bonus Guide or Boss Challenge */}
          {openPackId && (() => {
            const pack = UNLOCK_PACKS.find((p) => p.id === openPackId);
            if (!pack || !unlockedPackIds.includes(pack.id)) return null;

            if (pack.steps) {
              return (
                <div className="mt-6 rounded-xl bg-white dark:bg-[#17191D] border border-[#CBE2D2] dark:border-[#244432] p-6 space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        Unlocked Bonus Guide
                      </span>
                      <h4 className="font-display text-2xl font-semibold text-[#18191B] dark:text-[#EDEDEF]">
                        {pack.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenPackId(null)}
                      className="text-xs font-medium text-[#5D626A] dark:text-[#9CA3AF] hover:text-[#18191B] dark:hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-5">
                    {pack.steps.map((step, i) => (
                      <div key={step.title} className="space-y-2">
                        <p className="text-sm font-semibold text-[#18191B] dark:text-[#EDEDEF]">
                          0{i + 1}. {step.title}
                        </p>
                        <CodeBlock
                          command={step.command}
                          compact
                          onRunInLab={onRunInLab}
                        />
                        <p className="text-xs text-[#5D626A] dark:text-[#9CA3AF]">
                          <InlineCodeText text={step.note} />
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }

            if (pack.challenge) {
              const bossDone = completedBossIds.includes(pack.challenge.id);
              return (
                <div className="mt-6 rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-medium text-[#A80030] dark:text-[#E0486A]">
                        Boss Rescue Challenge · +{pack.challenge.rewardCoins} coins
                      </span>
                      <h4 className="font-display text-2xl font-semibold text-[#18191B] dark:text-[#EDEDEF]">
                        {pack.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenPackId(null)}
                      className="text-xs font-medium text-[#5D626A] dark:text-[#9CA3AF] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2]">
                    <InlineCodeText text={pack.challenge.prompt} />
                  </p>
                  <p className="font-display text-base font-semibold text-[#18191B] dark:text-[#EDEDEF]">
                    {pack.challenge.question}
                  </p>
                  <div className="space-y-2">
                    {pack.challenge.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={bossDone}
                        onClick={() => {
                          const correct = idx === pack.challenge!.correctIndex;
                          setBossFeedback({
                            packId: pack.id,
                            correct,
                            text: correct
                              ? `Incident resolved! +${pack.challenge!.rewardCoins} coins earned. ${pack.challenge!.explanation}`
                              : `Not quite — remember to stay secure and narrow! Try again.`,
                          });
                          if (correct) {
                            onCompleteBossChallenge(
                              pack.challenge!.id,
                              pack.challenge!.rewardCoins
                            );
                          }
                        }}
                        className={`w-full text-left px-4 py-3 text-sm rounded-lg border transition-colors cursor-pointer ${
                          bossDone && idx === pack.challenge!.correctIndex
                            ? 'bg-[#F2F8F4] dark:bg-[#13221A] border-[#82B893] text-emerald-900 dark:text-emerald-200 font-medium'
                            : 'bg-[#FAF9F7] dark:bg-[#121418] border-[#E1E1DC] dark:border-[#262930] hover:border-[#A80030] dark:hover:border-[#E0486A]'
                        }`}
                      >
                        <code className="font-mono text-xs">{opt}</code>
                      </button>
                    ))}
                  </div>
                  {(bossDone || (bossFeedback && bossFeedback.packId === pack.id)) && (
                    <p
                      className={`text-xs font-medium ${
                        bossDone || bossFeedback?.correct
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      <InlineCodeText
                        text={
                          bossDone
                            ? `Solved! ${pack.challenge.explanation}`
                            : bossFeedback?.text ?? ''
                        }
                      />
                    </p>
                  )}
                </div>
              );
            }
            return null;
          })()}
        </div>
      </div>
    </section>
  );
}
