import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Coins,
  Copy,
  Globe,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import {
  GUIDE_IMAGES,
  INITIAL_CHECKLIST,
  MAINTENANCE_CADENCE,
  RECOVERY_SCENARIOS,
} from './data/debianGuideData';
import {
  SAMPLE_USER_DOCS,
  type DebianEnvironment,
  type ExtendedPillar,
  type UserDoc,
} from './data/guideExtensions';
import { Header } from './components/Header';
import { ImageWithFallback } from './components/ImageWithFallback';
import {
  ALL_MAINTENANCE_PILLARS,
  MaintenancePillarSection,
} from './components/MaintenancePillarSection';
import { CommandDirectory } from './components/CommandDirectory';
import { TerminalLab } from './components/TerminalLab';
import { ChecklistDrawer } from './components/ChecklistDrawer';
import { SearchModal } from './components/SearchModal';
import { CodeBlock } from './components/CodeBlock';
import { InlineCodeText } from './components/InlineCodeText';
import { MyDocsLibrary } from './components/MyDocsLibrary';
import { ScriptBuilder } from './components/ScriptBuilder';
import { PrintableCheatSheet } from './components/PrintableCheatSheet';
import { SmbDepartmentBuilder } from './components/SmbDepartmentBuilder';
import { JourneyMap, type TerminalThemeId } from './components/JourneyMap';
import {
  COIN_REWARDS,
  JOURNEY_STAGES,
  type JourneyStage,
  type UnlockPack,
} from './data/journeyData';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { LanguageModal } from './components/LanguageModal';
import { OpenSourceAndDebSection } from './components/OpenSourceAndDebSection';

const STORAGE_KEYS = {
  theme: 'dfg_theme',
  env: 'dfg_env',
  checklist: 'dfg_checklist_ids',
  steps: 'dfg_reviewed_steps',
  bookmarks: 'dfg_bookmarked_cmds',
  docs: 'dfg_user_docs',
  missions: 'dfg_mission_steps',
  coins: 'dfg_coins',
  earned: 'dfg_coins_earned',
  rewarded: 'dfg_rewarded_keys',
  quizzes: 'dfg_completed_quizzes',
  unlocked: 'dfg_unlocked_packs',
  bosses: 'dfg_completed_bosses',
  labTheme: 'dfg_terminal_theme',
};

function readStoredNumber(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : fallback;
  } catch {
    return fallback;
  }
}

function readStoredList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  return (
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  );
}

