import type {
  AnatomyStructure3D,
  AppState,
  BadgeDef,
  BodyRegionDef,
  BodyRegionId,
  Chapter,
  ChapterProgress,
  DifficultyLevel,
  LocalBackupPayload,
  QuizQuestion,
  RankDef,
  ReviewCard,
  UserProfile,
} from '../types';
import { ANATOMY_STRUCTURES } from '../data/anatomyStructures3D';
import { BODY_REGIONS } from '../data/bodyRegions';

export const RANKS: RankDef[] = [
  { level: 1, title: 'Terminale Curieuse', minXp: 0 },
  { level: 2, title: 'Apprentie Carabin', minXp: 180 },
  { level: 3, title: 'Exploratrice Anat’', minXp: 420 },
  { level: 4, title: 'Chimiste du Vivant', minXp: 750 },
  { level: 5, title: 'Primante Confirmée', minXp: 1180 },
  { level: 6, title: 'Externe en Herbe', minXp: 1700 },
  { level: 7, title: 'Tuteur PASS/LAS', minXp: 2350 },
  { level: 8, title: 'Major PASS/LAS', minXp: 3200 },
];

export const BADGES: BadgeDef[] = [
  { id: 'first-fiche', title: 'Première Fiche', description: 'Lire une fiche de cours complète.', color: '#0F766E', icon: 'book' },
  { id: 'explorer-3d', title: 'Œil d’Anatomiste', description: 'Identifier 3 structures dans la vue 3D.', color: '#0284C7', icon: 'eye' },
  { id: 'streak-3', title: 'Rythme Régulier', description: 'Atteindre une série de 3 jours.', color: '#EA580C', icon: 'flame' },
  { id: 'streak-7', title: 'Semaine Parfaite', description: 'Atteindre une série de 7 jours.', color: '#DC2626', icon: 'flame' },
  { id: 'car-rider', title: 'Championne du Trajet', description: 'Terminer une session Mode Trajet 5 min.', color: '#7C3AED', icon: 'car' },
  { id: 'pathway-master', title: 'Maître des Voies', description: 'Reconstruire une voie métabolique.', color: '#059669', icon: 'sparkles' },
  { id: 'boss-first', title: 'Premier Boss Vaincu', description: 'Réussir un Défi Boss de chapitre.', color: '#D97706', icon: 'trophy' },
  { id: 'anat-half', title: 'Cap Anatomie', description: 'Maîtriser 3 chapitres d’Anatomie à ≥ 70 %.', color: '#0369A1', icon: 'heart' },
  { id: 'bio-half', title: 'Cap Biochimie', description: 'Maîtriser 3 chapitres de Biochimie à ≥ 70 %.', color: '#0D9488', icon: 'flask' },
  { id: 'xp-1000', title: 'Cap des 1 000 XP', description: 'Cumuler 1 000 XP au total.', color: '#CA8A04', icon: 'award' },
  { id: 'first-region', title: 'Partie Maîtrisée', description: 'Maîtriser 100 % d’une partie du corps.', color: '#059669', icon: 'compass' },
  { id: 'bones-collector', title: 'Maître des Os', description: 'Connaître au moins 12 os du squelette.', color: '#0284C7', icon: 'bone' },
  { id: 'body-explorer-20', title: 'Cartographe du Corps', description: 'Découvrir 20 os ou organes distincts.', color: '#7C3AED', icon: 'sparkles' },
];

export function computeLevelInfo(xp: number): {
  level: number;
  title: string;
  currentMinXp: number;
  nextLevelXp: number | null;
  progressPct: number;
} {
  let rank = RANKS[0];
  let next: RankDef | null = null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      rank = RANKS[i];
      next = RANKS[i + 1] ?? null;
    }
  }
  if (!next) {
    return {
      level: rank.level,
      title: rank.title,
      currentMinXp: rank.minXp,
      nextLevelXp: null,
      progressPct: 100,
    };
  }
  const span = Math.max(1, next.minXp - rank.minXp);
  const progressPct = Math.min(100, Math.max(0, Math.round(((xp - rank.minXp) / span) * 100)));
  return {
    level: rank.level,
    title: rank.title,
    currentMinXp: rank.minXp,
    nextLevelXp: next.minXp,
    progressPct,
  };
}

