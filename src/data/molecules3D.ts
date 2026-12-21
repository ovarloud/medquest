import type { ElementSymbol, Molecule3D } from '../types';

export const CPK_COLORS: Record<ElementSymbol, { hex: string; name: string; radius: number }> = {
  C: { hex: '#334155', name: 'Carbone (C)', radius: 0.28 },
  H: { hex: '#F1F5F9', name: 'Hydrogène (H)', radius: 0.16 },
  O: { hex: '#EF4444', name: 'Oxygène (O)', radius: 0.25 },
  N: { hex: '#2563EB', name: 'Azote (N)', radius: 0.26 },
  P: { hex: '#F97316', name: 'Phosphore (P)', radius: 0.34 },
  S: { hex: '#EAB308', name: 'Soufre (S)', radius: 0.32 },
};

function buildDnaHelix(): Pick<Molecule3D, 'atoms' | 'bonds'> {
  const atoms: Molecule3D['atoms'] = [];
  const bonds: Molecule3D['bonds'] = [];
  const pairs = 10;
  for (let i = 0; i < pairs; i++) {
    const angle = i * 0.62;
    const y = (i - (pairs - 1) / 2) * 0.42;
    const r = 1.35;
    const p1 = `p1_${i}`;
    const s1 = `s1_${i}`;
    const b1 = `b1_${i}`;
    const p2 = `p2_${i}`;
    const s2 = `s2_${i}`;
    const b2 = `b2_${i}`;

    atoms.push(
      {
        id: p1,
        element: 'P',
        label: `P${i + 1}`,
        position: [Math.cos(angle) * (r + 0.35), y, Math.sin(angle) * (r + 0.35)],
        group: 'Squelette phosphate',
        groupInfo: 'Groupement phosphate chargé négativement relié par liaisons phosphodiester 3’→5’.',
      },
      {
        id: s1,
        element: 'C',
        label: `D${i + 1}`,
        position: [Math.cos(angle + 0.22) * (r - 0.1), y + 0.08, Math.sin(angle + 0.22) * (r - 0.1)],
        group: 'Désoxyribose',
        groupInfo: 'Pentose dépourvu de OH en 2’, conférant sa stabilité chimique à l’ADN.',
      },
      {
        id: b1,
        element: i % 2 === 0 ? 'N' : 'O',
        label: i % 2 === 0 ? 'A/G' : 'C/T',
        position: [Math.cos(angle + 0.25) * 0.42, y, Math.sin(angle + 0.25) * 0.42],
        group: 'Base azotée',
        groupInfo: 'Purine (A, G) ou pyrimidine (C, T) formant des liaisons hydrogène complémentaires.',
      },
      {
        id: p2,
        element: 'P',
        label: `P'${i + 1}`,
        position: [Math.cos(angle + Math.PI) * (r + 0.35), y, Math.sin(angle + Math.PI) * (r + 0.35)],
        group: 'Squelette phosphate',
        groupInfo: 'Brin antiparallèle 5’←3’ portant également des charges négatives.',
      },
      {
        id: s2,
        element: 'C',
        label: `D'${i + 1}`,
        position: [Math.cos(angle + Math.PI + 0.22) * (r - 0.1), y - 0.08, Math.sin(angle + Math.PI + 0.22) * (r - 0.1)],
        group: 'Désoxyribose',
        groupInfo: 'Désoxyribose du brin complémentaire antiparallèle.',
      },
      {
        id: b2,
        element: i % 2 === 0 ? 'O' : 'N',
        label: i % 2 === 0 ? 'T/C' : 'G/A',
        position: [Math.cos(angle + Math.PI + 0.25) * 0.42, y, Math.sin(angle + Math.PI + 0.25) * 0.42],
        group: 'Base azotée',
        groupInfo: 'A=T (2 liaisons H) et G≡C (3 liaisons H, plus résistant à la dénaturation).',
      }
    );

    bonds.push(
      { from: p1, to: s1, order: 1 },
      { from: s1, to: b1, order: 1 },
      { from: p2, to: s2, order: 1 },
      { from: s2, to: b2, order: 1 },
      { from: b1, to: b2, order: i % 2 === 0 ? 1 : 2 }
    );

    if (i > 0) {
      bonds.push({ from: `s1_${i - 1}`, to: p1, order: 1 });
      bonds.push({ from: `s2_${i - 1}`, to: p2, order: 1 });
    }
  }
  return { atoms, bonds };
}

const dna = buildDnaHelix();

