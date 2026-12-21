import { ANATOMY_CHAPTERS } from './anatomyChapters';
import { BIOCHEMISTRY_CHAPTERS } from './biochemistryChapters';
import type { Chapter } from '../types';

export const ALL_CHAPTERS: Chapter[] = [...ANATOMY_CHAPTERS, ...BIOCHEMISTRY_CHAPTERS];

export function getChapterById(id: string): Chapter | undefined {
  return ALL_CHAPTERS.find((c) => c.id === id);
}