export function computeMasteryPct(progress: Partial<ChapterProgress>): number {
  const fiche = progress.ficheRead ? 20 : 0;
  const explorer = progress.explorerDone ? 20 : 0;
  const quiz = Math.round(((Math.min(100, Math.max(0, progress.quizBestScore ?? 0))) / 100) * 35);
  const boss = progress.bossCleared ? 25 : 0;
  return Math.min(100, fiche + explorer + quiz + boss);
}

export function todayIsoDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function computeNextStreak(lastStudyDate: string, currentStreak: number, now: Date = new Date()): number {
  const today = todayIsoDate(now);
  if (!lastStudyDate) return 1;
  if (lastStudyDate === today) return Math.max(1, currentStreak);

  const lastMs = Date.parse(`${lastStudyDate}T00:00:00Z`);
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  const diffDays = Math.round((todayMs - lastMs) / 86_400_000);
  if (diffDays === 1) return Math.max(1, currentStreak) + 1;
  return 1;
}

export function computeNextReview(
  existing: ReviewCard | undefined,
  question: QuizQuestion,
  isCorrect: boolean,
  now: Date = new Date()
): ReviewCard {
  const nowIso = now.toISOString();
  if (!isCorrect) {
    // Revoir rapidement (dans 10 minutes si 1re erreur, puis 1 h)
    const retryMs = now.getTime() + 10 * 60_000;
    return {
      questionId: question.id,
      chapterId: question.chapterId,
      subject: question.subject,
      wrongCount: (existing?.wrongCount ?? 0) + 1,
      correctStreak: 0,
      nextReviewAt: new Date(retryMs).toISOString(),
      lastReviewedAt: nowIso,
    };
  }
  const streak = (existing?.correctStreak ?? 0) + 1;
  const days = streak === 1 ? 1 : streak === 2 ? 3 : streak === 3 ? 7 : 14;
  return {
    questionId: question.id,
    chapterId: question.chapterId,
    subject: question.subject,
    wrongCount: existing?.wrongCount ?? 0,
    correctStreak: streak,
    nextReviewAt: new Date(now.getTime() + days * 86_400_000).toISOString(),
    lastReviewedAt: nowIso,
  };
}

export function getDueReviewCards(reviewCards: Record<string, ReviewCard>, now: Date = new Date()): ReviewCard[] {
  const nowMs = now.getTime();
  return Object.values(reviewCards)
    .filter((card) => card.wrongCount > 0 && Date.parse(card.nextReviewAt) <= nowMs)
    .sort((a, b) => Date.parse(a.nextReviewAt) - Date.parse(b.nextReviewAt));
}

export function evaluateUnlockedBadges(
  profile: UserProfile,
  chapterProgress: Record<string, ChapterProgress>
): string[] {
  const next = new Set(profile.badges);
  const progressList = Object.values(chapterProgress);

  if (progressList.some((p) => p.ficheRead)) next.add('first-fiche');
  if (profile.locate3dCorrect >= 3) next.add('explorer-3d');
  if (profile.streakDays >= 3) next.add('streak-3');
  if (profile.streakDays >= 7) next.add('streak-7');
  if (profile.carSessionsCompleted >= 1) next.add('car-rider');
  if (profile.pathwaysBuilt >= 1) next.add('pathway-master');
  if (progressList.some((p) => p.bossCleared)) next.add('boss-first');

  const anatMastered = progressList.filter((p) => p.subject === 'anatomy' && p.masteryPct >= 70).length;
  const bioMastered = progressList.filter((p) => p.subject === 'biochemistry' && p.masteryPct >= 70).length;
  if (anatMastered >= 3) next.add('anat-half');
  if (bioMastered >= 3) next.add('bio-half');
  if (profile.xp >= 1000) next.add('xp-1000');

  const discoveredCount = (profile.discoveredStructures ?? []).length;
  if (discoveredCount >= 20) next.add('body-explorer-20');

  const masteredMap = profile.masteredStructures ?? {};
  const masteredBones = ANATOMY_STRUCTURES.filter(
    (s) => s.category === 'os' && (masteredMap[s.id] ?? 0) >= 1
  ).length;
  if (masteredBones >= 12) next.add('bones-collector');

  const anyRegionComplete = BODY_REGIONS.some(
    (r) => r.structureIds.length > 0 && r.structureIds.every((id) => (masteredMap[id] ?? 0) >= 1)
  );
  if (anyRegionComplete) next.add('first-region');

  return Array.from(next);
}

