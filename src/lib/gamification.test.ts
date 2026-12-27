import { describe, expect, it } from 'bun:test';
import {
  buildCarModeQuestions,
  buildRegionQuizItems,
  computeLevelInfo,
  computeMasteryPct,
  computeNextReview,
  computeNextStreak,
  computeRegionMastery,
  createBackupPayload,
  createInitialState,
  evaluateUnlockedBadges,
  filterQuestionsByDifficulty,
  getDueReviewCards,
  parseAndMergeBackup,
} from './gamification';
import { BODY_REGIONS } from '../data/bodyRegions';
import { ANATOMY_STRUCTURES } from '../data/anatomyStructures3D';
import { PLATE_HOTSPOTS } from '../data/plateHotspots';
import type { Chapter, QuizQuestion } from '../types';

const sampleQuestion: QuizQuestion = {
  id: 'q1',
  chapterId: 'anat-cardio',
  subject: 'anatomy',
  kind: 'qcm',
  prompt: 'Combien de cuspides possède la valve mitrale ?',
  options: ['2', '3', '4', '1'],
  correctIndex: 0,
  explanation: 'La valve mitrale est bicuspide.',
  difficulty: 1,
};

describe('gamification', () => {
  it('computes levels and ranks properly', () => {
    expect(computeLevelInfo(0).level).toBe(1);
    expect(computeLevelInfo(200).level).toBe(2);
    expect(computeLevelInfo(1000).level).toBe(4);
    expect(computeLevelInfo(5000).level).toBe(8);
    expect(computeLevelInfo(5000).nextLevelXp).toBeNull();
  });

  it('computes chapter mastery percentage with weighted steps', () => {
    expect(computeMasteryPct({})).toBe(0);
    expect(computeMasteryPct({ ficheRead: true, explorerDone: true })).toBe(40);
    expect(computeMasteryPct({ ficheRead: true, explorerDone: true, quizBestScore: 100, bossCleared: true })).toBe(100);
    expect(computeMasteryPct({ ficheRead: true, quizBestScore: 80 })).toBe(48);
  });

  it('updates daily streak correctly', () => {
    const today = new Date('2026-12-21T10:00:00Z');
    expect(computeNextStreak('', 0, today)).toBe(1);
    expect(computeNextStreak('2026-12-21', 4, today)).toBe(4);
    expect(computeNextStreak('2026-12-20', 4, today)).toBe(5);
    expect(computeNextStreak('2026-12-18', 4, today)).toBe(1);
  });

  it('schedules spaced repetition reviews accurately', () => {
    const now = new Date('2026-12-21T10:00:00Z');
    const wrong = computeNextReview(undefined, sampleQuestion, false, now);
    expect(wrong.wrongCount).toBe(1);
    expect(wrong.correctStreak).toBe(0);

    const later = new Date('2026-12-21T10:15:00Z');
    expect(getDueReviewCards({ q1: wrong }, later)).toHaveLength(1);

    const right = computeNextReview(wrong, sampleQuestion, true, later);
    expect(right.correctStreak).toBe(1);
    expect(getDueReviewCards({ q1: right }, later)).toHaveLength(0);
  });

  it('unlocks badges based on progress thresholds including regional anatomy', () => {
    const state = createInitialState();
    state.profile.xp = 1200;
    state.profile.streakDays = 7;
    state.profile.carSessionsCompleted = 1;
    state.profile.discoveredStructures = ANATOMY_STRUCTURES.slice(0, 22).map((s) => s.id);
    const armBones = ['clavicule', 'scapula', 'humerus', 'radius', 'ulna', 'os-main', 'bassin', 'femur', 'patella', 'tibia', 'fibula', 'os-pied'];
    for (const b of armBones) state.profile.masteredStructures[b] = 1;
    // Complete entire tete region
    const tete = BODY_REGIONS.find((r) => r.id === 'tete')!;
    for (const s of tete.structureIds) state.profile.masteredStructures[s] = 1;

    state.chapterProgress['anat-cardio'] = {
      chapterId: 'anat-cardio',
      subject: 'anatomy',
      ficheRead: true,
      explorerDone: true,
      quizBestScore: 90,
      bossCleared: true,
      masteryPct: 97,
      xpEarned: 200,
      updatedAt: new Date().toISOString(),
    };
    const badges = evaluateUnlockedBadges(state.profile, state.chapterProgress);
    expect(badges).toContain('first-fiche');
    expect(badges).toContain('streak-3');
    expect(badges).toContain('streak-7');
    expect(badges).toContain('car-rider');
    expect(badges).toContain('boss-first');
    expect(badges).toContain('xp-1000');
    expect(badges).toContain('body-explorer-20');
    expect(badges).toContain('bones-collector');
    expect(badges).toContain('first-region');
  });

  it('computes region mastery and builds difficulty-adapted quiz items', () => {
    const arm = BODY_REGIONS.find((r) => r.id === 'membre-sup')!;
    const empty = computeRegionMastery(arm, {}, 1);
    expect(empty.pct).toBe(0);
    expect(empty.totalCount).toBeGreaterThanOrEqual(6);

    const partial = computeRegionMastery(arm, { humerus: 1, radius: 2, ulna: 1 }, 1);
    expect(partial.masteredCount).toBe(3);

    const lvl2 = computeRegionMastery(arm, { humerus: 1, radius: 2, ulna: 1 }, 2);
    expect(lvl2.masteredCount).toBe(1);

    const q1 = buildRegionQuizItems('membre-sup', 1, 6, 42);
    expect(q1).toHaveLength(6);
    expect(q1[0].prompt.length).toBeGreaterThan(2);
    expect(q1[0].prompt).toBe(q1[0].target.name);
    expect(q1[0].choices).toHaveLength(4);
    expect(q1[0].choices.some((c) => c.id === q1[0].target.id)).toBe(true);
    // All target IDs within one quiz must be strictly distinct
    expect(new Set(q1.map((item) => item.target.id)).size).toBe(q1.length);

    // Every single structure across all 7 regions must be accessible at Level 1
    expect(ANATOMY_STRUCTURES.every((s) => s.minDifficulty === 1)).toBe(true);

    // Every single structure must have a calibrated unique hotspot in PLATE_HOTSPOTS
    const hotspotIds = new Set(PLATE_HOTSPOTS.map((h) => h.id));
    expect(PLATE_HOTSPOTS).toHaveLength(ANATOMY_STRUCTURES.length);
    expect(hotspotIds.size).toBe(ANATOMY_STRUCTURES.length);
    expect(ANATOMY_STRUCTURES.every((s) => hotspotIds.has(s.id))).toBe(true);

    // Full region quiz with categoryFilter: 'os' returns only bones
    const armBonesOnly = buildRegionQuizItems('membre-sup', 1, 0, 12, { categoryFilter: 'os' });
    expect(armBonesOnly).toHaveLength(6);
    expect(armBonesOnly.every((item) => item.target.category === 'os')).toBe(true);

    // Unmastered items must always come before already-mastered items
    const prioritized = buildRegionQuizItems('membre-sup', 1, 0, 99, {
      masteredStructures: {
        clavicule: 1,
        scapula: 1,
        humerus: 1,
        radius: 1,
        ulna: 1,
        deltoide: 1,
        biceps: 1,
      },
    });
    expect(prioritized[0].target.id).toBe('os-main');

    const q3 = buildRegionQuizItems('coeur', 3, 5, 7);
    expect(q3).toHaveLength(5);
    expect(q3[0].hint).toContain('Nom latin :');
  });

  it('filters chapter questions by difficulty level cleanly', () => {
    const qs: QuizQuestion[] = [
      { ...sampleQuestion, id: 'd1a', difficulty: 1 },
      { ...sampleQuestion, id: 'd1b', difficulty: 1 },
      { ...sampleQuestion, id: 'd1c', difficulty: 1 },
      { ...sampleQuestion, id: 'd1d', difficulty: 1 },
      { ...sampleQuestion, id: 'd2', difficulty: 2 },
      { ...sampleQuestion, id: 'd3', difficulty: 3 },
    ];
    expect(filterQuestionsByDifficulty(qs, 1)).toHaveLength(4);
    expect(filterQuestionsByDifficulty(qs, 2)).toHaveLength(5);
    expect(filterQuestionsByDifficulty(qs, 3)).toHaveLength(6);
  });

  it('generates balanced Car Mode session prioritizing due reviews', () => {
    const chapters: Chapter[] = [
      {
        id: 'anat-1',
        order: 1,
        subject: 'anatomy',
        title: 'Anat 1',
        shortTitle: 'Anat',
        subtitle: '',
        durationMin: 10,
        accentColor: '#0284C7',
        iconName: 'heart',
        sheet: {
          summary: '',
          essentielTerminale: [],
          capPass: [],
          reperesVisuels: [],
          mnemotechnique: { phrase: '', detail: '' },
          piegesConcours: [],
          keyTerms: [],
        },
        questions: Array.from({ length: 5 }, (_, i) => ({ ...sampleQuestion, id: `a${i}`, chapterId: 'anat-1' })),
        flashcards: [],
      },
      {
        id: 'bio-1',
        order: 2,
        subject: 'biochemistry',
        title: 'Bio 1',
        shortTitle: 'Bio',
        subtitle: '',
        durationMin: 10,
        accentColor: '#0F766E',
        iconName: 'flask',
        sheet: {
          summary: '',
          essentielTerminale: [],
          capPass: [],
          reperesVisuels: [],
          mnemotechnique: { phrase: '', detail: '' },
          piegesConcours: [],
          keyTerms: [],
        },
        questions: Array.from({ length: 5 }, (_, i) => ({
          ...sampleQuestion,
          id: `b${i}`,
          chapterId: 'bio-1',
          subject: 'biochemistry',
        })),
        flashcards: [],
      },
    ];
    const dueCard = {
      questionId: 'b3',
      chapterId: 'bio-1',
      subject: 'biochemistry' as const,
      wrongCount: 2,
      correctStreak: 0,
      nextReviewAt: '2026-12-20T10:00:00Z',
      lastReviewedAt: '2026-12-20T09:00:00Z',
    };
    const qs = buildCarModeQuestions(chapters, { b3: dueCard }, 8, new Date('2026-12-21T10:00:00Z'));
    expect(qs).toHaveLength(8);
    expect(qs[0].id).toBe('b3');
  });

  it('exports and merges local JSON backups cleanly including structure mastery', () => {
    const a = createInitialState();
    a.profile.xp = 300;
    a.profile.discoveredStructures = ['femur'];
    a.profile.masteredStructures = { femur: 1, humerus: 2 };
    a.chapterProgress['anat-cardio'] = {
      chapterId: 'anat-cardio',
      subject: 'anatomy',
      ficheRead: true,
      explorerDone: false,
      quizBestScore: 70,
      bossCleared: false,
      masteryPct: 45,
      xpEarned: 80,
      updatedAt: '2026-12-21T08:00:00Z',
    };

    const b = createInitialState();
    b.profile.xp = 500;
    b.profile.displayName = 'Camille';
    b.profile.discoveredStructures = ['radius', 'ulna'];
    b.profile.masteredStructures = { femur: 3, humerus: 1, radius: 1 };
    b.chapterProgress['anat-cardio'] = {
      chapterId: 'anat-cardio',
      subject: 'anatomy',
      ficheRead: false,
      explorerDone: true,
      quizBestScore: 90,
      bossCleared: true,
      masteryPct: 77,
      xpEarned: 150,
      updatedAt: '2026-12-21T09:00:00Z',
    };

    const merged = parseAndMergeBackup(a, JSON.stringify(createBackupPayload(b)));
    expect(merged.profile.xp).toBe(500);
    expect(merged.profile.displayName).toBe('Camille');
    expect(merged.profile.masteredStructures.femur).toBe(3);
    expect(merged.profile.masteredStructures.humerus).toBe(2);
    expect(merged.profile.masteredStructures.radius).toBe(1);
    expect(merged.profile.discoveredStructures).toContain('femur');
    expect(merged.profile.discoveredStructures).toContain('ulna');
    expect(merged.chapterProgress['anat-cardio'].ficheRead).toBe(true);
    expect(merged.chapterProgress['anat-cardio'].explorerDone).toBe(true);
    expect(merged.chapterProgress['anat-cardio'].bossCleared).toBe(true);
    expect(merged.chapterProgress['anat-cardio'].masteryPct).toBe(97);
  });
});
