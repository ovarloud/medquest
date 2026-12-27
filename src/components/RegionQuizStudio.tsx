import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Eye,
  Focus,
  HelpCircle,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import { ANATOMY_STRUCTURES } from '../data/anatomyStructures3D';
import { BODY_REGIONS, DIFFICULTY_META, getRegionById } from '../data/bodyRegions';
import { buildRegionQuizItems, computeRegionMastery } from '../lib/gamification';
import { useProgress } from '../lib/progressStore';
import type { AnatomyStructure3D, BodyRegionId, DifficultyLevel } from '../types';
import { AnatomyViewer3D, type IsolationMode } from './AnatomyViewer3D';
import { AnatomicalPlateViewer } from './AnatomicalPlateViewer';

interface RegionQuizStudioProps {
  regionId: BodyRegionId;
  initialActivity?: 'explore' | 'tactile' | 'visual';
  onBack: () => void;
  onOpenRegion: (nextRegionId: BodyRegionId, activity?: 'explore' | 'tactile' | 'visual') => void;
  onOpenChapter: (chapterId: string) => void;
}

export function RegionQuizStudio({
  regionId,
  initialActivity = 'explore',
  onBack,
  onOpenRegion,
  onOpenChapter,
}: RegionQuizStudioProps) {
  const { state, setDifficultyLevel, recordStructureDiscovered, recordStructureMastered } = useProgress();
  const region = useMemo(() => getRegionById(regionId), [regionId]);
  const difficulty = state.profile.difficultyLevel;

  const [activity, setActivity] = useState<'explore' | 'tactile' | 'visual'>(initialActivity);
  const [viewerMode, setViewerMode] = useState<'3d' | 'plate'>('3d');
  const [isolation, setIsolation] = useState<IsolationMode>('solo');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Quiz state (tactile + visual)
  const [quizSeed, setQuizSeed] = useState(() => Date.now());
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [hintShown, setHintShown] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [chosenChoiceId, setChosenChoiceId] = useState<string | null>(null);
  const [quizDone, setQuizDone] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  const regionStructures = useMemo(
    () => ANATOMY_STRUCTURES.filter((s) => s.regionId === regionId),
    [regionId]
  );
  const bones = useMemo(() => regionStructures.filter((s) => s.category === 'os'), [regionStructures]);
  const organs = useMemo(() => regionStructures.filter((s) => s.category !== 'os'), [regionStructures]);

  const quizItems = useMemo(
    () => buildRegionQuizItems(regionId, difficulty, Math.min(8, regionStructures.length), quizSeed),
    [regionId, difficulty, regionStructures.length, quizSeed]
  );
  const currentItem = quizItems[qIdx];

  const mastery = useMemo(
    () => computeRegionMastery(region, state.profile.masteredStructures, difficulty),
    [region, state.profile.masteredStructures, difficulty]
  );

  const selectedStruct = useMemo(
    () => ANATOMY_STRUCTURES.find((s) => s.id === selectedId) ?? null,
    [selectedId]
  );

  const nextRegion = useMemo(() => {
    const idx = BODY_REGIONS.findIndex((r) => r.id === regionId);
    return BODY_REGIONS[(idx + 1) % BODY_REGIONS.length];
  }, [regionId]);

  const startActivity = (nextAct: 'explore' | 'tactile' | 'visual') => {
    setActivity(nextAct);
    setQuizSeed((s) => s + 17);
    setQIdx(0);
    setScore(0);
    setEarnedXp(0);
    setHintShown(false);
    setFeedback(null);
    setChosenChoiceId(null);
    setQuizDone(false);
    if (nextAct === 'explore') {
      setSelectedId(null);
      setIsolation('solo');
    } else if (nextAct === 'tactile') {
      setSelectedId(null);
      setIsolation('none');
    } else {
      setIsolation('solo');
    }
  };

  const advanceQuiz = () => {
    setFeedback(null);
    setHintShown(false);
    setChosenChoiceId(null);
    if (qIdx + 1 < quizItems.length) {
      setQIdx((i) => i + 1);
      if (activity === 'tactile') setSelectedId(null);
    } else {
      setQuizDone(true);
    }
  };

  const handleStructureSelect = (struct: AnatomyStructure3D) => {
    recordStructureDiscovered(struct.id);

    if (activity === 'explore') {
      setSelectedId(struct.id);
      return;
    }

    if (activity === 'tactile' && currentItem && !feedback?.ok) {
      if (struct.id === currentItem.target.id) {
        const res = recordStructureMastered(struct.id, struct.chapterId, difficulty);
        setScore((s) => s + 1);
        setEarnedXp((x) => x + res.xpGained);
        setSelectedId(struct.id);
        setFeedback({
          ok: true,
          text: `Bravo ! C’est bien : ${struct.name} (+${res.xpGained} XP)`,
        });
      } else {
        setFeedback({
          ok: false,
          text: `Tu as touché « ${struct.name} ». Essaie encore ! Indice : ${currentItem.target.simpleHint}`,
        });
      }
    }
  };

  const handleVisualChoice = (choice: AnatomyStructure3D) => {
    if (!currentItem || chosenChoiceId) return;
    setChosenChoiceId(choice.id);
    if (choice.id === currentItem.target.id) {
      const res = recordStructureMastered(currentItem.target.id, currentItem.target.chapterId, difficulty);
      setScore((s) => s + 1);
      setEarnedXp((x) => x + res.xpGained);
      setFeedback({
        ok: true,
        text: `Exact ! ${currentItem.target.name} (+${res.xpGained} XP)`,
      });
    } else {
      setFeedback({
        ok: false,
        text: `C’était : ${currentItem.target.name}. ${currentItem.target.simpleHint}`,
      });
    }
  };

  // In Visual Quiz, the viewer automatically isolates & dynamically zooms onto the target
  const viewerSelectedId = activity === 'visual' && currentItem && !quizDone ? currentItem.target.id : selectedId;
  const viewerIsolation: IsolationMode =
    activity === 'visual' ? 'solo' : activity === 'tactile' && !feedback?.ok ? 'none' : isolation;

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] min-h-[42px] min-w-[42px] flex items-center justify-center"
            aria-label="Retour aux parties du corps"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: region.accentColor }}>
              Partie {region.order}/7 · {mastery.masteredCount}/{mastery.totalCount} maîtrisés ({mastery.pct}%)
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">{region.title}</h1>
          </div>
        </div>

        {/* 3D / HD Plate Switcher */}
        <div className="inline-flex bg-[var(--surface-muted)] p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setViewerMode('3d')}
            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[36px] ${
              viewerMode === '3d' ? 'bg-[var(--surface)] text-[var(--primary)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" /> Modèle 3D
          </button>
          <button
            type="button"
            onClick={() => setViewerMode('plate')}
            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[36px] ${
              viewerMode === 'plate' ? 'bg-[var(--surface)] text-[var(--primary)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" /> Planche HD
          </button>
        </div>
      </div>

      {/* Difficulty Selector + Activity Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap bg-[var(--surface)] border border-[var(--border)] p-1 rounded-2xl gap-1 w-full sm:w-auto">
          {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                setDifficultyLevel(lvl);
                if (activity !== 'explore') {
                  setQIdx(0);
                  setScore(0);
                  setFeedback(null);
                  setChosenChoiceId(null);
                  setQuizDone(false);
                }
              }}
              className={`flex-1 sm:flex-none whitespace-nowrap px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors min-h-[34px] ${
                difficulty === lvl ? 'text-white shadow-sm' : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)]'
              }`}
              style={difficulty === lvl ? { background: DIFFICULTY_META[lvl].badgeColor } : undefined}
            >
              Niv. {lvl} · {DIFFICULTY_META[lvl].shortLabel}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-1.5 bg-[var(--surface-muted)] p-1 rounded-2xl w-full sm:w-auto shrink-0">
          {(
            [
              { id: 'explore', label: 'Explorer', icon: Eye },
              { id: 'tactile', label: 'Quiz tactile', icon: Target },
              { id: 'visual', label: 'Quiz visuel', icon: Sparkles },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => startActivity(id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 min-h-[38px] ${
                activity === id ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Interactive 3D / HD Plate */}
        <div className="lg:col-span-7 space-y-2.5">
          {viewerMode === '3d' ? (
            <AnatomyViewer3D
              regionId={regionId}
              controlledSelectedId={viewerSelectedId}
              isolationModeOverride={viewerIsolation}
              hideInternalControls
              disableLocateButton
              compact
              onStructureTap={handleStructureSelect}
            />
          ) : (
            <AnatomicalPlateViewer
              regionId={regionId}
              selectedId={viewerSelectedId}
              isolateSelected={viewerIsolation === 'solo'}
              hideLabels={activity !== 'explore' && !feedback?.ok && !chosenChoiceId}
              onSelect={handleStructureSelect}
            />
          )}

          {/* Isolation quick toggle during exploration */}
          {activity === 'explore' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex bg-[var(--surface)] border border-[var(--border)] p-1 rounded-xl gap-1">
                {(
                  [
                    { id: 'solo', label: 'Isoler seul', icon: Focus },
                    { id: 'ghost', label: 'Avec contexte', icon: Eye },
                    { id: 'none', label: 'Tout afficher', icon: Compass },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setIsolation(id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                      isolation === id ? 'bg-[var(--primary-soft)] text-[var(--primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {label}
                  </button>
                ))}
              </div>
              {selectedId && (
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Tout revoir
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Element Checklist OR Quiz Card */}
        <div className="lg:col-span-5 space-y-3">
          {activity === 'explore' && (
            <>
              {/* Active structure card */}
              {selectedStruct ? (
                <div className="rounded-3xl border border-[var(--primary)]/35 bg-[var(--surface)] p-4 shadow-sm space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                        {selectedStruct.category === 'os'
                          ? 'Os du squelette'
                          : selectedStruct.category === 'muscle'
                            ? 'Muscle'
                            : selectedStruct.category === 'vaisseau'
                              ? 'Vaisseau'
                              : 'Organe'}
                      </span>
                      <h2 className="text-lg font-extrabold mt-1">{selectedStruct.name}</h2>
                      <div className="text-xs italic text-[var(--text-muted)]">{selectedStruct.latinName}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)]"
                    >
                      Tout voir
                    </button>
                  </div>

                  <p className="text-sm leading-relaxed">
                    <strong>Repère simple :</strong> {selectedStruct.simpleHint}
                  </p>
                  {difficulty >= 2 && (
                    <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                      <strong className="text-[var(--text)]">Rôle :</strong> {selectedStruct.role}
                    </p>
                  )}
                  {difficulty >= 3 && (
                    <div className="rounded-2xl bg-[var(--primary-soft)]/60 p-3 text-xs leading-relaxed">
                      <strong className="text-[var(--primary)]">Concours PASS/LAS :</strong> {selectedStruct.passTip}
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startActivity('tactile')}
                      className="flex-1 py-2.5 rounded-xl bg-[var(--accent)] text-white text-xs font-bold min-h-[40px]"
                    >
                      Tester au quiz tactile
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenChapter(selectedStruct.chapterId)}
                      className="px-3.5 py-2.5 rounded-xl border border-[var(--border)] text-xs font-bold min-h-[40px]"
                    >
                      Fiche cours
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2">
                  <div className="font-bold text-sm">Touche un os ou un organe pour l’isoler seul</div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    Chaque élément de cette partie est séparé individuellement. Choisis une pastille ci-dessous ou clique directement sur le modèle pour zoomer dessus.
                  </p>
                </div>
              )}

              {/* Bones List */}
              {bones.length > 0 && (
                <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Os de cette partie ({bones.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {bones.map((b) => {
                      const mastered = (state.profile.masteredStructures?.[b.id] ?? 0) >= difficulty;
                      const active = selectedId === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => handleStructureSelect(b)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border min-h-[38px] transition-colors ${
                            active
                              ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                              : mastered
                                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                : 'bg-[var(--surface-muted)] border-[var(--border)] hover:border-[var(--primary)]'
                          }`}
                        >
                          {mastered && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                          {b.name.split(' (')[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Organs / Vessels / Muscles List */}
              {organs.length > 0 && (
                <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Organes, vaisseaux & muscles ({organs.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {organs.map((o) => {
                      const mastered = (state.profile.masteredStructures?.[o.id] ?? 0) >= difficulty;
                      const active = selectedId === o.id;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => handleStructureSelect(o)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border min-h-[38px] transition-colors ${
                            active
                              ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                              : mastered
                                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                : 'bg-[var(--surface-muted)] border-[var(--border)] hover:border-[var(--primary)]'
                          }`}
                        >
                          {mastered && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                          {o.name.split(' (')[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* QUIZ FINISHED */}
          {activity !== 'explore' && quizDone && (
            <div className="rounded-3xl border border-emerald-500/30 bg-[var(--surface)] p-6 text-center space-y-4 shadow-sm">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
                <Trophy className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold">Bravo ! {score}/{quizItems.length} réussis</h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  +{earnedXp} XP · Progression enregistrée sur « {region.title} »
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {difficulty < 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      setDifficultyLevel((difficulty + 1) as DifficultyLevel);
                      startActivity(activity);
                    }}
                    className="w-full py-3 rounded-2xl bg-[var(--primary)] text-white font-bold text-sm"
                  >
                    Passer au Niveau {difficulty + 1} ({DIFFICULTY_META[(difficulty + 1) as DifficultyLevel].shortLabel})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenRegion(nextRegion.id, activity)}
                  className="w-full py-3 rounded-2xl bg-[var(--accent)] text-white font-bold text-sm"
                >
                  Suivant : {nextRegion.title}
                </button>
                <button
                  type="button"
                  onClick={() => startActivity(activity)}
                  className="w-full py-2.5 rounded-2xl border border-[var(--border)] text-xs font-bold"
                >
                  Refaire ce quiz
                </button>
              </div>
            </div>
          )}

          {/* ACTIVE TACTILE QUIZ */}
          {activity === 'tactile' && !quizDone && currentItem && (
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold">
                <span style={{ color: DIFFICULTY_META[difficulty].badgeColor }}>
                  Quiz tactile · Question {qIdx + 1}/{quizItems.length}
                </span>
                <span>Score : {score}</span>
              </div>

              <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.round(((qIdx + (feedback?.ok ? 1 : 0)) / quizItems.length) * 100)}%`,
                    background: region.accentColor,
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Touche directement sur l’illustration :
                </div>
                <div className="text-base sm:text-lg font-extrabold leading-snug">{currentItem.prompt}</div>
              </div>

              <button
                type="button"
                onClick={() => setHintShown(true)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]"
              >
                <HelpCircle className="w-4 h-4" />
                {hintShown ? currentItem.hint : 'Besoin d’un indice ?'}
              </button>

              {feedback && (
                <div
                  className={`rounded-2xl p-3.5 text-xs sm:text-sm font-medium flex items-start gap-2 border ${
                    feedback.ok
                      ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                      : 'bg-amber-500/12 border-amber-500/30 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  {feedback.ok ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <Sparkles className="w-4 h-4 mt-0.5 shrink-0" />}
                  <span>{feedback.text}</span>
                </div>
              )}

              {feedback?.ok && (
                <button
                  type="button"
                  onClick={advanceQuiz}
                  className="w-full py-3 rounded-2xl bg-[var(--primary)] text-white font-bold text-sm min-h-[46px]"
                >
                  {qIdx + 1 < quizItems.length ? 'Question suivante' : 'Voir mon résultat'}
                </button>
              )}
            </div>
          )}

          {/* ACTIVE VISUAL QUIZ (isolated organ/bone -> choose among 4 cards) */}
          {activity === 'visual' && !quizDone && currentItem && (
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold">
                <span style={{ color: DIFFICULTY_META[difficulty].badgeColor }}>
                  Quiz visuel · Question {qIdx + 1}/{quizItems.length}
                </span>
                <span>Score : {score}</span>
              </div>

              <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.round(((qIdx + (chosenChoiceId ? 1 : 0)) / quizItems.length) * 100)}%`,
                    background: region.accentColor,
                  }}
                />
              </div>

              <div className="text-base font-extrabold">
                {difficulty === 1
                  ? 'Quel est cet os ou cet organe isolé ?'
                  : difficulty === 2
                    ? 'Identifie la structure isolée et son rôle :'
                    : 'Quel élément anatomique (PASS/LAS) est isolé ?'}
              </div>

              <div className="grid grid-cols-1 gap-2">
                {currentItem.choices.map((ch) => {
                  const isPicked = chosenChoiceId === ch.id;
                  const isRight = ch.id === currentItem.target.id;
                  let cls = 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]';
                  if (chosenChoiceId) {
                    if (isRight) cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200';
                    else if (isPicked) cls = 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200';
                    else cls = 'border-[var(--border)] opacity-55';
                  }
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={Boolean(chosenChoiceId)}
                      onClick={() => handleVisualChoice(ch)}
                      className={`text-left rounded-2xl border-2 px-4 py-3 text-sm font-bold min-h-[48px] flex items-center justify-between gap-2 transition-colors ${cls}`}
                    >
                      <div>
                        <div>{ch.name}</div>
                        {difficulty === 3 && (
                          <div className="text-[11px] font-normal italic opacity-80">{ch.latinName}</div>
                        )}
                      </div>
                      {chosenChoiceId && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                      {chosenChoiceId && isPicked && !isRight && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {feedback && (
                <div
                  className={`rounded-2xl p-3 text-xs leading-relaxed border ${
                    feedback.ok
                      ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                      : 'bg-amber-500/12 border-amber-500/30 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {chosenChoiceId && (
                <button
                  type="button"
                  onClick={advanceQuiz}
                  className="w-full py-3 rounded-2xl bg-[var(--primary)] text-white font-bold text-sm min-h-[46px]"
                >
                  {qIdx + 1 < quizItems.length ? 'Élément suivant' : 'Voir mon résultat'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
