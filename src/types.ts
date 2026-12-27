export type Subject = 'anatomy' | 'biochemistry';

export type DifficultyLevel = 1 | 2 | 3;

export type AnatomySystem =
  | 'squelette'
  | 'cardio'
  | 'nerveux'
  | 'respiratoire'
  | 'digestif'
  | 'musculaire';

export type BodyRegionId =
  | 'tete'
  | 'membre-sup'
  | 'thorax'
  | 'coeur'
  | 'abdomen'
  | 'dos'
  | 'membre-inf';

export type StructureCategory = 'os' | 'organe' | 'vaisseau' | 'muscle';

export type QuestionKind = 'qcm' | 'vf';

export interface KeyTerm {
  term: string;
  latinOrFormula?: string;
  definition: string;
}

export interface StudySheet {
  summary: string;
  essentielTerminale: string[];
  capPass: string[];
  reperesVisuels: string[];
  mnemotechnique: {
    phrase: string;
    detail: string;
  };
  piegesConcours: string[];
  keyTerms: KeyTerm[];
}

export interface QuizQuestion {
  id: string;
  chapterId: string;
  subject: Subject;
  kind: QuestionKind;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: DifficultyLevel;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  hint?: string;
}

export interface Chapter {
  id: string;
  order: number;
  subject: Subject;
  title: string;
  shortTitle: string;
  subtitle: string;
  durationMin: number;
  accentColor: string;
  iconName: string;
  sheet: StudySheet;
  anatomyFocusPreset?: AnatomyPresetId;
  linkedStructureIds?: string[];
  linkedMoleculeIds?: string[];
  linkedPathwayId?: PathwayId;
  questions: QuizQuestion[];
  flashcards: Flashcard[];
}

export type AnatomyPresetId =
  | 'corps'
  | 'coeur'
  | 'cerveau'
  | 'thorax'
  | 'abdomen'
  | 'dos'
  | 'membre-sup'
  | 'membre-inf';

export interface AnatomyStructure3D {
  id: string;
  name: string;
  latinName: string;
  system: AnatomySystem;
  regionId: BodyRegionId;
  category: StructureCategory;
  chapterId: string;
  preset: AnatomyPresetId;
  /** Niveau 1 : description simple et visuelle pour apprendre le nom et la place */
  simpleHint: string;
  /** Niveau 2 : rôle physiologique essentiel */
  role: string;
  /** Niveau 3 : détail précis de préparation concours PASS/LAS */
  passTip: string;
  minDifficulty: DifficultyLevel;
  focusTarget: [number, number, number];
  cameraOffset: [number, number, number];
}

export interface BodyRegionDef {
  id: BodyRegionId;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  preset: AnatomyPresetId;
  accentColor: string;
  systems: AnatomySystem[];
  structureIds: string[];
  boneIds: string[];
  organIds: string[];
}

export type ElementSymbol = 'C' | 'H' | 'O' | 'N' | 'P' | 'S';

export interface Atom3D {
  id: string;
  element: ElementSymbol;
  label: string;
  position: [number, number, number];
  group: string;
  groupInfo: string;
}

export interface Bond3D {
  from: string;
  to: string;
  order: 1 | 2;
}

export interface Molecule3D {
  id: string;
  name: string;
  formula: string;
  family: string;
  chapterId: string;
  description: string;
  passTip: string;
  atoms: Atom3D[];
  bonds: Bond3D[];
  groups: { name: string; color: string; description: string }[];
}

export type PathwayId = 'glycolyse' | 'krebs' | 'chaine-respiratoire';

export interface PathwayStep {
  id: string;
  order: number;
  substrate: string;
  product: string;
  enzyme: string;
  irreversible?: boolean;
  regulation?: string;
  atpDelta: number;
  nadhDelta: number;
  fadh2Delta: number;
  co2Delta: number;
  gtpDelta?: number;
  compartment: string;
  note: string;
}

export interface MetabolicPathway {
  id: PathwayId;
  title: string;
  subtitle: string;
  compartment: string;
  netEquation: string;
  passTip: string;
  steps: PathwayStep[];
}

export interface UserProfile {
  displayName: string;
  xp: number;
  level: number;
  streakDays: number;
  lastStudyDate: string;
  badges: string[];
  reducedMotion: boolean;
  theme: 'light' | 'dark';
  difficultyLevel: DifficultyLevel;
  discoveredStructures: string[];
  masteredStructures: Record<string, DifficultyLevel>;
  totalQuestionsAnswered: number;
  totalCorrectAnswers: number;
  carSessionsCompleted: number;
  locate3dCorrect: number;
  pathwaysBuilt: number;
  updatedAt: string;
}

export interface ChapterProgress {
  chapterId: string;
  subject: Subject;
  ficheRead: boolean;
  explorerDone: boolean;
  quizBestScore: number;
  bossCleared: boolean;
  masteryPct: number;
  xpEarned: number;
  updatedAt: string;
}

export interface ReviewCard {
  questionId: string;
  chapterId: string;
  subject: Subject;
  wrongCount: number;
  correctStreak: number;
  nextReviewAt: string;
  lastReviewedAt: string;
}

export type StudyMode =
  | 'quiz'
  | '3d-locate'
  | 'pathway'
  | 'flashcards'
  | 'car-mode'
  | 'boss'
  | 'review'
  | 'region-tactile'
  | 'region-visual';

export interface StudySession {
  id: string;
  chapterId: string;
  mode: StudyMode;
  score: number;
  total: number;
  xpGained: number;
  durationSec: number;
  completedAt: string;
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  color: string;
  icon: string;
}

export interface RankDef {
  level: number;
  title: string;
  minXp: number;
}

export interface AppState {
  version: number;
  profile: UserProfile;
  chapterProgress: Record<string, ChapterProgress>;
  reviewCards: Record<string, ReviewCard>;
  studySessions: StudySession[];
}

export interface LocalBackupPayload {
  app: 'MedQuest';
  version: number;
  exportedAt: string;
  state: AppState;
}
