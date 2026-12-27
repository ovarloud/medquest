import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppState, ChapterProgress, DifficultyLevel, QuizQuestion, StudyMode, Subject } from '../types';
import {
  computeLevelInfo,
  computeMasteryPct,
  computeNextReview,
  computeNextStreak,
  createBackupPayload,
  createInitialState,
  evaluateUnlockedBadges,
  getDueReviewCards,
  parseAndMergeBackup,
  todayIsoDate,
} from './gamification';

const STORAGE_KEY = 'medquest_state_v1';

function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return createInitialState();
    }
    const baseProfile = createInitialState().profile;
    return {
      version: 1,
      profile: {
        ...baseProfile,
        ...parsed.profile,
        difficultyLevel:
          parsed.profile.difficultyLevel === 2 || parsed.profile.difficultyLevel === 3
            ? parsed.profile.difficultyLevel
            : 1,
        discoveredStructures: Array.isArray(parsed.profile.discoveredStructures)
          ? parsed.profile.discoveredStructures
          : [],
        masteredStructures: parsed.profile.masteredStructures ?? {},
      },
      chapterProgress: parsed.chapterProgress ?? {},
      reviewCards: parsed.reviewCards ?? {},
      studySessions: Array.isArray(parsed.studySessions) ? parsed.studySessions : [],
    };
  } catch {
    return createInitialState();
  }
}

export interface ProgressContextValue {
  state: AppState;
  levelInfo: ReturnType<typeof computeLevelInfo>;
  dueReviewsCount: number;
  isOnline: boolean;
  offlineReady: boolean;
  recentToast: { id: string; text: string; xp?: number } | null;
  dismissToast: () => void;
  updateProfileSettings: (patch: Partial<Pick<AppState['profile'], 'displayName' | 'theme' | 'reducedMotion'>>) => void;
  setDifficultyLevel: (level: DifficultyLevel) => void;
  recordStructureDiscovered: (structureId: string) => void;
  recordStructureMastered: (structureId: string, chapterId: string, difficulty: DifficultyLevel) => { xpGained: number; newBadges: string[] };
  markFicheRead: (chapterId: string, subject: Subject) => void;
  markExplorerDone: (chapterId: string, subject: Subject, xpBonus?: number) => void;
  recordLocate3DHit: (chapterId: string) => void;
  recordPathwayCompleted: (chapterId: string) => void;
  recordQuestionAnswer: (question: QuizQuestion, isCorrect: boolean) => void;
  completeSession: (params: {
    chapterId: string;
    subject: Subject;
    mode: StudyMode;
    score: number;
    total: number;
    durationSec: number;
  }) => { xpGained: number; newBadges: string[] };
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => void;
  resetAllProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [isOnline, setIsOnline] = useState<boolean>(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [offlineReady, setOfflineReady] = useState<boolean>(false);
  const [recentToast, setRecentToast] = useState<{ id: string; text: string; xp?: number } | null>(null);

  const showToast = useCallback((text: string, xp?: number) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setRecentToast({ id, text, xp });
  }, []);