export const MOLECULES_3D: Molecule3D[] = [
  {
    id: 'glucose',
    name: 'α-D-Glucose (Cyclisation Haworth)',
    formula: 'C6H12O6',
    family: 'Glucides — Aldohekose',
    chapterId: 'bio-glucides',
    description:
      'Cycle pyrane à 6 sommets (5 C + 1 O). Carburant énergétique universel du cerveau et des hématies.',
    passTip: 'En forme α, le OH anomérique du C1 est en position trans (opposé au groupement -CH2OH du C6).',
    groups: [
      { name: 'Cycle pyrane', color: '#475569', description: '5 carbones + 1 oxygène intracyclique.' },
      { name: 'OH anomérique (C1)', color: '#EF4444', description: 'Formé par hémiacétalisation ; détermine α ou β.' },
      { name: 'Groupements hydroxyles', color: '#F97316', description: 'Rendent le glucose très soluble dans l’eau.' },
    ],
    atoms: [
      { id: 'c1', element: 'C', label: 'C1', position: [1.1, 0.0, 0.15], group: 'Carbone anomérique', groupInfo: 'Ancien carbone aldéhydique, porte le OH réducteur α/β.' },
      { id: 'c2', element: 'C', label: 'C2', position: [0.55, -0.88, -0.2], group: 'Cycle pyrane', groupInfo: 'OH orienté vers le bas (en configuration D-glucose).' },
      { id: 'c3', element: 'C', label: 'C3', position: [-0.65, -0.88, 0.18], group: 'Cycle pyrane', groupInfo: 'OH orienté vers le haut.' },
      { id: 'c4', element: 'C', label: 'C4', position: [-1.18, 0.05, -0.18], group: 'Cycle pyrane', groupInfo: 'Participe à la liaison α(1→4) dans le glycogène et l’amidon.' },
      { id: 'c5', element: 'C', label: 'C5', position: [-0.52, 0.96, 0.16], group: 'Cycle pyrane', groupInfo: 'Carbone portant le groupement -CH2OH (C6).' },
      { id: 'o5', element: 'O', label: 'O5', position: [0.64, 0.92, -0.18], group: 'Oxygène intracyclique', groupInfo: 'Ferme le cycle pyranose entre C1 et C5.' },
      { id: 'c6', element: 'C', label: 'C6', position: [-1.05, 2.02, 0.52], group: 'Alcool primaire', groupInfo: 'Phosphorylé en Glucose-6-P par l’hexokinase !' },
      { id: 'o1', element: 'O', label: 'OH(1)', position: [2.05, -0.35, 0.48], group: 'OH anomérique', groupInfo: 'En α-D-glucose, opposé au C6.' },
      { id: 'o2', element: 'O', label: 'OH(2)', position: [1.05, -1.85, -0.45], group: 'Hydroxyle', groupInfo: 'Hydroxyle polaire (liaisons hydrogène avec l’eau).' },
      { id: 'o3', element: 'O', label: 'OH(3)', position: [-1.15, -1.8, 0.55], group: 'Hydroxyle', groupInfo: 'Orienté vers le haut dans le plan de Haworth.' },
      { id: 'o4', element: 'O', label: 'OH(4)', position: [-2.18, 0.02, -0.5], group: 'Hydroxyle', groupInfo: 'Engagé dans les liaisons α(1→4) du glycogène.' },
      { id: 'o6', element: 'O', label: 'OH(6)', position: [-0.45, 2.85, 0.92], group: 'Hydroxyle C6', groupInfo: 'Site de phosphorylation de la glycolyse et ramification α(1→6).' },
    ],
    bonds: [
      { from: 'c1', to: 'c2', order: 1 },
      { from: 'c2', to: 'c3', order: 1 },
      { from: 'c3', to: 'c4', order: 1 },
      { from: 'c4', to: 'c5', order: 1 },
      { from: 'c5', to: 'o5', order: 1 },
      { from: 'o5', to: 'c1', order: 1 },
      { from: 'c5', to: 'c6', order: 1 },
      { from: 'c1', to: 'o1', order: 1 },
      { from: 'c2', to: 'o2', order: 1 },
      { from: 'c3', to: 'o3', order: 1 },
      { from: 'c4', to: 'o4', order: 1 },
      { from: 'c6', to: 'o6', order: 1 },
    ],
  },
  {
    id: 'alanine-peptide',
    name: 'Dipeptide & Liaison peptidique',
    formula: 'Ala — Ala (CO-NH)',
    family: 'Acides aminés & Protéines',
    chapterId: 'bio-acides-amines',
    description:
      'Illustration de la liaison amide (CO-NH) plane et rigide formée par condensation de deux acides aminés.',
    passTip: 'La liaison peptidique a un caractère partiel de double liaison (~40 %) : elle est plane, rigide et en configuration trans.',
    groups: [
      { name: 'Extrémité N-ter', color: '#2563EB', description: 'Groupement amine -NH3+ chargé + à pH 7,4.' },
      { name: 'Liaison peptidique', color: '#DC2626', description: 'Liaison amide C(=O)-NH plane et rigide.' },
      { name: 'Extrémité C-ter', color: '#EF4444', description: 'Groupement carboxyle -COO- chargé - à pH 7,4.' },
    ],
    atoms: [
      { id: 'n1', element: 'N', label: 'N-ter', position: [-2.6, 0.35, 0], group: 'Amine N-terminale', groupInfo: 'Chargée + (-NH3+) à pH physiologique (7,4).' },
      { id: 'ca1', element: 'C', label: 'Cα1', position: [-1.55, -0.35, 0.15], group: 'Carbone α', groupInfo: 'Carbone asymétrique (série L chez l’Homme, sauf Glycine).' },
      { id: 'cb1', element: 'C', label: 'CH3', position: [-1.65, -1.55, -0.45], group: 'Chaîne latérale R', groupInfo: 'Méthyle hydrophobe caractéristique de l’alanine (Ala).' },
      { id: 'c1', element: 'C', label: 'C=O', position: [-0.35, 0.32, 0], group: 'Liaison peptidique', groupInfo: 'Carbone carbonylé planaire (hybridation sp2).' },
      { id: 'o1', element: 'O', label: 'O', position: [-0.25, 1.38, -0.05], group: 'Carbonyle', groupInfo: 'Accepteur de liaison hydrogène (hélices α et feuillets β).' },
      { id: 'n2', element: 'N', label: 'NH', position: [0.68, -0.32, 0.05], group: 'Liaison peptidique', groupInfo: 'Donneur de liaison hydrogène ; rotation bloquée avec C=O.' },
      { id: 'h2', element: 'H', label: 'H', position: [0.58, -1.18, 0.08], group: 'Hydrogène amide', groupInfo: 'En trans par rapport à l’oxygène du carbonyle.' },
      { id: 'ca2', element: 'C', label: 'Cα2', position: [1.88, 0.32, 0], group: 'Carbone α', groupInfo: 'Deuxième résidu d’acide aminé.' },
      { id: 'cb2', element: 'C', label: 'CH3', position: [1.95, 1.5, 0.55], group: 'Chaîne latérale R', groupInfo: 'Chaîne latérale apolaire aliphatique.' },
      { id: 'c2', element: 'C', label: 'C-ter', position: [2.95, -0.45, -0.1], group: 'Carboxyle C-terminal', groupInfo: 'Chargé négativement (-COO-) à pH physiologique.' },
      { id: 'o2a', element: 'O', label: 'O-', position: [3.95, -0.05, -0.1], group: 'Carboxyle', groupInfo: 'Mésomérie stabilisant la charge négative.' },
      { id: 'o2b', element: 'O', label: '=O', position: [2.85, -1.55, -0.15], group: 'Carboxyle', groupInfo: 'Forme une paire d’oxygènes équivalents.' },
    ],
    bonds: [
      { from: 'n1', to: 'ca1', order: 1 },
      { from: 'ca1', to: 'cb1', order: 1 },
      { from: 'ca1', to: 'c1', order: 1 },
      { from: 'c1', to: 'o1', order: 2 },
      { from: 'c1', to: 'n2', order: 1 },
      { from: 'n2', to: 'h2', order: 1 },
      { from: 'n2', to: 'ca2', order: 1 },
      { from: 'ca2', to: 'cb2', order: 1 },
      { from: 'ca2', to: 'c2', order: 1 },
      { from: 'c2', to: 'o2a', order: 1 },
      { from: 'c2', to: 'o2b', order: 2 },
    ],
  },
  {
    id: 'atp',
    name: 'ATP (Adénosine Triphosphate)',
    formula: 'C10H16N5O13P3',
    family: 'Nucléotide énergétique',
    chapterId: 'bio-metabolisme',
    description:
      'Monnaie énergétique universelle de la cellule : 1 adénine + 1 ribose + 3 groupements phosphates.',
    passTip: 'L’hydrolyse ATP → ADP + Pi libère ΔG°’ ≈ −30,5 kJ/mol grâce aux répulsions électrostatiques et à la résonance.',
    groups: [
      { name: 'Triphosphate (α, β, γ)', color: '#F97316', description: 'Deux liaisons phosphoanhydrides riches en énergie.' },
      { name: 'Ribose', color: '#475569', description: 'Pentose à 5 carbones reliant base et phosphate α.' },
      { name: 'Adénine', color: '#2563EB', description: 'Base purique azotée.' },
    ],
    atoms: [
      { id: 'pg', element: 'P', label: 'Pγ', position: [-2.85, 0.35, 0.1], group: 'Phosphate γ', groupInfo: 'Phosphate terminal transféré lors des phosphorylations.' },
      { id: 'og1', element: 'O', label: 'O', position: [-3.55, 1.05, 0.35], group: 'Phosphate γ', groupInfo: 'Charge négative à pH cellulaire (chélate Mg²⁺).' },
      { id: 'obg', element: 'O', label: 'O', position: [-2.05, -0.1, 0], group: 'Liaison anhydride', groupInfo: 'Liaison phosphoanhydride β-γ rompue pour former ADP.' },
      { id: 'pb', element: 'P', label: 'Pβ', position: [-1.25, 0.52, -0.1], group: 'Phosphate β', groupInfo: 'Relié à Pα et Pγ par deux liaisons riches en énergie.' },
      { id: 'oab', element: 'O', label: 'O', position: [-0.4, -0.02, 0.1], group: 'Liaison anhydride', groupInfo: 'Rompue pour former AMP + PPi.' },
      { id: 'pa', element: 'P', label: 'Pα', position: [0.42, 0.52, -0.05], group: 'Phosphate α', groupInfo: 'Lié au ribose par une liaison phosphoester.' },
      { id: 'orib', element: 'O', label: 'O', position: [1.18, -0.02, 0.25], group: 'Ester phosphorique', groupInfo: 'Pont entre le phosphate α et le C5’ du ribose.' },
      { id: 'r1', element: 'C', label: 'C5’', position: [1.85, -0.55, 0.15], group: 'Ribose', groupInfo: 'Carbone 5’ du ribose.' },
      { id: 'r2', element: 'C', label: 'Rib', position: [2.58, -0.25, -0.2], group: 'Ribose', groupInfo: 'Cycle furanose à 2 groupements OH (2’ et 3’).' },
      { id: 'n9', element: 'N', label: 'N9', position: [3.2, 0.55, -0.1], group: 'Adénine', groupInfo: 'Liaison N-osidique entre adénine et ribose.' },
      { id: 'n1', element: 'N', label: 'Adé', position: [3.7, 1.4, 0.2], group: 'Adénine', groupInfo: 'Base purique double cycle.' },
      { id: 'n6', element: 'N', label: 'NH2', position: [2.85, 1.75, -0.35], group: 'Adénine', groupInfo: 'Amine caractéristique de l’adénine.' },
    ],
    bonds: [
      { from: 'pg', to: 'og1', order: 1 },
      { from: 'pg', to: 'obg', order: 1 },
      { from: 'obg', to: 'pb', order: 1 },
      { from: 'pb', to: 'oab', order: 1 },
      { from: 'oab', to: 'pa', order: 1 },
      { from: 'pa', to: 'orib', order: 1 },
      { from: 'orib', to: 'r1', order: 1 },
      { from: 'r1', to: 'r2', order: 1 },
      { from: 'r2', to: 'n9', order: 1 },
      { from: 'n9', to: 'n1', order: 1 },
      { from: 'n1', to: 'n6', order: 1 },
      { from: 'n6', to: 'n9', order: 1 },
    ],
  },
  {
    id: 'phospholipid',
    name: 'Phospholipide membranaire',
    formula: 'Tête polaire + 2 AG',
    family: 'Lipides amphiphiles',
    chapterId: 'bio-lipides',
    description:
      'Molécule amphiphile s’auto-assemblant en bicouche lipidique : tête hydrophile + deux queues hydrophobes.',
    passTip: 'La fluidité membranaire augmente avec les acides gras insaturés (coudes cis) et est tamponnée par le cholestérol.',
    groups: [
      { name: 'Tête polaire', color: '#F97316', description: 'Phosphate + choline/sérine hydrophiles (face eau).' },
      { name: 'Glycérol', color: '#EF4444', description: 'Squelette à 3 carbones portant les liaisons ester.' },
      { name: 'Queues hydrophobes', color: '#475569', description: '1 chaîne saturée droite + 1 chaîne insaturée coudée (cis).' },
    ],
    atoms: [
      { id: 'ch', element: 'N', label: 'Choline', position: [0, 2.75, 0], group: 'Tête polaire', groupInfo: 'Groupement chargé + hydrophile (ex. phosphatidylcholine).' },
      { id: 'p', element: 'P', label: 'PO4-', position: [0, 1.85, 0], group: 'Tête polaire', groupInfo: 'Phosphate chargé - orienté vers le milieu aqueux.' },
      { id: 'g1', element: 'C', label: 'Gly', position: [-0.45, 0.95, 0.1], group: 'Glycérol', groupInfo: 'Colonne vertébrale des glycérophospholipides.' },
      { id: 'e1', element: 'O', label: 'Ester', position: [-0.85, 0.3, 0.05], group: 'Liaison ester', groupInfo: 'Relie l’acide gras saturé au glycérol.' },
      { id: 'e2', element: 'O', label: 'Ester', position: [0.55, 0.3, -0.05], group: 'Liaison ester', groupInfo: 'Relie l’acide gras insaturé au glycérol.' },
      { id: 's1', element: 'C', label: 'C', position: [-0.95, -0.45, 0.1], group: 'Queue saturée', groupInfo: 'Pas de double liaison : chaîne droite rigide.' },
      { id: 's2', element: 'C', label: 'C', position: [-0.75, -1.15, -0.1], group: 'Queue saturée', groupInfo: 'Interactions de Van der Waals.' },
      { id: 's3', element: 'C', label: 'C', position: [-0.95, -1.85, 0.1], group: 'Queue saturée', groupInfo: 'Hydrophobe.' },
      { id: 's4', element: 'C', label: 'CH3', position: [-0.75, -2.55, -0.05], group: 'Queue saturée', groupInfo: 'Extrémité ω de la chaîne saturée.' },
      { id: 'u1', element: 'C', label: 'C', position: [0.7, -0.45, -0.05], group: 'Queue insaturée', groupInfo: 'Chaîne hydrocarbonée hydrophobe.' },
      { id: 'u2', element: 'C', label: 'C=', position: [0.95, -1.15, 0.1], group: 'Double liaison cis', groupInfo: 'Crée un coude empêchant l’empilement compact -> + de fluidité !' },
      { id: 'u3', element: 'C', label: '=C', position: [1.55, -1.65, 0.2], group: 'Double liaison cis', groupInfo: 'Coude caractéristique des AG cis naturels.' },
      { id: 'u4', element: 'C', label: 'CH3', position: [2.15, -2.15, 0.35], group: 'Queue insaturée', groupInfo: 'Extrémité ω de la chaîne insaturée.' },
    ],
    bonds: [
      { from: 'ch', to: 'p', order: 1 },
      { from: 'p', to: 'g1', order: 1 },
      { from: 'g1', to: 'e1', order: 1 },
      { from: 'g1', to: 'e2', order: 1 },
      { from: 'e1', to: 's1', order: 1 },
      { from: 's1', to: 's2', order: 1 },
      { from: 's2', to: 's3', order: 1 },
      { from: 's3', to: 's4', order: 1 },
      { from: 'e2', to: 'u1', order: 1 },
      { from: 'u1', to: 'u2', order: 1 },
      { from: 'u2', to: 'u3', order: 2 },
      { from: 'u3', to: 'u4', order: 1 },
    ],
  },
  {
    id: 'dna-helix',
    name: 'Double hélice d’ADN (Forme B)',
    formula: 'A=T · G≡C (antiparallèle)',
    family: 'Acides nucléiques',
    chapterId: 'bio-nucleiques',
    description:
      'Deux brins polynucléotidiques antiparallèles (5’→3’ et 3’→5’) unis par des liaisons hydrogène complémentaires.',
    passTip: 'Dans la forme B majoritaire : 10,5 paires de bases par tour, pas de 3,4 nm, diamètre de 2 nm.',
    groups: [
      { name: 'Squelette phosphate', color: '#F97316', description: 'Hydrophile à l’extérieur, chargé négativement.' },
      { name: 'Désoxyribose', color: '#475569', description: 'Pentose sans OH en 2’.' },
      { name: 'Bases azotées', color: '#2563EB', description: 'Appariement Watson-Crick : A=T (2 H) et G≡C (3 H).' },
    ],
    atoms: dna.atoms,
    bonds: dna.bonds,
  },
];
