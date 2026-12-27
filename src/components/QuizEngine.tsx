import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronRight,
  RotateCw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { Chapter, Flashcard, QuizQuestion, StudyMode, Subject } from '../types';
import { useProgress } from '../lib/progressStore';
import { BADGES } from '../lib/gamification';

interface QuizEngineProps {
  title: string;
  subtitle?: string;
  chapterId: string;
  subject: Subject;
  mode: StudyMode;
  questions: QuizQuestion[];
  flashcards?: Flashcard[];
  onClose: () => void;
  onFinished?: () => void;
}

export function QuizEngine({
  title,
  subtitle,
  chapterId,
  subject,
  mode,
  questions,
  flashcards = [],
  onClose,
  onFinished,
}: QuizEngineProps) {
  const { recordQuestionAnswer, completeSession } = useProgress();
  const startTimeRef = useRef(Date.now());

  const [index, setIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [summary, setSummary] = useState<{ xpGained: number; newBadges: string[] } | null>(null);

  // Flashcards flip state
  const [fcIdx, setFcIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const currentQ = questions[index];
  const progressPct = useMemo(() => {
    if (mode === 'flashcards') {
      return flashcards.length ? Math.round(((fcIdx + 1) / flashcards.length) * 100) : 0;
    }
    return questions.length ? Math.round(((index + (selectedIdx !== null ? 1 : 0)) / questions.length) * 100) : 0;
  }, [mode, flashcards.length, fcIdx, questions.length, index, selectedIdx]);

  const handleAnswer = (optIdx: number) => {
    if (selectedIdx !== null || !currentQ) return;
    setSelectedIdx(optIdx);
    const ok = optIdx === currentQ.correctIndex;
    if (ok) setScore((s) => s + 1);
    recordQuestionAnswer(currentQ, ok);
  };

  const handleNext = () => {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelectedIdx(null);
    } else {
      const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const res = completeSession({
        chapterId,
        subject,
        mode,
        score,
        total: questions.length,
        durationSec,
      });
      setSummary(res);
      setFinished(true);
      onFinished?.();
    }
  };

  if (mode === 'flashcards') {
    const card = flashcards[fcIdx];
    if (!card) {
      return (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center space-y-3">
          <p className="text-sm text-[var(--text-muted)]">Aucune flashcard disponible pour cette section.</p>
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold">
            Retour
          </button>
        </div>
      );
    }

    return (
      <div className="max-w-xl mx-auto space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" /> Retour
          </button>
          <div className="text-xs font-bold text-[var(--primary)]">
            Carte {fcIdx + 1} / {flashcards.length}
          </div>
        </div>

        <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
          <div className="h-full bg-[var(--primary)] transition-all" style={{ width: `${progressPct}%` }} />
        </div>

        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="flashcard-perspective w-full text-left focus:outline-none"
        >
          <div className={`flashcard-inner relative h-64 sm:h-72 ${flipped ? 'flipped' : ''}`}>
            <div className="flashcard-face absolute inset-0 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-md p-6 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent)] mb-3">Question</span>
              <p className="text-lg sm:text-xl font-bold leading-snug">{card.front}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <RotateCw className="w-3.5 h-3.5" /> Toucher pour retourner
              </span>
            </div>
            <div className="flashcard-face flashcard-back absolute inset-0 rounded-3xl border border-[var(--primary)]/40 bg-[var(--primary-soft)] shadow-md p-6 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)] mb-3">Réponse clé PASS</span>
              <p className="text-base sm:text-lg font-bold whitespace-pre-line leading-relaxed text-[var(--text)]">{card.back}</p>
            </div>
          </div>
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setFlipped(false);
              setFcIdx((i) => Math.max(0, i - 1));
            }}
            disabled={fcIdx === 0}
            className="py-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] font-semibold text-sm min-h-[48px] disabled:opacity-40"
          >
            Précédente
          </button>
          <button
            type="button"
            onClick={() => {
              setFlipped(false);
              if (fcIdx + 1 < flashcards.length) {
                setFcIdx((i) => i + 1);
              } else {
                completeSession({
                  chapterId,
                  subject,
                  mode: 'flashcards',
                  score: flashcards.length,
                  total: flashcards.length,
                  durationSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
                });
                onClose();
              }
            }}
            className="py-3 rounded-2xl bg-[var(--primary)] text-white font-semibold text-sm min-h-[48px]"
          >
            {fcIdx + 1 < flashcards.length ? 'Suivante' : 'Terminer (+XP)'}
          </button>
        </div>
      </div>
    );
  }

  if (finished) {
    const pct = questions.length ? Math.round((score / questions.length) * 100) : 0;
    const bossWon = mode === 'boss' && pct >= 70;
    return (
      <div className="max-w-lg mx-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 text-center space-y-5 shadow-sm">
        <div
          className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${
            pct >= 70 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/15 text-amber-600'
          }`}
        >
          {mode === 'boss' ? <Trophy className="w-8 h-8" /> : <Award className="w-8 h-8" />}
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold">
            {bossWon
              ? 'Défi Boss réussi !'
              : pct >= 80
                ? 'Super maîtrise !'
                : pct >= 50
                  ? 'Bon entraînement !'
                  : 'Courage, ça rentre vite !'}
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Score : <strong className="text-[var(--text)]">{score} / {questions.length}</strong> ({pct} %)
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-soft)] px-5 py-2 text-sm font-bold text-[var(--primary)]">
          <Sparkles className="w-4 h-4" /> +{summary?.xpGained ?? 0} XP gagnés
        </div>

        {summary && summary.newBadges.length > 0 && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1.5">
            <div className="text-xs font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wide">
              Nouveaux badges débloqués
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {summary.newBadges.map((id) => {
                const badge = BADGES.find((b) => b.id === id);
                return (
                  <span key={id} className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
                    {badge?.title ?? id}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3.5 rounded-2xl bg-[var(--primary)] text-white font-bold text-sm min-h-[48px]"
        >
          Continuer mon parcours
        </button>
      </div>
    );
  }

  if (!currentQ) {
    return (
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center space-y-3">
        <p className="text-sm text-[var(--text-muted)]">Aucune question à réviser pour le moment — tout est à jour !</p>
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm font-semibold">
          Retour
        </button>
      </div>
    );
  }

  const isAnswered = selectedIdx !== null;
  const isRight = selectedIdx === currentQ.correctIndex;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" /> Quitter
        </button>
        <div className="text-right">
          <div className="text-xs font-bold">{title}</div>
          {subtitle && <div className="text-[11px] text-[var(--text-muted)]">{subtitle}</div>}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-[11px] font-semibold text-[var(--text-muted)]">
          <span>Question {index + 1} sur {questions.length}</span>
          <span>Score : {score}</span>
        </div>
        <div className="h-2.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
          <div className="h-full bg-[var(--primary)] transition-all duration-300" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
              currentQ.subject === 'anatomy'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'bg-[var(--primary-soft)] text-[var(--primary)]'
            }`}
          >
            {currentQ.subject === 'anatomy' ? 'Anatomie' : 'Biochimie'}
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]">
            {currentQ.kind === 'vf' ? 'Vrai / Faux' : 'QCM PASS'}
          </span>
        </div>

        <h3 className="text-base sm:text-lg font-bold leading-snug">{currentQ.prompt}</h3>

        <div className={`grid gap-2.5 ${currentQ.kind === 'vf' ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {currentQ.options.map((opt, idx) => {
            const isSelected = selectedIdx === idx;
            const isCorrectOpt = idx === currentQ.correctIndex;
            let cls =
              'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--text)]';
            if (isAnswered) {
              if (isCorrectOpt) {
                cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-950/65 dark:text-emerald-100';
              } else if (isSelected && !isCorrectOpt) {
                cls = 'border-rose-600 bg-rose-50 text-rose-950 dark:border-rose-400 dark:bg-rose-950/65 dark:text-rose-100';
              } else {
                cls = 'border-[var(--border)] opacity-60 text-[var(--text-muted)]';
              }
            }
            return (
              <button
                key={idx}
                type="button"
                disabled={isAnswered}
                onClick={() => handleAnswer(idx)}
                className={`w-full text-left rounded-2xl border-2 px-4 py-3.5 text-sm font-semibold min-h-[52px] transition-colors flex items-center justify-between gap-3 ${cls}`}
              >
                <span>{opt}</span>
                {isAnswered && isCorrectOpt && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                {isAnswered && isSelected && !isCorrectOpt && <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div
            className={`rounded-2xl p-4 text-xs sm:text-sm leading-relaxed border ${
              isRight
                ? 'bg-emerald-50 border-emerald-400 text-emerald-950 dark:bg-emerald-950/65 dark:border-emerald-500/50 dark:text-emerald-100'
                : 'bg-amber-50 border-amber-400 text-amber-950 dark:bg-amber-950/65 dark:border-amber-500/50 dark:text-amber-100'
            }`}
          >
            <div className="font-bold mb-1">{isRight ? 'Exact !' : 'À retenir pour la prochaine fois :'}</div>
            <p>{currentQ.explanation}</p>
          </div>
        )}
      </div>

      {isAnswered && (
        <button
          type="button"
          onClick={handleNext}
          className="w-full py-3.5 rounded-2xl bg-[var(--primary)] text-white font-bold text-sm min-h-[50px] inline-flex items-center justify-center gap-2 shadow-sm"
        >
          {index + 1 < questions.length ? 'Question suivante' : 'Voir mon résultat'}
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function buildChapterQuizProps(chapter: Chapter, mode: 'quiz' | 'boss', difficulty: 1 | 2 | 3 = 1) {
  const pool =
    difficulty === 3
      ? chapter.questions
      : (() => {
          const filtered = chapter.questions.filter((q) => q.difficulty <= difficulty);
          return filtered.length >= 4 ? filtered : chapter.questions;
        })();
  const qs =
    mode === 'boss'
      ? [...pool].sort((a, b) => b.difficulty - a.difficulty).slice(0, 7)
      : pool;
  const diffLabel = difficulty === 1 ? 'Découverte' : difficulty === 2 ? 'Passerelle' : 'Concours PASS';
  return {
    title: mode === 'boss' ? `Boss : ${chapter.shortTitle}` : `Quiz : ${chapter.shortTitle}`,
    subtitle:
      mode === 'boss'
        ? `${diffLabel} · Atteins 70 % pour valider !`
        : `${diffLabel} · ${qs.length} questions`,
    chapterId: chapter.id,
    subject: chapter.subject,
    mode,
    questions: qs,
  };
}
