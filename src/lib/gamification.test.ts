import { describe, expect, it } from 'bun:test';
import {
  buildCarModeQuestions,
  computeLevelInfo,
  computeMasteryPct,
  computeNextReview,
  computeNextStreak,
  createBackupPayload,
  createInitialState,
  evaluateUnlockedBadges,
  getDueReviewCards,
  parseAndMergeBackup,
} from './gamification';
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

  it('unlocks badges based on progress thresholds', () => {
    const state = createInitialState();
    state.profile.xp = 1200;
    state.profile.streakDays = 7;
    state.profile.carSessionsCompleted = 1;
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

  it('exports and merges local JSON backups cleanly', () => {
    const a = createInitialState();
    a.profile.xp = 300;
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
    expect(merged.chapterProgress['anat-cardio'].ficheRead).toBe(true);
    expect(merged.chapterProgress['anat-cardio'].explorerDone).toBe(true);
    expect(merged.chapterProgress['anat-cardio'].bossCleared).toBe(true);
    expect(merged.chapterProgress['anat-cardio'].masteryPct).toBe(97);
  });
});