function AppContent() {
  const { t, meta: langMeta } = useI18n();
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return false;
    } catch {
      return false;
    }
  });

  const [environment, setEnvironment] = useState<DebianEnvironment>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.env);
      return saved === 'server' ? 'server' : 'desktop';
    } catch {
      return 'desktop';
    }
  });

  const [activePillarId, setActivePillarId] = useState<ExtendedPillar['id']>('updates');
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [queuedCommand, setQueuedCommand] = useState<{ cmd: string; nonce: number } | null>(null);
  const [copiedCadenceIdx, setCopiedCadenceIdx] = useState<number | null>(null);

  const [checkedIds, setCheckedIds] = useState<string[]>(() =>
    readStoredList(STORAGE_KEYS.checklist)
  );
  const [reviewedStepIds, setReviewedStepIds] = useState<string[]>(() =>
    readStoredList(STORAGE_KEYS.steps)
  );
  const [completedMissionSteps, setCompletedMissionSteps] = useState<string[]>(() =>
    readStoredList(STORAGE_KEYS.missions)
  );
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    const existing = readStoredList(STORAGE_KEYS.bookmarks);
    return existing.length > 0 ? existing : ['cmd-apt-upgrade', 'cmd-df', 'cmd-journalctl'];
  });
  const [userDocs, setUserDocs] = useState<UserDoc[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.docs);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (d): d is UserDoc =>
              Boolean(d) &&
              typeof d.id === 'string' &&
              typeof d.title === 'string' &&
              typeof d.category === 'string' &&
              typeof d.content === 'string' &&
              typeof d.updatedAt === 'string'
          );
        }
      }
    } catch {
      // ignore
    }
    return SAMPLE_USER_DOCS;
  });

  // Gamified Journey & Coin economy state
  const [coins, setCoins] = useState<number>(() =>
    readStoredNumber(STORAGE_KEYS.coins, COIN_REWARDS.startingCoins)
  );
  const [totalCoinsEarned, setTotalCoinsEarned] = useState<number>(() =>
    readStoredNumber(STORAGE_KEYS.earned, COIN_REWARDS.startingCoins)
  );
  const [rewardedKeys, setRewardedKeys] = useState<string[]>(() =>
    readStoredList(STORAGE_KEYS.rewarded)
  );
  const [completedQuizIds, setCompletedQuizIds] = useState<string[]>(() =>
    readStoredList(STORAGE_KEYS.quizzes)
  );
  const [unlockedPackIds, setUnlockedPackIds] = useState<string[]>(() =>
    readStoredList(STORAGE_KEYS.unlocked)
  );
  const [completedBossIds, setCompletedBossIds] = useState<string[]>(() =>
    readStoredList(STORAGE_KEYS.bosses)
  );
  const [terminalTheme, setTerminalTheme] = useState<TerminalThemeId>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.labTheme);
      if (saved === 'amber' || saved === 'emerald') return saved;
    } catch {
      // ignore
    }
    return 'classic';
  });
  const [coinToast, setCoinToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const rewardedKeysRef = useRef<string[]>(rewardedKeys);

  useEffect(() => {
    rewardedKeysRef.current = rewardedKeys;
  }, [rewardedKeys]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.coins, String(coins));
      localStorage.setItem(STORAGE_KEYS.earned, String(totalCoinsEarned));
      localStorage.setItem(STORAGE_KEYS.rewarded, JSON.stringify(rewardedKeys));
      localStorage.setItem(STORAGE_KEYS.quizzes, JSON.stringify(completedQuizIds));
      localStorage.setItem(STORAGE_KEYS.unlocked, JSON.stringify(unlockedPackIds));
      localStorage.setItem(STORAGE_KEYS.bosses, JSON.stringify(completedBossIds));
      localStorage.setItem(STORAGE_KEYS.labTheme, terminalTheme);
    } catch {
      // ignore
    }
  }, [
    coins,
    totalCoinsEarned,
    rewardedKeys,
    completedQuizIds,
    unlockedPackIds,
    completedBossIds,
    terminalTheme,
  ]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showCoinToast = useCallback((message: string) => {
    setCoinToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setCoinToast(null), 2600);
  }, []);

  const awardCoinsOnce = useCallback(
    (keysAndAmounts: { key: string; amount: number; reason: string }[]) => {
      const fresh = keysAndAmounts.filter(
        (item) => !rewardedKeysRef.current.includes(item.key)
      );
      if (fresh.length === 0) return;
      const newKeys = fresh.map((f) => f.key);
      const totalAdd = fresh.reduce((sum, f) => sum + f.amount, 0);
      rewardedKeysRef.current = [...rewardedKeysRef.current, ...newKeys];
      setRewardedKeys((prev) => {
        const missing = newKeys.filter((k) => !prev.includes(k));
        return missing.length > 0 ? [...prev, ...missing] : prev;
      });
      setCoins((c) => c + totalAdd);
      setTotalCoinsEarned((t) => t + totalAdd);
      showCoinToast(`+${totalAdd} coins · ${fresh[0].reason}`);
    },
    [showCoinToast]
  );

  useEffect(() => {
    const bonuses = JOURNEY_STAGES.filter((stage) => {
      const stepsDone = stage.linkedStepIds.every((id) => reviewedStepIds.includes(id));
      const missionDone = stage.linkedMissionStepIds.every((id) =>
        completedMissionSteps.includes(id)
      );
      const quizDone = completedQuizIds.includes(stage.quiz.id);
      return (
        stepsDone &&
        missionDone &&
        quizDone &&
        !rewardedKeysRef.current.includes(`stage:${stage.id}`)
      );
    }).map((stage) => ({
      key: `stage:${stage.id}`,
      amount: stage.stageCoinBonus,
      reason: `Stage ${stage.number} mastered`,
    }));

    if (bonuses.length > 0) {
      awardCoinsOnce(bonuses);
    }
  }, [reviewedStepIds, completedMissionSteps, completedQuizIds, awardCoinsOnce]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.env, environment);
    } catch {
      // ignore
    }
  }, [environment]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.checklist, JSON.stringify(checkedIds));
    } catch {
      // ignore
    }
  }, [checkedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.steps, JSON.stringify(reviewedStepIds));
    } catch {
      // ignore
    }
  }, [reviewedStepIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.missions, JSON.stringify(completedMissionSteps));
    } catch {
      // ignore
    }
  }, [completedMissionSteps]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarkedIds));
    } catch {
      // ignore
    }
  }, [bookmarkedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.docs, JSON.stringify(userDocs));
    } catch {
      // ignore
    }
  }, [userDocs]);

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setChecklistOpen(false);
        setCheatSheetOpen(false);
        setLanguageOpen(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const handleJumpToPillar = (id: ExtendedPillar['id']) => {
    setActivePillarId(id);
    document.getElementById('maintenance')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSaveUserDoc = (doc: UserDoc) => {
    setUserDocs((prev) => {
      const idx = prev.findIndex((d) => d.id === doc.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = doc;
        return copy;
      }
      return [doc, ...prev];
    });
  };

  const handleImportUserDocs = (newDocs: UserDoc[]) => {
    setUserDocs((prev) => [...newDocs, ...prev]);
  };

  const handleDeleteUserDoc = (id: string) => {
    setUserDocs((prev) => prev.filter((d) => d.id !== id));
  };

  const handleCompleteMissionSteps = useCallback(
    (stepIds: string[]) => {
      setCompletedMissionSteps((prev) => {
        const missing = stepIds.filter((id) => !prev.includes(id));
        if (missing.length === 0) return prev;
        return [...prev, ...missing];
      });
      awardCoinsOnce(
        stepIds.map((id) => ({
          key: `mission:${id}`,
          amount: COIN_REWARDS.perMissionStep,
          reason: 'Terminal Lab step',
        }))
      );
    },
    [awardCoinsOnce]
  );

  const handleResetMissions = useCallback(() => {
    setCompletedMissionSteps([]);
  }, []);

  const handleRunInLab = (command: string) => {
    setQueuedCommand({ cmd: command, nonce: Date.now() });
    document.getElementById('terminal-lab')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleJumpToStage = (stage: JourneyStage) => {
    if (stage.targetPillarId) {
      setActivePillarId(stage.targetPillarId);
    }
    const targetId = stage.targetAnchor.replace('#', '');
    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAnswerQuiz = (quizId: string, correct: boolean, reward: number) => {
    if (!correct) return;
    setCompletedQuizIds((prev) => (prev.includes(quizId) ? prev : [...prev, quizId]));
    awardCoinsOnce([
      { key: `quiz:${quizId}`, amount: reward, reason: 'Stage check passed' },
    ]);
  };

  const handleUnlockPack = (pack: UnlockPack) => {
    if (unlockedPackIds.includes(pack.id) || coins < pack.cost) return;
    setCoins((prev) => prev - pack.cost);
    setUnlockedPackIds((prev) => [...prev, pack.id]);
    showCoinToast(`Unlocked: ${pack.title}`);
  };

  const handleCompleteBossChallenge = (challengeId: string, reward: number) => {
    setCompletedBossIds((prev) =>
      prev.includes(challengeId) ? prev : [...prev, challengeId]
    );
    awardCoinsOnce([
      { key: `boss:${challengeId}`, amount: reward, reason: 'Boss rescue complete' },
    ]);
  };

  const toggleChecklistItem = (id: string) => {
    const adding = !checkedIds.includes(id);
    setCheckedIds((prev) =>
      adding ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id)
    );
    if (adding) {
      awardCoinsOnce([
        {
          key: `chk:${id}`,
          amount: COIN_REWARDS.perChecklistItem,
          reason: 'Checklist item done',
        },
      ]);
    }
  };

  const toggleReviewedStep = (id: string) => {
    const adding = !reviewedStepIds.includes(id);
    setReviewedStepIds((prev) =>
      adding ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id)
    );
    if (adding) {
      awardCoinsOnce([
        {
          key: `step:${id}`,
          amount: COIN_REWARDS.perReviewedStep,
          reason: 'Guide step reviewed',
        },
      ]);
    }
  };

  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyCadence = async (idx: number, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = command;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedCadenceIdx(idx);
    window.setTimeout(() => setCopiedCadenceIdx(null), 1600);
  };

  return (
    <div id="top" className="min-h-screen bg-[#F6F6F5] dark:bg-[#111214] text-[#18191B] dark:text-[#EDEDEF]">
      <Header
        onOpenChecklist={() => setChecklistOpen(true)}
        checklistDoneCount={checkedIds.length}
        checklistTotalCount={INITIAL_CHECKLIST.length}
      />

      <main>
        {/* Hero Split Section */}
        <section className="py-12 sm:py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-4">
                  {t('heroEyebrow')}
                </p>
                <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-bold tracking-tight text-[#18191B] dark:text-[#F4F4F2] mb-5">
                  {t('heroTitle')}
                </h1>
                <p className="text-base sm:text-[17px] leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2] max-w-[54ch] mb-8">
                  {t('heroSubtitle')}
                </p>

                <div className="flex flex-wrap items-center gap-4 mb-8">
                  <a
                    href="#maintenance"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#A80030] hover:bg-[#8C0028] dark:bg-[#C71E46] dark:hover:bg-[#A8163A] rounded-md transition-colors whitespace-nowrap"
                  >
                    <span>{t('heroPrimaryCta')}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#18191B] dark:text-[#EDEDEF] bg-white dark:bg-[#17191D] border border-[#D8D8D2] dark:border-[#2B2F37] hover:border-[#A80030] dark:hover:border-[#E0486A] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Search className="w-4 h-4 text-[#6B7078] dark:text-[#9CA3AF]" aria-hidden="true" />
                    <span>{t('heroSearchCta')}</span>
                    <kbd className="hidden sm:inline-block ms-1 text-[11px] font-mono text-[#747982] dark:text-[#9CA3AF]">
                      Ctrl+K
                    </kbd>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#5D626A] dark:text-[#9CA3AF]">
                  <span>{t('heroMetaCoverage')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t('heroMetaCommands')}</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setLanguageOpen(true)}
                    className="inline-flex items-center gap-1.5 font-medium text-[#A80030] dark:text-[#E0486A] hover:underline transition-colors cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{langMeta.nativeName}</span>
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setDarkMode((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 hover:text-[#18191B] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {darkMode ? (
                      <>
                        <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('lightMode')}</span>
                      </>
                    ) : (
                      <>
                        <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('darkMode')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[280px] rounded-xl overflow-hidden border border-[#E1E1DC] dark:border-[#262930] bg-[#E8E8E4] dark:bg-[#191B20]">
                  <ImageWithFallback
                    src={GUIDE_IMAGES.hero}
                    alt="Matte charcoal laptop showing a clean terminal beside a crimson-spined technical manual on a concrete desk"
                    fallbackTitle="Debian Field Guide"
                    className="w-full h-full object-cover object-left"
                  />
                </div>
              </div>
            </div>

            {/* Balanced 8-card Quick Jump Grid (Full width below split hero) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-10 border-t border-[#E1E1DC] dark:border-[#24272D]">
              {ALL_MAINTENANCE_PILLARS.map((pillar, index) => (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => handleJumpToPillar(pillar.id)}
                  className="text-start p-5 rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] hover:border-[#A80030] dark:hover:border-[#E0486A] transition-colors cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <span className="font-mono text-xs text-[#747982] dark:text-[#9CA3AF] tabular-nums block mb-2">
                      0{index + 1}
                    </span>
                    <h2 className="font-display text-lg font-semibold text-[#18191B] dark:text-[#EDEDEF] group-hover:text-[#A80030] dark:group-hover:text-[#E0486A] transition-colors mb-1.5">
                      {pillar.label}
                    </h2>
                    <p className="text-xs leading-relaxed text-[#5D626A] dark:text-[#9CA3AF]">
                      {pillar.recommendedFrequency}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#18191B] dark:text-[#DCDFE4]">
                    <span>{t('openSteps')}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
              <a
                href="#smb-sharing"
                className="text-start p-5 rounded-xl bg-[#FAF2F4] dark:bg-[#231519] border border-[#EAD0D6] dark:border-[#49252E] hover:border-[#A80030] dark:hover:border-[#E0486A] transition-colors cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-xs text-[#A80030] dark:text-[#F07C95] tabular-nums block mb-2">
                    08
                  </span>
                  <h2 className="font-display text-lg font-semibold text-[#18191B] dark:text-[#EDEDEF] mb-1.5">
                    {t('smbCardTitle')}
                  </h2>
                  <p className="text-xs leading-relaxed text-[#5B2231] dark:text-[#E8CDD4]">
                    {t('smbCardSub')}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#8C0028] dark:text-[#F3A8B9]">
                  <span>{t('openBuilder')}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* Gamified Debian Learning Journey & Coin Unlock Shop */}
        <JourneyMap
          coins={coins}
          totalCoinsEarned={totalCoinsEarned}
          reviewedStepIds={reviewedStepIds}
          completedMissionSteps={completedMissionSteps}
          completedQuizIds={completedQuizIds}
          unlockedPackIds={unlockedPackIds}
          terminalTheme={terminalTheme}
          onAnswerQuiz={handleAnswerQuiz}
          onJumpToStage={handleJumpToStage}
          onUnlockPack={handleUnlockPack}
          onSelectTerminalTheme={setTerminalTheme}
          onCompleteBossChallenge={handleCompleteBossChallenge}
          completedBossIds={completedBossIds}
          onRunInLab={handleRunInLab}
        />

        {/* Centerpiece System Maintenance Guide */}
        <MaintenancePillarSection
          activePillarId={activePillarId}
          onSelectPillar={setActivePillarId}
          environment={environment}
          onChangeEnvironment={setEnvironment}
          onRunInLab={handleRunInLab}
          completedStepIds={reviewedStepIds}
          onToggleStep={toggleReviewedStep}
        />

        {/* Interactive SMB Department & UFW Builder */}
        <SmbDepartmentBuilder />

        {/* Personal Markdown Docs Library */}
        <MyDocsLibrary
          docs={userDocs}
          onSaveDoc={handleSaveUserDoc}
          onImportDocs={handleImportUserDocs}
          onDeleteDoc={handleDeleteUserDoc}
          onRunInLab={handleRunInLab}
        />

        {/* Routine Maintenance Cadence Schedule */}
        <section
          id="cadence"
          className="py-16 sm:py-20 border-t border-[#E1E1DC] dark:border-[#24272D]"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-2">
                  {t('cadenceEyebrow')}
                </p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-[#18191B] dark:text-[#EDEDEF]">
                  {t('cadenceTitle')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setChecklistOpen(true)}
                className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] hover:underline whitespace-nowrap cursor-pointer self-start sm:self-auto"
              >
                {t('cadenceCta')}
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930]">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#E1E1DC] dark:border-[#262930] bg-[#F2F2EE] dark:bg-[#1D2026] text-xs font-semibold text-[#4A4E54] dark:text-[#A5AAB2]">
                    <th className="py-3.5 px-5">Cadence</th>
                    <th className="py-3.5 px-5">Task</th>
                    <th className="py-3.5 px-5">Command</th>
                    <th className="py-3.5 px-5">Time</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE8] dark:divide-[#23262D] text-sm">
                  {MAINTENANCE_CADENCE.map((row, idx) => (
                    <tr key={row.task}>
                      <td className="py-4 px-5 font-medium text-[#18191B] dark:text-[#EDEDEF] whitespace-nowrap">
                        {row.frequency}
                      </td>
                      <td className="py-4 px-5">
                        <div className="font-medium text-[#18191B] dark:text-[#EDEDEF]">
                          {row.task}
                        </div>
                        <div className="text-xs text-[#6B7078] dark:text-[#9CA3AF] mt-0.5">
                          <InlineCodeText text={row.notes} />
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <code className="font-mono text-xs text-[#A80030] dark:text-[#F07C95] whitespace-nowrap">
                          {row.command}
                        </code>
                      </td>
                      <td className="py-4 px-5 text-xs text-[#5D626A] dark:text-[#9CA3AF] whitespace-nowrap tabular-nums">
                        {row.duration}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleCopyCadence(idx, row.command)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#4A4E54] dark:text-[#A5AAB2] hover:text-[#18191B] dark:hover:text-white hover:bg-[#ECECE7] dark:hover:bg-white/10 rounded-md transition-colors cursor-pointer"
                        >
                          {copiedCadenceIdx === idx ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Basic Terminal Commands Directory */}
        <CommandDirectory
          bookmarkedIds={bookmarkedIds}
          onToggleBookmark={toggleBookmark}
          onRunInLab={handleRunInLab}
        />

        {/* Common Pitfalls & Safe Recovery */}
        <section
          id="recovery"
          className="py-16 sm:py-24 border-t border-[#E1E1DC] dark:border-[#24272D]"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
            <div className="mb-10 max-w-[65ch]">
              <p className="text-sm font-medium text-[#A80030] dark:text-[#E0486A] mb-3">
                {t('recoveryEyebrow')}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#18191B] dark:text-[#EDEDEF] mb-3">
                {t('recoveryTitle')}
              </h2>
              <p className="text-base leading-relaxed text-[#4A4E54] dark:text-[#A5AAB2]">
                {t('recoverySubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {RECOVERY_SCENARIOS.map((scenario, idx) => (
                <article
                  key={scenario.id}
                  className="rounded-xl bg-white dark:bg-[#17191D] border border-[#E1E1DC] dark:border-[#262930] p-6 flex flex-col justify-between gap-6"
                >
                  <div>
                    <span className="font-mono text-xs text-[#A80030] dark:text-[#E0486A] tabular-nums block mb-2">
                      Case 0{idx + 1}
                    </span>
                    <h3 className="font-display text-xl font-semibold text-[#18191B] dark:text-[#EDEDEF] mb-2">
                      {scenario.symptom}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#5D626A] dark:text-[#9CA3AF] mb-5">
                      <InlineCodeText text={scenario.likelyCause} />
                    </p>

                    <div className="space-y-4">
                      {scenario.safeFixSteps.map((step, sIdx) => (
                        <div key={sIdx} className="space-y-2">
                          <p className="text-xs leading-relaxed text-[#383C42] dark:text-[#C9CDD4]">
                            <span className="font-mono font-medium text-[#747982] mr-1.5">
                              {sIdx + 1}.
                            </span>
                            <InlineCodeText text={step.instruction} />
                          </p>
                          {step.command && (
                            <CodeBlock
                              command={step.command}
                              compact
                              onRunInLab={handleRunInLab}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#FAF2F4] dark:bg-[#231519] border border-[#EAD0D6] dark:border-[#49252E] p-3.5">
                    <p className="text-xs leading-relaxed text-[#5B2231] dark:text-[#EBCAD3]">
                      <span className="font-semibold">{t('avoidLabel')}: </span>
                      <InlineCodeText text={scenario.avoidThis} />
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Custom Bash Maintenance Script Builder & Printable Sheet */}
        <ScriptBuilder
          environment={environment}
          onChangeEnvironment={setEnvironment}
          onOpenCheatSheet={() => setCheatSheetOpen(true)}
        />

        {/* Interactive Simulated Practice Terminal */}
        <TerminalLab
          queuedCommand={queuedCommand}
          completedMissionSteps={completedMissionSteps}
          onCompleteMissionSteps={handleCompleteMissionSteps}
          onResetMissions={handleResetMissions}
          terminalTheme={terminalTheme}
        />

        {/* Open-Source Publishing & .deb Packaging Kit */}
        <OpenSourceAndDebSection />
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#E1E1DC] dark:border-[#24272D] py-10">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-semibold text-[#18191B] dark:text-[#EDEDEF]">
              {t('brand')}
            </p>
            <p className="text-xs text-[#6B7078] dark:text-[#9CA3AF] mt-1">
              {t('footerSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#4A4E54] dark:text-[#A5AAB2]">
            <a href="#open-source" className="hover:text-[#18191B] dark:hover:text-white transition-colors">
              {t('footerOpenSource')}
            </a>
            <button
              type="button"
              onClick={() => setLanguageOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#18191B] dark:hover:text-white transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{langMeta.nativeName}</span>
            </button>
            <button
              type="button"
              onClick={() => setCheatSheetOpen(true)}
              className="hover:text-[#18191B] dark:hover:text-white transition-colors cursor-pointer"
            >
              {t('footerPrint')}
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="hover:text-[#18191B] dark:hover:text-white transition-colors cursor-pointer"
            >
              {darkMode ? t('lightMode') : t('darkMode')}
            </button>
          </div>
        </div>
      </footer>

      <ChecklistDrawer
        open={checklistOpen}
        onClose={() => setChecklistOpen(false)}
        checkedIds={checkedIds}
        onToggleItem={toggleChecklistItem}
        onResetAll={() => setCheckedIds([])}
      />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        userDocs={userDocs}
        onJumpToPillar={handleJumpToPillar}
        onRunInLab={handleRunInLab}
      />

      <PrintableCheatSheet
        open={cheatSheetOpen}
        onClose={() => setCheatSheetOpen(false)}
        bookmarkedIds={bookmarkedIds}
      />

      <LanguageModal
        open={languageOpen}
        onClose={() => setLanguageOpen(false)}
      />

      {coinToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-lg bg-[#18191B] dark:bg-[#EDEDEF] text-white dark:text-[#111214] px-4 py-2.5 text-xs font-medium shadow-lg border border-black/10 print:hidden"
        >
          <Coins className="w-4 h-4 text-amber-400 dark:text-[#9A6300]" aria-hidden="true" />
          <span>{coinToast}</span>
        </div>
      )}
    </div>
  );
}
