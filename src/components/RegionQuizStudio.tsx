import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bone,
  CheckCircle2,
  Compass,
  Eye,
  Focus,
  Heart,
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

function categoryBadge(cat: AnatomyStructure3D['category']): string {
  if (cat === 'os') return 'Os du squelette';
  if (cat === 'muscle') return 'Muscle';
  if (cat === 'vaisseau') return 'Vaisseau';
  return 'Organe';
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
  const [viewerMode, setViewerMode] = useState<'plate' | '3d'>('plate');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'os' | 'organes'>('all');
  const [isolation, setIsolation] = useState<IsolationMode>('solo');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tourIndex, setTourIndex] = useState<number>(-1);

  // Quiz state (tactile + visual) — snapshot masteredStructures so answering NEVER reshuffles mid-quiz!
  const [quizSeed, setQuizSeed] = useState(() => Date.now());
  const [quizMasteredSnapshot, setQuizMasteredSnapshot] = useState<Record<string, DifficultyLevel>>(
    () => ({ ...(state.profile.masteredStructures ?? {}) })
  );
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [hintShown, setHintShown] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [wrongTapId, setWrongTapId] = useState<string | null>(null);
  const [attemptsOnCurrent, setAttemptsOnCurrent] = useState(0);
  const [revealedTarget, setRevealedTarget] = useState(false);
  const [chosenChoiceId, setChosenChoiceId] = useState<string | null>(null);
  const [quizDone, setQuizDone] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  const wrongTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
    };
  }, []);

  const regionStructures = useMemo(
    () => ANATOMY_STRUCTURES.filter((s) => s.regionId === regionId),
    [regionId]
  );
  const bones = useMemo(() => regionStructures.filter((s) => s.category === 'os'), [regionStructures]);
  const organs = useMemo(() => regionStructures.filter((s) => s.category !== 'os'), [regionStructures]);
  const orderedTourList = useMemo(() => [...bones, ...organs], [bones, organs]);

  const quizItems = useMemo(
    () =>
      buildRegionQuizItems(regionId, difficulty, 0, quizSeed, {
        categoryFilter,
        masteredStructures: quizMasteredSnapshot,
      }),
    [regionId, difficulty, quizSeed, categoryFilter, quizMasteredSnapshot]
  );
  const currentItem = quizItems[qIdx];

  const mastery = useMemo(
    () => computeRegionMastery(region, state.profile.masteredStructures, difficulty),
    [region, state.profile.masteredStructures, difficulty]
  );

  const unmasteredCount = useMemo(() => {
    const map = state.profile.masteredStructures ?? {};
    return regionStructures.filter((s) => (map[s.id] ?? 0) < difficulty).length;
  }, [regionStructures, state.profile.masteredStructures, difficulty]);

  const selectedStruct = useMemo(
    () => ANATOMY_STRUCTURES.find((s) => s.id === selectedId) ?? null,
    [selectedId]
  );

  const nextRegion = useMemo(() => {
    const idx = BODY_REGIONS.findIndex((r) => r.id === regionId);
    return BODY_REGIONS[(idx + 1) % BODY_REGIONS.length];
  }, [regionId]);

  const resetQuizState = (newSnapshot = true) => {
    setQuizSeed((s) => s + 31);
    if (newSnapshot) {
      setQuizMasteredSnapshot({ ...(state.profile.masteredStructures ?? {}) });
    }
    setQIdx(0);
    setScore(0);
    setEarnedXp(0);
    setHintShown(false);
    setFeedback(null);
    setWrongTapId(null);
    setAttemptsOnCurrent(0);
    setRevealedTarget(false);
    setChosenChoiceId(null);
    setQuizDone(false);
  };

  const startActivity = (nextAct: 'explore' | 'tactile' | 'visual') => {
    setActivity(nextAct);
    resetQuizState(true);
    setTourIndex(-1);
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

  const handleDifficultyChange = (lvl: DifficultyLevel) => {
    setDifficultyLevel(lvl);
    if (activity !== 'explore') {
      setQuizSeed((s) => s + 43);
      setQuizMasteredSnapshot({ ...(state.profile.masteredStructures ?? {}) });
      setQIdx(0);
      setScore(0);
      setEarnedXp(0);
      setHintShown(false);
      setFeedback(null);
      setWrongTapId(null);
      setAttemptsOnCurrent(0);
      setRevealedTarget(false);
      setChosenChoiceId(null);
      setQuizDone(false);
    }
  };

  const handleCategoryChange = (nextCat: 'all' | 'os' | 'organes') => {
    setCategoryFilter(nextCat);
    if (activity !== 'explore') {
      setQuizSeed((s) => s + 59);
      setQuizMasteredSnapshot({ ...(state.profile.masteredStructures ?? {}) });
      setQIdx(0);
      setScore(0);
      setEarnedXp(0);
      setHintShown(false);
      setFeedback(null);
      setWrongTapId(null);
      setAttemptsOnCurrent(0);
      setRevealedTarget(false);
      setChosenChoiceId(null);
      setQuizDone(false);
      setSelectedId(null);
    }
  };

  const advanceQuiz = () => {
    setFeedback(null);
    setHintShown(false);
    setWrongTapId(null);
    setAttemptsOnCurrent(0);
    setRevealedTarget(false);
    setChosenChoiceId(null);
    if (qIdx + 1 < quizItems.length) {
      setQIdx((i) => i + 1);
      if (activity === 'tactile') setSelectedId(null);
    } else {
      setQuizDone(true);
    }
  };

  const handleRevealTarget = () => {
    if (!currentItem) return;
    setRevealedTarget(true);
    setSelectedId(currentItem.target.id);
    setWrongTapId(null);
    setFeedback({
      ok: false,
      text: `Le voici : ${currentItem.target.name}. ${currentItem.target.simpleHint}`,
    });
  };

  const handleTourStep = (nextIdx: number) => {
    if (orderedTourList.length === 0) return;
    const bounded = (nextIdx + orderedTourList.length) % orderedTourList.length;
    const st = orderedTourList[bounded];
    setTourIndex(bounded);
    setSelectedId(st.id);
    recordStructureDiscovered(st.id);
  };

  const handleStructureSelect = (struct: AnatomyStructure3D) => {
    recordStructureDiscovered(struct.id);

    if (activity === 'explore') {
      setSelectedId(struct.id);
      const idx = orderedTourList.findIndex((s) => s.id === struct.id);
      if (idx >= 0) setTourIndex(idx);
      return;
    }

    if (activity === 'tactile' && currentItem && !feedback?.ok && !revealedTarget) {
      if (struct.id === currentItem.target.id) {
        const res = recordStructureMastered(struct.id, struct.chapterId, difficulty);
        setScore((s) => s + 1);
        setEarnedXp((x) => x + res.xpGained);
        setSelectedId(struct.id);
        setWrongTapId(null);
        setFeedback({
          ok: true,
          text: `Bravo ! C’est bien : ${struct.name} (+${res.xpGained} XP)`,
        });
      } else {
        setAttemptsOnCurrent((a) => a + 1);
        setWrongTapId(struct.id);
        if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
        wrongTimerRef.current = window.setTimeout(() => setWrongTapId(null), 1500);
        setFeedback({
          ok: false,
          text: `Tu as touché « ${struct.name} ». Essaie encore !`,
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

  // Visual Quiz isolates & dynamically zooms onto the target; Tactile reveals on right answer or reveal
  const viewerSelectedId =
    activity === 'visual' && currentItem && !quizDone ? currentItem.target.id : selectedId;
  const viewerIsolation: IsolationMode =
    activity === 'visual'
      ? 'solo'
      : activity === 'tactile' && !feedback?.ok && !revealedTarget
        ? 'none'
        : isolation;
  const tactileTargetLayer =
    activity === 'tactile' && !quizDone && !feedback?.ok && !revealedTarget && currentItem
      ? { system: currentItem.target.system, id: currentItem.target.id }
      : null;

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

        {/* HD Plate / 3D Switcher (Planche HD default for ultra-realistic visual revision!) */}
        <div className="inline-flex bg-[var(--surface-muted)] p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setViewerMode('plate')}
            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[36px] ${
              viewerMode === 'plate' ? 'bg-[var(--surface)] text-[var(--primary)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" /> Planche HD
          </button>
          <button
            type="button"
            onClick={() => setViewerMode('3d')}
            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 min-h-[36px] ${
              viewerMode === '3d' ? 'bg-[var(--surface)] text-[var(--primary)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" /> Modèle 3D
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
              onClick={() => handleDifficultyChange(lvl)}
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

      {/* Category Filter Bar (when region has both bones and organs) */}
      {bones.length > 0 && organs.length > 0 && activity !== 'explore' && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-[var(--text-muted)] mr-1">Réviser :</span>
          {(
            [
              { id: 'all', label: `Tout (${regionStructures.length})`, icon: Sparkles },
              { id: 'os', label: `Os seuls (${bones.length})`, icon: Bone },
              { id: 'organes', label: `Organes & muscles (${organs.length})`, icon: Heart },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleCategoryChange(id)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 border transition-colors ${
                categoryFilter === id
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--primary)]'
              }`}
            >
              <Icon className="w-3 h-3" /> {label}
            </button>
          ))}
        </div>
      )}

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Ultra-Realistic HD Plate / Interactive 3D */}
        <div className="lg:col-span-7 space-y-2.5">
          {viewerMode === 'plate' ? (
            <AnatomicalPlateViewer
              regionId={regionId}
              selectedId={viewerSelectedId}
              wrongTapId={wrongTapId}
              activePlaneHintId={activity === 'tactile' && !quizDone ? currentItem?.target.id ?? null : null}
              isolateSelected={viewerIsolation === 'solo'}
              hideLabels={activity !== 'explore' && !feedback?.ok && !revealedTarget && !chosenChoiceId}
              showTargetPins={activity === 'tactile' && difficulty === 1 && !quizDone && !feedback?.ok && !revealedTarget}
              showAllLabelsDefault={activity === 'explore' && difficulty === 1}
              onSelect={handleStructureSelect}
            />
          ) : (
            <AnatomyViewer3D
              regionId={regionId}
              controlledSelectedId={viewerSelectedId}
              isolationModeOverride={viewerIsolation}
              quizTargetLayer={tactileTargetLayer}
              hideInternalControls
              disableLocateButton
              compact
              onStructureTap={handleStructureSelect}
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
                  onClick={() => {
                    setSelectedId(null);
                    setTourIndex(-1);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Tout revoir
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Guided Tour & Element Checklist OR Quiz Card */}
        <div className="lg:col-span-5 space-y-3">
          {activity === 'explore' && (
            <>
              {/* Step-by-step Guided Tour bar */}
              <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3.5 flex items-center justify-between gap-2 shadow-sm">
                <button
                  type="button"
                  onClick={() => handleTourStep(tourIndex <= 0 ? orderedTourList.length - 1 : tourIndex - 1)}
                  className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-xs font-bold inline-flex items-center gap-1 min-h-[38px]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Préc.
                </button>
                <div className="text-center min-w-0">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--primary)]">
                    Visite guidée
                  </div>
                  <div className="text-xs font-bold truncate">
                    {tourIndex >= 0
                      ? `${tourIndex + 1} / ${orderedTourList.length}`
                      : `Découvrir (${orderedTourList.length})`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleTourStep(tourIndex + 1)}
                  className="px-3 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold inline-flex items-center gap-1 min-h-[38px]"
                >
                  Suivant <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Active structure card */}
              {selectedStruct ? (
                <div className="rounded-3xl border border-[var(--primary)]/35 bg-[var(--surface)] p-4 shadow-sm space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                        {categoryBadge(selectedStruct.category)}
                      </span>
                      <h2 className="text-lg font-extrabold mt-1">{selectedStruct.name}</h2>
                      {difficulty >= 2 && (
                        <div className="text-xs italic text-[var(--text-muted)]">{selectedStruct.latinName}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(null);
                        setTourIndex(-1);
                      }}
                      className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)]"
                    >
                      Tout voir
                    </button>
                  </div>

                  <p className="text-sm leading-relaxed">
                    <strong>Où le repérer :</strong> {selectedStruct.simpleHint}
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                    <strong className="text-[var(--text)]">À quoi il sert :</strong> {selectedStruct.role}
                  </p>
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
                  <div className="font-bold text-sm">
                    {difficulty === 1
                      ? 'Appuie sur « Suivant » ou touche un os / organe'
                      : 'Touche un os ou un organe pour l’isoler seul'}
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    Chaque élément de cette partie est séparé individuellement. Clique directement sur l’illustration HD ou utilise les pastilles ci-dessous pour zoomer dessus.
                  </p>
                </div>
              )}

              {/* Bones List */}
              {bones.length > 0 && (
                <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                    <Bone className="w-3.5 h-3.5" /> Os de cette partie ({bones.length})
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
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-500" /> Organes, vaisseaux & muscles ({organs.length})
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
                {unmasteredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => startActivity(activity)}
                    className="w-full py-3 rounded-2xl bg-amber-500 text-white font-bold text-sm"
                  >
                    Réviser les {unmasteredCount} élément{unmasteredCount > 1 ? 's' : ''} restant{unmasteredCount > 1 ? 's' : ''}
                  </button>
                )}
                {difficulty < 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      setDifficultyLevel((difficulty + 1) as DifficultyLevel);
                      resetQuizState(true);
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
                    width: `${Math.round(((qIdx + (feedback?.ok || revealedTarget ? 1 : 0)) / quizItems.length) * 100)}%`,
                    background: region.accentColor,
                  }}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                    {currentItem.target.category === 'os' ? 'Os à trouver' : categoryBadge(currentItem.target.category) + ' à trouver'}
                  </span>
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Touche directement sur l’illustration :
                </div>
                <div className="text-lg sm:text-xl font-extrabold leading-snug text-[var(--text)]">
                  {currentItem.prompt}
                </div>
              </div>

              {/* Level 1 shows easy clue directly; Level 2/3 hide behind toggle */}
              {difficulty === 1 ? (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-300 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-950 dark:bg-emerald-950/55 dark:border-emerald-500/40 dark:text-emerald-100">
                  <strong>Repère facile :</strong> {currentItem.target.simpleHint}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setHintShown(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]"
                >
                  <HelpCircle className="w-4 h-4" />
                  {hintShown ? currentItem.hint : 'Besoin d’un indice ?'}
                </button>
              )}

              {feedback && (
                <div
                  className={`rounded-2xl p-3.5 text-xs sm:text-sm font-medium flex items-start gap-2 border ${
                    feedback.ok
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950 dark:bg-emerald-950/65 dark:border-emerald-500/50 dark:text-emerald-100'
                      : 'bg-amber-50 border-amber-400 text-amber-950 dark:bg-amber-950/65 dark:border-amber-500/50 dark:text-amber-100'
                  }`}
                >
                  {feedback.ok ? (
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  ) : (
                    <Sparkles className="w-4 h-4 mt-0.5 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              {!feedback?.ok && !revealedTarget && attemptsOnCurrent >= 2 && (
                <button
                  type="button"
                  onClick={handleRevealTarget}
                  className="w-full py-2.5 rounded-2xl border border-amber-500 bg-amber-50 text-amber-950 dark:bg-amber-950/60 dark:border-amber-500/50 dark:text-amber-100 font-bold text-xs min-h-[42px]"
                >
                  Montrer où il est (pour apprendre)
                </button>
              )}

              {(feedback?.ok || revealedTarget) && (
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
                  let cls = 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]';
                  if (chosenChoiceId) {
                    if (isRight) cls = 'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-950/65 dark:text-emerald-100';
                    else if (isPicked) cls = 'border-rose-600 bg-rose-50 text-rose-950 dark:border-rose-400 dark:bg-rose-950/65 dark:text-rose-100';
                    else cls = 'border-[var(--border)] opacity-60 text-[var(--text-muted)]';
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
                      {chosenChoiceId && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                      {chosenChoiceId && isPicked && !isRight && <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {feedback && (
                <div
                  className={`rounded-2xl p-3 text-xs leading-relaxed border font-medium ${
                    feedback.ok
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950 dark:bg-emerald-950/65 dark:border-emerald-500/50 dark:text-emerald-100'
                      : 'bg-amber-50 border-amber-400 text-amber-950 dark:bg-amber-950/65 dark:border-amber-500/50 dark:text-amber-100'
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
