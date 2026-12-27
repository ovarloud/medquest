import { useMemo, useState } from 'react';
import {
  BookOpen,
  Car,
  CheckCircle2,
  ChevronRight,
  Compass,
  Flame,
  RefreshCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { ALL_CHAPTERS } from '../data/chapters';
import { ANATOMY_STRUCTURES } from '../data/anatomyStructures3D';
import { BODY_REGIONS, DIFFICULTY_META } from '../data/bodyRegions';
import { computeRegionMastery } from '../lib/gamification';
import { useProgress } from '../lib/progressStore';
import type { BodyRegionId, DifficultyLevel, Subject } from '../types';

interface LearningPathViewProps {
  onOpenChapter: (chapterId: string) => void;
  onOpenRegion: (regionId: BodyRegionId, activity?: 'explore' | 'tactile' | 'visual') => void;
  onStartCarMode: () => void;
  onStartReview: () => void;
}

export function LearningPathView({
  onOpenChapter,
  onOpenRegion,
  onStartCarMode,
  onStartReview,
}: LearningPathViewProps) {
  const { state, levelInfo, dueReviewsCount, setDifficultyLevel } = useProgress();
  const [filter, setFilter] = useState<'all' | Subject>('all');
  const difficulty = state.profile.difficultyLevel;

  const chapters = useMemo(
    () => (filter === 'all' ? ALL_CHAPTERS : ALL_CHAPTERS.filter((c) => c.subject === filter)),
    [filter]
  );

  const avgMastery = useMemo(() => {
    const total = ALL_CHAPTERS.reduce((acc, ch) => acc + (state.chapterProgress[ch.id]?.masteryPct ?? 0), 0);
    return Math.round(total / ALL_CHAPTERS.length);
  }, [state.chapterProgress]);

  const completedCount = useMemo(
    () => ALL_CHAPTERS.filter((ch) => state.chapterProgress[ch.id]?.bossCleared).length,
    [state.chapterProgress]
  );

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Hero Summary Card */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary-soft)] px-3 py-1 text-[11px] font-bold text-[var(--primary)]">
              <Sparkles className="w-3.5 h-3.5" /> Passerelle Terminale → PASS/LAS
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Bonjour {state.profile.displayName}
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              Niveau {levelInfo.level} · <strong>{levelInfo.title}</strong> · {completedCount}/{ALL_CHAPTERS.length} boss vaincus
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[var(--surface-muted)] px-4 py-2.5 text-center min-w-[78px]">
              <div className="flex items-center justify-center gap-1 text-orange-500 font-extrabold text-lg">
                <Flame className="w-4 h-4" /> {state.profile.streakDays}
              </div>
              <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Série</div>
            </div>
            <div className="rounded-2xl bg-[var(--surface-muted)] px-4 py-2.5 text-center min-w-[84px]">
              <div className="font-extrabold text-lg text-[var(--primary)]">{state.profile.xp}</div>
              <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">XP Total</div>
            </div>
          </div>
        </div>

        {/* Progressive Difficulty Selector */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
            Difficulté :
          </span>
          <div className="inline-flex flex-wrap gap-1.5">
            {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficultyLevel(lvl)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors min-h-[32px] ${
                  difficulty === lvl
                    ? 'text-white shadow-sm'
                    : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
                style={difficulty === lvl ? { background: DIFFICULTY_META[lvl].badgeColor } : undefined}
              >
                Niv. {lvl} · {DIFFICULTY_META[lvl].shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* XP progress bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Maîtrise globale : {avgMastery} %</span>
            <span>
              {levelInfo.nextLevelXp
                ? `${state.profile.xp} / ${levelInfo.nextLevelXp} XP vers niv. ${levelInfo.level + 1}`
                : 'Rang maximal atteint !'}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] transition-all duration-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Anatomie par partie du corps (Os & Organes isolés) */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold">Anatomie par partie du corps (Os & Organes isolés)</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Apprends chaque os et chaque organe séparément grâce aux quiz tactiles et visuels.
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
            {BODY_REGIONS.length} parties · {ANATOMY_STRUCTURES.length} éléments
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {BODY_REGIONS.map((region) => {
            const m = computeRegionMastery(region, state.profile.masteredStructures, difficulty);
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => onOpenRegion(region.id, 'explore')}
                className="text-left rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 hover:border-[var(--primary)] p-3 space-y-1.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: region.accentColor }} />
                  <span className="text-[11px] font-extrabold">{m.pct}%</span>
                </div>
                <div className="text-xs font-extrabold leading-tight">{region.shortTitle}</div>
                <div className="h-1.5 rounded-full bg-[var(--surface)] overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${m.pct}%`, background: region.accentColor }} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Action Cards: Car Mode + Smart Review */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onStartCarMode}
          className="text-left rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#0F766E] to-[#0284C7] text-white shadow-sm hover:opacity-95 transition-opacity flex items-center justify-between gap-3"
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-100">
              <Car className="w-3.5 h-3.5" /> Mode Trajet · 5 min
            </div>
            <div className="text-base sm:text-lg font-extrabold">Session express voiture</div>
            <div className="text-xs text-white/85">8 questions variées Anat’ + Bio · Bonus +35 XP</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <ChevronRight className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={onStartReview}
          disabled={dueReviewsCount === 0}
          className="text-left rounded-3xl p-4 sm:p-5 border border-[var(--border)] bg-[var(--surface)] shadow-sm flex items-center justify-between gap-3 disabled:opacity-65 hover:bg-[var(--surface-muted)]/60 transition-colors"
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <RefreshCcw className="w-3.5 h-3.5" /> Révision espacée
            </div>
            <div className="text-base sm:text-lg font-extrabold">
              {dueReviewsCount > 0 ? `${dueReviewsCount} notion${dueReviewsCount > 1 ? 's' : ''} à revoir` : 'Aucune erreur en attente'}
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              {dueReviewsCount > 0 ? 'Consolide tes erreurs récentes maintenant.' : 'Continue ton parcours pour débloquer des révisions.'}
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 font-extrabold text-sm">
            {dueReviewsCount}
          </div>
        </button>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: 'Tout (12)' },
            { id: 'anatomy', label: 'Anatomie (6)' },
            { id: 'biochemistry', label: 'Biochimie (6)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap min-h-[38px] transition-colors ${
              filter === tab.id
                ? 'bg-[var(--text)] text-[var(--bg)]'
                : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Visual Winding Learning Roadmap */}
      <div className="relative space-y-3 pl-2 sm:pl-0">
        {/* Connecting vertical line */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute left-1/2 top-8 bottom-8 w-1 -translate-x-1/2 rounded-full bg-gradient-to-b from-[var(--accent)]/35 via-[var(--primary)]/35 to-[var(--accent)]/35"
        />

        {chapters.map((chapter, idx) => {
          const prog = state.chapterProgress[chapter.id];
          const mastery = prog?.masteryPct ?? 0;
          const isLeft = idx % 2 === 0;
          const isAnat = chapter.subject === 'anatomy';
          const circumference = 2 * Math.PI * 22;
          const dashOffset = circumference - (mastery / 100) * circumference;

          return (
            <div
              key={chapter.id}
              className={`relative sm:flex sm:items-center ${isLeft ? 'sm:justify-start' : 'sm:justify-end'}`}
            >
              {/* Center node on tablet/desktop */}
              <div
                aria-hidden="true"
                className="hidden sm:flex absolute left-1/2 -translate-x-1/2 w-9 h-9 rounded-full border-4 border-[var(--bg)] items-center justify-center text-xs font-extrabold text-white shadow-sm z-10"
                style={{ background: chapter.accentColor }}
              >
                {prog?.bossCleared ? <CheckCircle2 className="w-4 h-4" /> : chapter.order}
              </div>

              <button
                type="button"
                onClick={() => onOpenChapter(chapter.id)}
                className="w-full sm:w-[46%] text-left rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm hover:border-[var(--primary)]/60 transition-colors space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          isAnat
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'bg-[var(--primary-soft)] text-[var(--primary)]'
                        }`}
                      >
                        {isAnat ? 'Anatomie' : 'Biochimie'} · {chapter.durationMin} min
                      </span>
                    </div>
                    <h3 className="font-bold text-sm sm:text-base leading-snug">{chapter.title}</h3>
                    <p className="text-xs text-[var(--text-muted)] line-clamp-2 mt-0.5">{chapter.subtitle}</p>
                  </div>

                  {/* Circular Mastery Ring */}
                  <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                    <svg className="w-14 h-14 -rotate-90" viewBox="0 0 54 54">
                      <circle cx="27" cy="27" r="22" fill="none" stroke="var(--surface-muted)" strokeWidth="5" />
                      <circle
                        cx="27"
                        cy="27"
                        r="22"
                        fill="none"
                        stroke={chapter.accentColor}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                      />
                    </svg>
                    <span className="absolute text-[11px] font-extrabold">{mastery}%</span>
                  </div>
                </div>

                {/* 4-step pills */}
                <div className="grid grid-cols-4 gap-1.5 text-[10px] font-bold">
                  <span
                    className={`rounded-xl py-1 px-1 text-center flex items-center justify-center gap-1 ${
                      prog?.ficheRead ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                    }`}
                  >
                    <BookOpen className="w-3 h-3" /> Fiche
                  </span>
                  <span
                    className={`rounded-xl py-1 px-1 text-center flex items-center justify-center gap-1 ${
                      prog?.explorerDone ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                    }`}
                  >
                    <Compass className="w-3 h-3" /> 3D
                  </span>
                  <span
                    className={`rounded-xl py-1 px-1 text-center flex items-center justify-center gap-1 ${
                      (prog?.quizBestScore ?? 0) >= 60 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                    }`}
                  >
                    Quiz {(prog?.quizBestScore ?? 0) > 0 ? `${prog?.quizBestScore}%` : ''}
                  </span>
                  <span
                    className={`rounded-xl py-1 px-1 text-center flex items-center justify-center gap-1 ${
                      prog?.bossCleared ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300' : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                    }`}
                  >
                    <Trophy className="w-3 h-3" /> Boss
                  </span>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