export function computeRegionMastery(
  region: BodyRegionDef,
  masteredStructures: Record<string, DifficultyLevel> | undefined,
  difficulty: DifficultyLevel = 1
): { masteredCount: number; totalCount: number; pct: number } {
  const map = masteredStructures ?? {};
  const eligible = region.structureIds.filter((id) => {
    const s = ANATOMY_STRUCTURES.find((st) => st.id === id);
    return s && s.minDifficulty <= difficulty;
  });
  const totalCount = eligible.length || region.structureIds.length;
  const targetIds = eligible.length > 0 ? eligible : region.structureIds;
  const masteredCount = targetIds.filter((id) => (map[id] ?? 0) >= difficulty).length;
  const pct = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;
  return { masteredCount, totalCount, pct };
}

export function filterQuestionsByDifficulty(
  questions: QuizQuestion[],
  difficulty: DifficultyLevel
): QuizQuestion[] {
  if (difficulty === 3) return questions;
  const filtered = questions.filter((q) => q.difficulty <= difficulty);
  return filtered.length >= 4 ? filtered : questions;
}

export interface RegionQuizItem {
  target: AnatomyStructure3D;
  prompt: string;
  hint: string;
  choices: AnatomyStructure3D[];
}

export interface RegionQuizOptions {
  categoryFilter?: 'all' | 'os' | 'organes';
  masteredStructures?: Record<string, DifficultyLevel>;
}

