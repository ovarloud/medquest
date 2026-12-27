import type { BodyRegionDef, BodyRegionId, DifficultyLevel } from '../types';
import { ANATOMY_STRUCTURES } from './anatomyStructures3D';

export const DIFFICULTY_META: Record<
  DifficultyLevel,
  {
    level: DifficultyLevel;
    label: string;
    shortLabel: string;
    description: string;
    badgeColor: string;
    xpMultiplier: number;
    example: string;
  }
> = {
  1: {
    level: 1,
    label: 'Niveau 1 · Découverte',
    shortLabel: 'Découverte',
    description: 'Nom simple, repère visuel visible et cibles d’aide sur l’illustration — idéal pour tout apprendre étape par étape.',
    badgeColor: '#059669',
    xpMultiplier: 1.0,
    example: 'Ex. : « Touche le fémur » (repère affiché)',
  },
  2: {
    level: 2,
    label: 'Niveau 2 · Passerelle',
    shortLabel: 'Passerelle',
    description: 'Relie chaque os et organe à son rôle et à ses voisins immédiats.',
    badgeColor: '#0284C7',
    xpMultiplier: 1.4,
    example: 'Ex. : « Quel organe stocke la bile ? »',
  },
  3: {
    level: 3,
    label: 'Niveau 3 · Prépa Concours',
    shortLabel: 'Concours PASS',
    description: 'Détails précis PASS/LAS, noms latins officiels et pièges d’examen.',
    badgeColor: '#7C3AED',
    xpMultiplier: 1.8,
    example: 'Ex. : « Valve atrio-ventriculaire à 2 cuspides »',
  },
};

function makeRegion(
  cfg: Omit<BodyRegionDef, 'structureIds' | 'boneIds' | 'organIds'>
): BodyRegionDef {
  const members = ANATOMY_STRUCTURES.filter((s) => s.regionId === cfg.id);
  return {
    ...cfg,
    structureIds: members.map((s) => s.id),
    boneIds: members.filter((s) => s.category === 'os').map((s) => s.id),
    organIds: members.filter((s) => s.category !== 'os').map((s) => s.id),
  };
}

export const BODY_REGIONS: BodyRegionDef[] = [
  makeRegion({
    id: 'tete',
    order: 1,
    title: 'Tête & Encéphale',
    shortTitle: 'Tête',
    subtitle: 'Crâne, mâchoire, lobes du cerveau, cervelet et tronc cérébral',
    preset: 'cerveau',
    accentColor: '#D97706',
    systems: ['squelette', 'nerveux'],
  }),
  makeRegion({
    id: 'membre-sup',
    order: 2,
    title: 'Épaule, Bras & Main',
    shortTitle: 'Bras & Main',
    subtitle: 'Clavicule, omoplate, humérus, radius, ulna, main, deltoïde et biceps',
    preset: 'membre-sup',
    accentColor: '#0284C7',
    systems: ['squelette', 'musculaire'],
  }),
  makeRegion({
    id: 'thorax',
    order: 3,
    title: 'Thorax & Poumons',
    shortTitle: 'Thorax',
    subtitle: 'Sternum, 12 paires de côtes, larynx, trachée, bronches, poumons et diaphragme',
    preset: 'thorax',
    accentColor: '#0EA5E9',
    systems: ['squelette', 'respiratoire', 'musculaire'],
  }),
  makeRegion({
    id: 'coeur',
    order: 4,
    title: 'Cœur & Gros Vaisseaux',
    shortTitle: 'Cœur',
    subtitle: '4 cavités séparées, 3 valves, coronaires, aorte, tronc pulmonaire et veines caves',
    preset: 'coeur',
    accentColor: '#DC2626',
    systems: ['cardio'],
  }),
  makeRegion({
    id: 'abdomen',
    order: 5,
    title: 'Abdomen & Reins',
    shortTitle: 'Abdomen',
    subtitle: 'Foie, vésicule, estomac, pancréas, rate, grêle, côlon, reins, uretères et vessie',
    preset: 'abdomen',
    accentColor: '#0D9488',
    systems: ['digestif', 'musculaire'],
  }),
  makeRegion({
    id: 'dos',
    order: 6,
    title: 'Dos & Colonne vertébrale',
    shortTitle: 'Dos',
    subtitle: 'Vertèbres cervicales, thoraciques, lombales, sacrum et moelle épinière',
    preset: 'dos',
    accentColor: '#7C3AED',
    systems: ['squelette', 'nerveux'],
  }),
  makeRegion({
    id: 'membre-inf',
    order: 7,
    title: 'Bassin, Jambe & Pied',
    shortTitle: 'Jambe & Pied',
    subtitle: 'Bassin, fémur, patella, tibia, fibula, pied, quadriceps et mollets',
    preset: 'membre-inf',
    accentColor: '#059669',
    systems: ['squelette', 'musculaire'],
  }),
];

export function getRegionById(id: BodyRegionId): BodyRegionDef {
  return BODY_REGIONS.find((r) => r.id === id) ?? BODY_REGIONS[0];
}
