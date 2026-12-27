import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Compass,
  Lightbulb,
  Play,
  RotateCw,
  Trophy,
} from 'lucide-react';
import type { Chapter } from '../types';
import { useProgress } from '../lib/progressStore';
import { AnatomyViewer3D } from './AnatomyViewer3D';
import { BiochemistryLab } from './BiochemistryLab';
import { QuizEngine, buildChapterQuizProps } from './QuizEngine';

interface ChapterWorkspaceProps {
  chapter: Chapter;
  onBack: () => void;
  onOpenChapter: (chapterId: string) => void;
}

export function ChapterWorkspace({ chapter, onBack, onOpenChapter }: ChapterWorkspaceProps) {
  const { state, markFicheRead } = useProgress();
  const prog = state.chapterProgress[chapter.id];

  const [mobileTab, setMobileTab] = useState<'fiche' | 'lab' | 'quiz'>('fiche');
  const [activeMode, setActiveMode] = useState<'none' | 'quiz' | 'boss' | 'flashcards'>('none');

  if (activeMode !== 'none') {
    if (activeMode === 'flashcards') {
      return (
        <QuizEngine
          title={`Flashcards : ${chapter.shortTitle}`}
          chapterId={chapter.id}
          subject={chapter.subject}
          mode="flashcards"
          questions={[]}
          flashcards={chapter.flashcards}
          onClose={() => setActiveMode('none')}
        />
      );
    }
    const quizProps = buildChapterQuizProps(chapter, activeMode, state.profile.difficultyLevel);
    return <QuizEngine {...quizProps} onClose={() => setActiveMode('none')} />;
  }

  const ficheContent = (
    <div className="space-y-4">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <p className="text-sm leading-relaxed">{chapter.sheet.summary}</p>
        <div className="grid grid-cols-1 gap-3">
          <div className="rounded-2xl bg-[var(--surface-muted)] p-4 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent)]">
              L’essentiel Terminale
            </h3>
            <ul className="space-y-1.5 text-sm leading-relaxed list-disc pl-4">
              {chapter.sheet.essentielTerminale.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-[var(--primary-soft)]/55 border border-[var(--primary)]/20 p-4 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--primary)]">
              Cap PASS / LAS
            </h3>
            <ul className="space-y-1.5 text-sm leading-relaxed list-disc pl-4">
              {chapter.sheet.capPass.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Mnemonic */}
      <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
          <Lightbulb className="w-4 h-4" /> Moyen mnémotechnique
        </div>
        <div className="font-bold text-sm sm:text-base">{chapter.sheet.mnemotechnique.phrase}</div>
        <p className="text-xs text-[var(--text-muted)]">{chapter.sheet.mnemotechnique.detail}</p>
      </div>

      {/* Exam traps */}
      <div className="rounded-3xl border border-rose-500/25 bg-rose-500/8 p-4 space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-300">
          <AlertTriangle className="w-4 h-4" /> Pièges classiques de concours
        </div>
        <ul className="space-y-1.5 text-sm leading-relaxed list-disc pl-4">
          {chapter.sheet.piegesConcours.map((trap, i) => (
            <li key={i}>{trap}</li>
          ))}
        </ul>
      </div>

      {/* Key terms */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
          Lexique & Repères clés
        </h3>
        <div className="divide-y divide-[var(--border)]">
          {chapter.sheet.keyTerms.map((kt) => (
            <div key={kt.term} className="py-2.5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-bold text-sm">{kt.term}</span>
                {kt.latinOrFormula && (
                  <span className="text-xs font-mono text-[var(--primary)]">{kt.latinOrFormula}</span>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">{kt.definition}</p>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => markFicheRead(chapter.id, chapter.subject)}
        className={`w-full py-3.5 rounded-2xl font-bold text-sm min-h-[48px] inline-flex items-center justify-center gap-2 transition-colors ${
          prog?.ficheRead
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
            : 'bg-[var(--primary)] text-white'
        }`}
      >
        <CheckCircle2 className="w-4 h-4" />
        {prog?.ficheRead ? 'Fiche déjà validée' : 'Marquer la fiche comme lue (+30 XP)'}
      </button>
    </div>
  );

  const labContent =
    chapter.subject === 'anatomy' ? (
      <AnatomyViewer3D
        initialPreset={chapter.anatomyFocusPreset ?? 'corps'}
        filterChapterId={chapter.id}
        compact
        onOpenChapter={onOpenChapter}
      />
    ) : (
      <BiochemistryLab
        initialTab={chapter.linkedPathwayId ? 'pathways' : chapter.id === 'bio-enzymologie' ? 'enzymes' : 'molecules'}
        initialMoleculeId={chapter.linkedMoleculeIds?.[0] ?? 'glucose'}
        initialPathwayId={chapter.linkedPathwayId ?? 'glycolyse'}
        compact
      />
    );

  const quizActions = (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setActiveMode('quiz')}
          className="text-left rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--primary)] transition-colors space-y-2"
        >
          <div className="w-10 h-10 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
            <Play className="w-5 h-5" />
          </div>
          <div className="font-bold text-base">Quiz d’ancrage</div>
          <p className="text-xs text-[var(--text-muted)]">
            {chapter.questions.length} questions QCM & Vrai/Faux avec explications immédiates.
          </p>
          {(prog?.quizBestScore ?? 0) > 0 && (
            <div className="text-xs font-bold text-[var(--primary)]">Meilleur score : {prog?.quizBestScore} %</div>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('flashcards')}
          className="text-left rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--accent)] transition-colors space-y-2"
        >
          <div className="w-10 h-10 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <RotateCw className="w-5 h-5" />
          </div>
          <div className="font-bold text-base">Flashcards rapides</div>
          <p className="text-xs text-[var(--text-muted)]">
            {chapter.flashcards.length} cartes recto-verso parfaites pour réviser dans la voiture.
          </p>
        </button>
      </div>

      <button
        type="button"
        onClick={() => setActiveMode('boss')}
        className="w-full text-left rounded-3xl p-5 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm flex items-center justify-between gap-4 hover:opacity-95 transition-opacity"
      >
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-100">
            Défi de fin de chapitre
          </div>
          <div className="text-lg font-extrabold">
            {prog?.bossCleared ? 'Boss vaincu ! (Rejouer)' : 'Affronter le Boss'}
          </div>
          <div className="text-xs text-white/90">7 questions sélectionnées · Score ≥ 70 % · Bonus +60 XP</div>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
          <Trophy className="w-6 h-6" />
        </div>
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] min-h-[42px] min-w-[42px] flex items-center justify-center"
            aria-label="Retour au parcours"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">
              Chapitre {chapter.order} · {chapter.subject === 'anatomy' ? 'Anatomie' : 'Biochimie'}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">{chapter.title}</h1>
          </div>
        </div>
        <div className="px-3.5 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-xs font-extrabold">
          Maîtrise : {prog?.masteryPct ?? 0} %
        </div>
      </div>

      {/* Mobile Tab Switcher */}
      <div className="grid grid-cols-3 gap-1.5 lg:hidden bg-[var(--surface-muted)] p-1 rounded-2xl">
        {(
          [
            { id: 'fiche', label: 'Fiche', icon: BookOpen },
            { id: 'lab', label: '3D / Labo', icon: Compass },
            { id: 'quiz', label: 'Quiz & Boss', icon: Trophy },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setMobileTab(id)}
            className={`py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 min-h-[42px] transition-colors ${
              mobileTab === id ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* Adaptive Content: Split-screen on tablet landscape (lg+), tabbed on mobile */}
      <div className="hidden lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start">
        <div className="lg:col-span-6 sticky top-4 space-y-4">
          {labContent}
        </div>
        <div className="lg:col-span-6 space-y-5">
          {quizActions}
          {ficheContent}
        </div>
      </div>

      <div className="lg:hidden">
        {mobileTab === 'fiche' && ficheContent}
        {mobileTab === 'lab' && labContent}
        {mobileTab === 'quiz' && quizActions}
      </div>
    </div>
  );
}