export function buildRegionQuizItems(
  regionId: BodyRegionId,
  difficulty: DifficultyLevel,
  maxItems = 0,
  seed = 1,
  options: RegionQuizOptions = {}
): RegionQuizItem[] {
  const { categoryFilter = 'all', masteredStructures } = options;

  let regionStructures = ANATOMY_STRUCTURES.filter(
    (s) => s.regionId === regionId && s.minDifficulty <= difficulty
  );
  if (regionStructures.length < 1) {
    regionStructures = ANATOMY_STRUCTURES.filter((s) => s.regionId === regionId);
  }
  if (categoryFilter === 'os') {
    const bones = regionStructures.filter((s) => s.category === 'os');
    if (bones.length > 0) regionStructures = bones;
  } else if (categoryFilter === 'organes') {
    const organs = regionStructures.filter((s) => s.category !== 'os');
    if (organs.length > 0) regionStructures = organs;
  }

  const allRegion = ANATOMY_STRUCTURES.filter((s) => s.regionId === regionId);
  const distractorPoolBase = allRegion.length >= 4 ? allRegion : ANATOMY_STRUCTURES;

  const deterministicShuffle = <T,>(arr: T[], s: number): T[] => {
    const copy = [...arr];
    let state = s >>> 0;
    for (let i = copy.length - 1; i > 0; i--) {
      state = (state * 1664525 + 1013904223) >>> 0;
      const j = state % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  let orderedPool: AnatomyStructure3D[];
  if (masteredStructures) {
    const unmastered = regionStructures.filter((s) => (masteredStructures[s.id] ?? 0) < difficulty);
    const mastered = regionStructures.filter((s) => (masteredStructures[s.id] ?? 0) >= difficulty);
    orderedPool = [
      ...deterministicShuffle(unmastered, seed + difficulty * 97),
      ...deterministicShuffle(mastered, seed + difficulty * 193 + 11),
    ];
  } else {
    orderedPool = deterministicShuffle(regionStructures, seed + difficulty * 97);
  }

  const limit = maxItems > 0 ? maxItems : orderedPool.length;
  const ordered = orderedPool.slice(0, limit);

  return ordered.map((target, idx) => {
    const distractorsSameRegion = distractorPoolBase.filter((s) => s.id !== target.id);
    const extraDistractors = ANATOMY_STRUCTURES.filter(
      (s) => s.id !== target.id && s.category === target.category && s.regionId !== regionId
    );
    const distractorCandidates = deterministicShuffle(
      distractorsSameRegion.length >= 3 ? distractorsSameRegion : [...distractorsSameRegion, ...extraDistractors],
      seed + idx * 31
    ).slice(0, 3);

    const choices = deterministicShuffle([target, ...distractorCandidates], seed + idx * 53);

    const prompt =
      difficulty === 1
        ? target.name
        : difficulty === 2
          ? target.role
          : `${target.passTip}`;
    const hint =
      difficulty === 1
        ? target.simpleHint
        : difficulty === 2
          ? `Indice : ${target.simpleHint}`
          : `Nom latin : ${target.latinName} · ${target.category === 'os' ? 'Os' : target.category === 'muscle' ? 'Muscle' : target.category === 'vaisseau' ? 'Vaisseau' : 'Organe'}`;

    return { target, prompt, hint, choices };
  });
}

export function buildCarModeQuestions(
  chapters: Chapter[],
  reviewCards: Record<string, ReviewCard>,
  count = 8,
  now: Date = new Date()
): QuizQuestion[] {
  const allQuestions = chapters.flatMap((c) => c.questions);
  const byId = new Map(allQuestions.map((q) => [q.id, q]));

  const selected: QuizQuestion[] = [];
  const used = new Set<string>();

  for (const card of getDueReviewCards(reviewCards, now)) {
    if (selected.length >= Math.min(4, count)) break;
    const q = byId.get(card.questionId);
    if (q && !used.has(q.id)) {
      selected.push(q);
      used.add(q.id);
    }
  }

  const anatPool = chapters.filter((c) => c.subject === 'anatomy').flatMap((c) => c.questions);
  const bioPool = chapters.filter((c) => c.subject === 'biochemistry').flatMap((c) => c.questions);

  const pickAlternating = (pool: QuizQuestion[], offset: number) => {
    for (let i = 0; i < pool.length; i++) {
      const q = pool[(i + offset) % pool.length];
      if (!used.has(q.id)) {
        selected.push(q);
        used.add(q.id);
        return;
      }
    }
  };

  let step = 0;
  const seed = Math.floor(now.getTime() / 60_000) % 13;
  while (selected.length < count && step < allQuestions.length * 2) {
    if (step % 2 === 0) pickAlternating(anatPool, step * 3 + seed);
    else pickAlternating(bioPool, step * 5 + seed);
    step++;
  }

  return selected.slice(0, count);
}

export function createInitialState(): AppState {
  const nowIso = new Date().toISOString();
  return {
    version: 1,
    profile: {
      displayName: 'Future Médecin',
      xp: 0,
      level: 1,
      streakDays: 0,
      lastStudyDate: '',
      badges: [],
      reducedMotion: false,
      theme: 'light',
      difficultyLevel: 1,
      discoveredStructures: [],
      masteredStructures: {},
      totalQuestionsAnswered: 0,
      totalCorrectAnswers: 0,
      carSessionsCompleted: 0,
      locate3dCorrect: 0,
      pathwaysBuilt: 0,
      updatedAt: nowIso,
    },
    chapterProgress: {},
    reviewCards: {},
    studySessions: [],
  };
}

export function createBackupPayload(state: AppState): LocalBackupPayload {
  return {
    app: 'MedQuest',
    version: 1,
    exportedAt: new Date().toISOString(),
    state,
  };
}

export function parseAndMergeBackup(current: AppState, rawJson: string): AppState {
  const parsed: unknown = JSON.parse(rawJson);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    (parsed as LocalBackupPayload).app !== 'MedQuest' ||
    !(parsed as LocalBackupPayload).state
  ) {
    throw new Error('Fichier de sauvegarde MedQuest invalide.');
  }

  const incoming = (parsed as LocalBackupPayload).state;
  const mergedProgress: Record<string, ChapterProgress> = { ...current.chapterProgress };
  for (const [id, inc] of Object.entries(incoming.chapterProgress ?? {})) {
    const cur = mergedProgress[id];
    if (!cur) {
      mergedProgress[id] = inc;
    } else {
      const next: ChapterProgress = {
        ...cur,
        ficheRead: cur.ficheRead || inc.ficheRead,
        explorerDone: cur.explorerDone || inc.explorerDone,
        bossCleared: cur.bossCleared || inc.bossCleared,
        quizBestScore: Math.max(cur.quizBestScore, inc.quizBestScore),
        xpEarned: Math.max(cur.xpEarned, inc.xpEarned),
        updatedAt: cur.updatedAt >= inc.updatedAt ? cur.updatedAt : inc.updatedAt,
      };
      next.masteryPct = computeMasteryPct(next);
      mergedProgress[id] = next;
    }
  }

  const mergedCards: Record<string, ReviewCard> = { ...current.reviewCards };
  for (const [id, inc] of Object.entries(incoming.reviewCards ?? {})) {
    const cur = mergedCards[id];
    if (!cur || inc.lastReviewedAt > cur.lastReviewedAt) {
      mergedCards[id] = inc;
    }
  }

  const sessionsById = new Map<string, AppState['studySessions'][number]>();
  for (const s of [...current.studySessions, ...(incoming.studySessions ?? [])]) {
    sessionsById.set(s.id, s);
  }
  const mergedSessions = Array.from(sessionsById.values())
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 120);

  const mergedXp = Math.max(current.profile.xp, incoming.profile?.xp ?? 0);
  const mergedMastered: Record<string, DifficultyLevel> = { ...(current.profile.masteredStructures ?? {}) };
  for (const [sid, lvl] of Object.entries(incoming.profile?.masteredStructures ?? {})) {
    const safeLvl = (lvl === 3 ? 3 : lvl === 2 ? 2 : 1) as DifficultyLevel;
    mergedMastered[sid] = Math.max(mergedMastered[sid] ?? 0, safeLvl) as DifficultyLevel;
  }

  const mergedProfile: UserProfile = {
    ...current.profile,
    displayName: incoming.profile?.displayName || current.profile.displayName,
    xp: mergedXp,
    level: computeLevelInfo(mergedXp).level,
    streakDays: Math.max(current.profile.streakDays, incoming.profile?.streakDays ?? 0),
    lastStudyDate:
      (incoming.profile?.lastStudyDate ?? '') > current.profile.lastStudyDate
        ? incoming.profile.lastStudyDate
        : current.profile.lastStudyDate,
    badges: Array.from(new Set([...current.profile.badges, ...(incoming.profile?.badges ?? [])])),
    difficultyLevel: current.profile.difficultyLevel ?? 1,
    discoveredStructures: Array.from(
      new Set([...(current.profile.discoveredStructures ?? []), ...(incoming.profile?.discoveredStructures ?? [])])
    ),
    masteredStructures: mergedMastered,
    totalQuestionsAnswered: Math.max(
      current.profile.totalQuestionsAnswered,
      incoming.profile?.totalQuestionsAnswered ?? 0
    ),
    totalCorrectAnswers: Math.max(
      current.profile.totalCorrectAnswers,
      incoming.profile?.totalCorrectAnswers ?? 0
    ),
    carSessionsCompleted: Math.max(
      current.profile.carSessionsCompleted,
      incoming.profile?.carSessionsCompleted ?? 0
    ),
    locate3dCorrect: Math.max(current.profile.locate3dCorrect, incoming.profile?.locate3dCorrect ?? 0),
    pathwaysBuilt: Math.max(current.profile.pathwaysBuilt, incoming.profile?.pathwaysBuilt ?? 0),
    updatedAt: new Date().toISOString(),
  };

  mergedProfile.badges = evaluateUnlockedBadges(mergedProfile, mergedProgress);

  return {
    version: 1,
    profile: mergedProfile,
    chapterProgress: mergedProgress,
    reviewCards: mergedCards,
    studySessions: mergedSessions,
  };
}