  useEffect(() => {
    if (!recentToast) return;
    const t = window.setTimeout(() => setRecentToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [recentToast]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    const cls = document.documentElement.classList;
    if (state.profile.theme === 'dark') cls.add('dark');
    else cls.remove('dark');
    if (state.profile.reducedMotion) cls.add('reduced-motion');
    else cls.remove('reduced-motion');
  }, [state.profile.theme, state.profile.reducedMotion]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue) as AppState);
        } catch {
          // ignore invalid cross-tab state
        }
      }
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('storage', onStorage);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setOfflineReady(true))
        .catch(() => setOfflineReady(false));
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const applyReward = useCallback(
    (
      prev: AppState,
      xpDelta: number,
      chapterUpdate?: { chapterId: string; subject: Subject; mutate: (cur: ChapterProgress) => ChapterProgress },
      profileMutate?: (p: AppState['profile']) => AppState['profile']
    ): { next: AppState; newBadges: string[] } => {
      const now = new Date();
      const nowIso = now.toISOString();
      const today = todayIsoDate(now);

      const nextChapters = { ...prev.chapterProgress };
      if (chapterUpdate) {
        const existing: ChapterProgress = nextChapters[chapterUpdate.chapterId] ?? {
          chapterId: chapterUpdate.chapterId,
          subject: chapterUpdate.subject,
          ficheRead: false,
          explorerDone: false,
          quizBestScore: 0,
          bossCleared: false,
          masteryPct: 0,
          xpEarned: 0,
          updatedAt: nowIso,
        };
        const mutated = chapterUpdate.mutate(existing);
        mutated.xpEarned += xpDelta;
        mutated.masteryPct = computeMasteryPct(mutated);
        mutated.updatedAt = nowIso;
        nextChapters[chapterUpdate.chapterId] = mutated;
      }

      const baseXp = prev.profile.xp + xpDelta;
      let nextProfile: AppState['profile'] = {
        ...prev.profile,
        xp: baseXp,
        level: computeLevelInfo(baseXp).level,
        streakDays: xpDelta > 0 ? computeNextStreak(prev.profile.lastStudyDate, prev.profile.streakDays, now) : prev.profile.streakDays,
        lastStudyDate: xpDelta > 0 ? today : prev.profile.lastStudyDate,
        updatedAt: nowIso,
      };
      if (profileMutate) nextProfile = profileMutate(nextProfile);

      const prevBadgeSet = new Set(prev.profile.badges);
      nextProfile.badges = evaluateUnlockedBadges(nextProfile, nextChapters);
      const newBadges = nextProfile.badges.filter((b) => !prevBadgeSet.has(b));

      return {
        next: {
          ...prev,
          profile: nextProfile,
          chapterProgress: nextChapters,
        },
        newBadges,
      };
    },
    []
  );

  const updateProfileSettings = useCallback(
    (patch: Partial<Pick<AppState['profile'], 'displayName' | 'theme' | 'reducedMotion'>>) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      }));
    },
    []
  );

  const setDifficultyLevel = useCallback(
    (level: DifficultyLevel) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          difficultyLevel: level,
          updatedAt: new Date().toISOString(),
        },
      }));
      const labels: Record<DifficultyLevel, string> = {
        1: 'Niveau 1 · Découverte activé',
        2: 'Niveau 2 · Passerelle activé',
        3: 'Niveau 3 · Prépa Concours activé',
      };
      showToast(labels[level]);
    },
    [showToast]
  );

  const recordStructureDiscovered = useCallback(
    (structureId: string) => {
      let gained = 0;
      setState((prev) => {
        if ((prev.profile.discoveredStructures ?? []).includes(structureId)) return prev;
        gained = 5;
        const { next } = applyReward(prev, gained, undefined, (p) => ({
          ...p,
          discoveredStructures: [...(p.discoveredStructures ?? []), structureId],
        }));
        return next;
      });
      if (gained > 0) showToast('Nouvel élément découvert !', gained);
    },
    [applyReward, showToast]
  );

  const recordStructureMastered = useCallback(
    (structureId: string, chapterId: string, difficulty: DifficultyLevel) => {
      const xpPerDifficulty = difficulty === 3 ? 25 : difficulty === 2 ? 18 : 12;
      let newBadges: string[] = [];
      let xpGained = xpPerDifficulty;
      setState((prev) => {
        const prevDiff = prev.profile.masteredStructures?.[structureId] ?? 0;
        xpGained = difficulty > prevDiff ? xpPerDifficulty : 6;
        const res = applyReward(
          prev,
          xpGained,
          { chapterId, subject: 'anatomy', mutate: (cur) => ({ ...cur, explorerDone: true }) },
          (p) => ({
            ...p,
            locate3dCorrect: p.locate3dCorrect + 1,
            discoveredStructures: p.discoveredStructures.includes(structureId)
              ? p.discoveredStructures
              : [...p.discoveredStructures, structureId],
            masteredStructures: {
              ...(p.masteredStructures ?? {}),
              [structureId]: Math.max(prevDiff, difficulty) as DifficultyLevel,
            },
          })
        );
        newBadges = res.newBadges;
        return res.next;
      });
      return { xpGained, newBadges };
    },
    [applyReward]
  );

  const markFicheRead = useCallback(
    (chapterId: string, subject: Subject) => {
      let gained = 0;
      setState((prev) => {
        const already = prev.chapterProgress[chapterId]?.ficheRead;
        gained = already ? 0 : 30;
        const { next } = applyReward(prev, gained, {
          chapterId,
          subject,
          mutate: (cur) => ({ ...cur, ficheRead: true }),
        });
        return next;
      });
      if (gained > 0) showToast('Fiche de cours validée', gained);
    },
    [applyReward, showToast]
  );

  const markExplorerDone = useCallback(
    (chapterId: string, subject: Subject, xpBonus = 25) => {
      let gained = 0;
      setState((prev) => {
        const already = prev.chapterProgress[chapterId]?.explorerDone;
        gained = already ? 0 : xpBonus;
        const { next } = applyReward(prev, gained, {
          chapterId,
          subject,
          mutate: (cur) => ({ ...cur, explorerDone: true }),
        });
        return next;
      });
      if (gained > 0) showToast('Exploration validée', gained);
    },
    [applyReward, showToast]
  );

  const recordLocate3DHit = useCallback(
    (chapterId: string) => {
      setState((prev) => {
        const { next } = applyReward(
          prev,
          15,
          { chapterId, subject: 'anatomy', mutate: (cur) => ({ ...cur, explorerDone: true }) },
          (p) => ({ ...p, locate3dCorrect: p.locate3dCorrect + 1 })
        );
        return next;
      });
      showToast('Structure localisée en 3D', 15);
    },
    [applyReward, showToast]
  );

  const recordPathwayCompleted = useCallback(
    (chapterId: string) => {
      setState((prev) => {
        const { next } = applyReward(
          prev,
          45,
          { chapterId, subject: 'biochemistry', mutate: (cur) => ({ ...cur, explorerDone: true }) },
          (p) => ({ ...p, pathwaysBuilt: p.pathwaysBuilt + 1 })
        );
        return next;
      });
      showToast('Voie métabolique assemblée !', 45);
    },
    [applyReward, showToast]
  );

  const recordQuestionAnswer = useCallback((question: QuizQuestion, isCorrect: boolean) => {
    setState((prev) => {
      const updatedCard = computeNextReview(prev.reviewCards[question.id], question, isCorrect);
      return {
        ...prev,
        profile: {
          ...prev.profile,
          totalQuestionsAnswered: prev.profile.totalQuestionsAnswered + 1,
          totalCorrectAnswers: prev.profile.totalCorrectAnswers + (isCorrect ? 1 : 0),
          updatedAt: new Date().toISOString(),
        },
        reviewCards: {
          ...prev.reviewCards,
          [question.id]: updatedCard,
        },
      };
    });
  }, []);

  const completeSession = useCallback(
    ({
      chapterId,
      subject,
      mode,
      score,
      total,
      durationSec,
    }: {
      chapterId: string;
      subject: Subject;
      mode: StudyMode;
      score: number;
      total: number;
      durationSec: number;
    }) => {
      const pct = total > 0 ? Math.round((score / total) * 100) : 0;
      const basePerCorrect = mode === 'boss' ? 18 : mode === 'car-mode' ? 14 : 10;
      const completionBonus = mode === 'boss' && pct >= 70 ? 60 : mode === 'car-mode' ? 35 : 15;
      const xpGained = score * basePerCorrect + completionBonus;
      let newBadges: string[] = [];

      setState((prev) => {
        const chapterUpdate =
          chapterId !== 'mixed'
            ? {
                chapterId,
                subject,
                mutate: (cur: ChapterProgress) => ({
                  ...cur,
                  quizBestScore:
                    mode === 'quiz' || mode === 'boss' ? Math.max(cur.quizBestScore, pct) : cur.quizBestScore,
                  bossCleared: cur.bossCleared || (mode === 'boss' && pct >= 70),
                }),
              }
            : undefined;

        const res = applyReward(prev, xpGained, chapterUpdate, (p) => ({
          ...p,
          carSessionsCompleted: mode === 'car-mode' ? p.carSessionsCompleted + 1 : p.carSessionsCompleted,
        }));
        newBadges = res.newBadges;

        const session = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          chapterId,
          mode,
          score,
          total,
          xpGained,
          durationSec,
          completedAt: new Date().toISOString(),
        };

        return {
          ...res.next,
          studySessions: [session, ...res.next.studySessions].slice(0, 120),
        };
      });

      showToast(
        mode === 'boss' && pct >= 70
          ? 'Boss de chapitre vaincu !'
          : mode === 'car-mode'
            ? 'Session Trajet terminée !'
            : 'Session terminée !',
        xpGained
      );
      return { xpGained, newBadges };
    },
    [applyReward, showToast]
  );

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(createBackupPayload(state), null, 2);
  }, [state]);

  const importBackupJson = useCallback(
    (raw: string) => {
      setState((prev) => parseAndMergeBackup(prev, raw));
      showToast('Sauvegarde locale fusionnée !');
    },
    [showToast]
  );

  const resetAllProgress = useCallback(() => {
    setState(createInitialState());
    showToast('Progression réinitialisée');
  }, [showToast]);

  const levelInfo = useMemo(() => computeLevelInfo(state.profile.xp), [state.profile.xp]);
  const dueReviewsCount = useMemo(() => getDueReviewCards(state.reviewCards).length, [state.reviewCards]);

  const value = useMemo<ProgressContextValue>(
    () => ({
      state,
      levelInfo,
      dueReviewsCount,
      isOnline,
      offlineReady,
      recentToast,
      dismissToast: () => setRecentToast(null),
      updateProfileSettings,
      setDifficultyLevel,
      recordStructureDiscovered,
      recordStructureMastered,
      markFicheRead,
      markExplorerDone,
      recordLocate3DHit,
      recordPathwayCompleted,
      recordQuestionAnswer,
      completeSession,
      exportBackupJson,
      importBackupJson,
      resetAllProgress,
    }),
    [
      state,
      levelInfo,
      dueReviewsCount,
      isOnline,
      offlineReady,
      recentToast,
      updateProfileSettings,
      setDifficultyLevel,
      recordStructureDiscovered,
      recordStructureMastered,
      markFicheRead,
      markExplorerDone,
      recordLocate3DHit,
      recordPathwayCompleted,
      recordQuestionAnswer,
      completeSession,
      exportBackupJson,
      importBackupJson,
      resetAllProgress,
    ]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress doit être utilisé dans ProgressProvider');
  return ctx;
}
