import type { BodyRegionId } from '../types';

export type PlateKey =
  | 'plate_tete'
  | 'plate_membre_sup'
  | 'plate_thorax'
  | 'plate_coeur'
  | 'plate_abdomen_digestif'
  | 'plate_abdomen_profond'
  | 'plate_dos'
  | 'plate_membre_inf';

export type HotspotShape =
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; rotation?: number }
  | { kind: 'polygon'; points: [number, number][] };

export interface PlateHotspot {
  id: string;
  plateKey: PlateKey;
  shapes: HotspotShape[];
  labelPos: [number, number];
  box: { x: number; y: number; w: number; h: number };
}

export interface PlateViewDef {
  key: PlateKey;
  label: string;
  src: string;
}

export const PLATE_VIEWS: Record<BodyRegionId, PlateViewDef[]> = {
  tete: [{ key: 'plate_tete', label: 'Tête & Encéphale', src: './plates/plate_tete.webp' }],
  'membre-sup': [{ key: 'plate_membre_sup', label: 'Épaule, Bras & Main', src: './plates/plate_membre_sup.webp' }],
  thorax: [{ key: 'plate_thorax', label: 'Thorax & Poumons', src: './plates/plate_thorax.webp' }],
  coeur: [{ key: 'plate_coeur', label: 'Cœur & Vaisseaux', src: './plates/plate_coeur.webp' }],
  abdomen: [
    { key: 'plate_abdomen_digestif', label: 'Digestif & Paroi (9)', src: './plates/plate_abdomen_digestif.webp' },
    { key: 'plate_abdomen_profond', label: 'Reins, Pancréas & Vessie (5)', src: './plates/plate_abdomen_profond.webp' },
  ],
  dos: [{ key: 'plate_dos', label: 'Colonne & Moelle', src: './plates/plate_dos.webp' }],
  'membre-inf': [{ key: 'plate_membre_inf', label: 'Bassin, Jambe & Pied', src: './plates/plate_membre_inf.webp' }],
};

export const PLATE_HOTSPOTS: PlateHotspot[] = [
  // ============ TÊTE & ENCÉPHALE (8) ============
  {
    id: 'crane',
    plateKey: 'plate_tete',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [190, 480], [218, 375], [320, 295], [485, 258], [645, 268],
          [780, 330], [872, 435], [906, 565], [892, 680], [835, 775],
          [700, 868], [665, 845], [565, 868], [465, 818], [345, 835],
          [245, 895], [150, 888], [135, 785], [125, 705], [160, 615],
        ],
      },
    ],
    labelPos: [560, 276],
    box: { x: 120, y: 245, w: 795, h: 635 },
  },
  {
    id: 'mandibule',
    plateKey: 'plate_tete',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [148, 892], [238, 892], [340, 862], [392, 822], [460, 775],
          [505, 775], [492, 858], [460, 965], [420, 1015], [320, 1052],
          [210, 1082], [160, 1068], [148, 1015],
        ],
      },
    ],
    labelPos: [315, 965],
    box: { x: 138, y: 765, w: 380, h: 325 },
  },
  {
    id: 'lobe-frontal',
    plateKey: 'plate_tete',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [222, 565], [220, 465], [255, 390], [330, 325], [440, 300],
          [535, 305], [505, 400], [465, 505], [395, 588], [312, 618],
          [248, 600],
        ],
      },
    ],
    labelPos: [360, 445],
    box: { x: 210, y: 290, w: 335, h: 338 },
  },
  {
    id: 'lobe-parietal',
    plateKey: 'plate_tete',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [535, 305], [655, 315], [750, 368], [785, 445], [715, 535],
          [595, 568], [490, 565], [465, 505], [505, 400],
        ],
      },
    ],
    labelPos: [620, 420],
    box: { x: 455, y: 295, w: 340, h: 285 },
  },
  {
    id: 'lobe-temporal',
    plateKey: 'plate_tete',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [372, 650], [408, 592], [510, 558], [635, 540], [715, 578],
          [715, 662], [635, 695], [510, 732], [412, 725], [372, 688],
        ],
      },
    ],
    labelPos: [545, 635],
    box: { x: 362, y: 530, w: 365, h: 215 },
  },
  {
    id: 'lobe-occipital',
    plateKey: 'plate_tete',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [715, 535], [785, 445], [842, 515], [866, 610], [846, 692],
          [795, 706], [715, 675], [710, 590],
        ],
      },
    ],
    labelPos: [792, 592],
    box: { x: 700, y: 438, w: 178, h: 280 },
  },
  {
    id: 'cervelet',
    plateKey: 'plate_tete',
    shapes: [{ kind: 'ellipse', cx: 690, cy: 760, rx: 112, ry: 72 }],
    labelPos: [695, 760],
    box: { x: 568, y: 678, w: 245, h: 165 },
  },
  {
    id: 'tronc-cerebral',
    plateKey: 'plate_tete',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [515, 742], [595, 712], [635, 775], [632, 845], [668, 982],
          [612, 990], [575, 848], [520, 788],
        ],
      },
    ],
    labelPos: [608, 862],
    box: { x: 505, y: 702, w: 172, h: 298 },
  },

  // ============ ÉPAULE, BRAS & MAIN (8) ============
  {
    id: 'clavicule',
    plateKey: 'plate_membre_sup',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [495, 145], [610, 150], [725, 155], [808, 148], [812, 188],
          [748, 200], [642, 180], [525, 186], [488, 168],
        ],
      },
    ],
    labelPos: [662, 166],
    box: { x: 478, y: 132, w: 345, h: 80 },
  },
  {
    id: 'scapula',
    plateKey: 'plate_membre_sup',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [588, 192], [735, 208], [750, 310], [725, 415], [695, 442],
          [640, 395], [578, 295],
        ],
      },
    ],
    labelPos: [676, 314],
    box: { x: 568, y: 185, w: 192, h: 268 },
  },
  {
    id: 'deltoide',
    plateKey: 'plate_membre_sup',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [505, 158], [462, 188], [428, 265], [428, 352], [468, 368],
          [490, 260], [522, 190],
        ],
      },
    ],
    labelPos: [454, 272],
    box: { x: 418, y: 148, w: 118, h: 230 },
  },
  {
    id: 'humerus',
    plateKey: 'plate_membre_sup',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [492, 198], [562, 198], [574, 268], [542, 595], [542, 668],
          [452, 668], [455, 600], [490, 275],
        ],
      },
    ],
    labelPos: [514, 435],
    box: { x: 440, y: 188, w: 145, h: 492 },
  },
  {
    id: 'biceps',
    plateKey: 'plate_membre_sup',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [465, 315], [495, 358], [485, 488], [455, 602], [418, 575],
          [408, 455], [430, 365],
        ],
      },
    ],
    labelPos: [446, 468],
    box: { x: 398, y: 305, w: 108, h: 308 },
  },
  {
    id: 'radius',
    plateKey: 'plate_membre_sup',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [432, 678], [470, 682], [398, 982], [322, 998], [338, 930],
          [410, 730],
        ],
      },
    ],
    labelPos: [388, 845],
    box: { x: 312, y: 668, w: 168, h: 342 },
  },
  {
    id: 'ulna',
    plateKey: 'plate_membre_sup',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [478, 675], [525, 680], [485, 768], [418, 988], [385, 990],
          [448, 745],
        ],
      },
    ],
    labelPos: [458, 842],
    box: { x: 375, y: 665, w: 162, h: 338 },
  },
  {
    id: 'os-main',
    plateKey: 'plate_membre_sup',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [310, 990], [415, 995], [428, 1135], [420, 1245], [360, 1288],
          [238, 1282], [225, 1170], [185, 1125], [235, 1055],
        ],
      },
    ],
    labelPos: [326, 1132],
    box: { x: 175, y: 980, w: 268, h: 318 },
  },

  // ============ THORAX & POUMONS (9) ============
  {
    id: 'larynx',
    plateKey: 'plate_thorax',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [425, 74], [575, 74], [572, 260], [540, 286], [460, 286], [428, 255],
        ],
      },
    ],
    labelPos: [500, 178],
    box: { x: 412, y: 65, w: 176, h: 232 },
  },
  {
    id: 'trachee',
    plateKey: 'plate_thorax',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [458, 285], [542, 285], [544, 425], [456, 425],
        ],
      },
    ],
    labelPos: [500, 355],
    box: { x: 444, y: 276, w: 112, h: 162 },
  },
  {
    id: 'bronches',
    plateKey: 'plate_thorax',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [306, 548], [442, 550], [450, 650], [312, 666],
        ],
      },
      {
        kind: 'polygon',
        points: [
          [554, 552], [738, 560], [738, 665], [552, 658],
        ],
      },
    ],
    labelPos: [382, 608],
    box: { x: 290, y: 528, w: 462, h: 158 },
  },
  {
    id: 'poumon-droit',
    plateKey: 'plate_thorax',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [395, 355], [445, 515], [445, 830], [275, 905], [155, 900],
          [125, 745], [145, 580], [225, 445], [320, 370],
        ],
      },
    ],
    labelPos: [262, 720],
    box: { x: 112, y: 345, w: 346, h: 572 },
  },
  {
    id: 'poumon-gauche',
    plateKey: 'plate_thorax',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [605, 355], [695, 375], [785, 455], [855, 595], [875, 745],
          [850, 900], [720, 905], [645, 870], [620, 785], [555, 735],
          [555, 525],
        ],
      },
    ],
    labelPos: [735, 718],
    box: { x: 545, y: 345, w: 342, h: 572 },
  },
  {
    id: 'diaphragme',
    plateKey: 'plate_thorax',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [125, 928], [285, 900], [455, 905], [545, 905], [715, 900],
          [875, 928], [865, 1125], [750, 1115], [635, 1075], [550, 1145],
          [500, 1045], [445, 1145], [355, 1075], [240, 1115], [135, 1125],
        ],
      },
    ],
    labelPos: [500, 998],
    box: { x: 112, y: 888, w: 775, h: 270 },
  },
  {
    id: 'sternum',
    plateKey: 'plate_thorax',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [442, 382], [558, 382], [542, 505], [548, 875], [500, 938],
          [452, 875], [458, 505],
        ],
      },
    ],
    labelPos: [500, 682],
    box: { x: 428, y: 372, w: 144, h: 578 },
  },
  {
    id: 'cotes',
    plateKey: 'plate_thorax',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [90, 500], [180, 385], [255, 340], [282, 358], [198, 435],
          [165, 575], [138, 745], [165, 915], [272, 1040], [170, 1245],
          [115, 1125], [88, 835],
        ],
      },
      {
        kind: 'polygon',
        points: [
          [910, 500], [820, 385], [745, 340], [718, 358], [802, 435],
          [835, 575], [862, 745], [835, 915], [728, 1040], [830, 1245],
          [885, 1125], [912, 835],
        ],
      },
    ],
    labelPos: [130, 578],
    box: { x: 78, y: 320, w: 844, h: 938 },
  },
  {
    id: 'pectoral',
    plateKey: 'plate_thorax',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [636, 180], [762, 265], [948, 320], [948, 482], [810, 385],
          [695, 305], [652, 250],
        ],
      },
    ],
    labelPos: [815, 325],
    box: { x: 626, y: 170, w: 332, h: 322 },
  },

  // ============ CŒUR & GROS VAISSEAUX (11) ============
  {
    id: 'aorte',
    plateKey: 'plate_coeur',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [335, 515], [335, 345], [395, 180], [440, 130], [520, 125],
          [635, 135], [675, 275], [675, 465], [580, 465], [545, 335],
          [495, 350], [425, 460], [410, 600], [365, 575],
        ],
      },
    ],
    labelPos: [515, 285],
    box: { x: 325, y: 115, w: 360, h: 495 },
  },
  {
    id: 'veines-caves',
    plateKey: 'plate_coeur',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [228, 265], [360, 265], [360, 525], [228, 525],
        ],
      },
      {
        kind: 'polygon',
        points: [
          [200, 1018], [344, 1018], [340, 1150], [206, 1146],
        ],
      },
    ],
    labelPos: [292, 385],
    box: { x: 190, y: 255, w: 185, h: 905 },
  },
  {
    id: 'tronc-pulmonaire',
    plateKey: 'plate_coeur',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [420, 570], [485, 430], [580, 355], [795, 350], [795, 448],
          [625, 455], [570, 545], [555, 610],
        ],
      },
    ],
    labelPos: [618, 405],
    box: { x: 408, y: 340, w: 398, h: 280 },
  },
  {
    id: 'oreillette-droite',
    plateKey: 'plate_coeur',
    shapes: [{ kind: 'ellipse', cx: 288, cy: 660, rx: 95, ry: 122 }],
    labelPos: [288, 660],
    box: { x: 182, y: 528, w: 214, h: 266 },
  },
  {
    id: 'oreillette-gauche',
    plateKey: 'plate_coeur',
    shapes: [{ kind: 'ellipse', cx: 672, cy: 590, rx: 95, ry: 102 }],
    labelPos: [672, 590],
    box: { x: 566, y: 478, w: 214, h: 226 },
  },
  {
    id: 'ventricule-droit',
    plateKey: 'plate_coeur',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [245, 815], [405, 795], [505, 825], [608, 1092], [462, 1096], [312, 1018],
        ],
      },
    ],
    labelPos: [425, 965],
    box: { x: 235, y: 785, w: 384, h: 322 },
  },
  {
    id: 'ventricule-gauche',
    plateKey: 'plate_coeur',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [535, 765], [748, 702], [848, 890], [858, 1055], [786, 1168],
          [665, 1178], [562, 1045],
        ],
      },
    ],
    labelPos: [698, 975],
    box: { x: 524, y: 692, w: 346, h: 498 },
  },
  {
    id: 'valve-tricuspide',
    plateKey: 'plate_coeur',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [255, 775], [405, 745], [445, 820], [320, 860], [250, 820],
        ],
      },
    ],
    labelPos: [345, 800],
    box: { x: 238, y: 735, w: 218, h: 136 },
  },
  {
    id: 'valve-mitrale',
    plateKey: 'plate_coeur',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [600, 675], [735, 665], [755, 745], [670, 795], [610, 750],
        ],
      },
    ],
    labelPos: [680, 725],
    box: { x: 588, y: 655, w: 178, h: 150 },
  },
  {
    id: 'valve-aortique',
    plateKey: 'plate_coeur',
    shapes: [{ kind: 'ellipse', cx: 572, cy: 695, rx: 38, ry: 48 }],
    labelPos: [572, 695],
    box: { x: 515, y: 635, w: 118, h: 122 },
  },
  {
    id: 'arteres-coronaires',
    plateKey: 'plate_coeur',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [175, 830], [235, 830], [365, 1035], [495, 1105], [470, 1135],
          [285, 1035], [175, 900],
        ],
      },
      {
        kind: 'polygon',
        points: [
          [555, 1150], [735, 1135], [740, 1185], [555, 1195],
        ],
      },
    ],
    labelPos: [275, 985],
    box: { x: 162, y: 818, w: 588, h: 388 },
  },

  // ============ ABDOMEN — PLAN 1 : DIGESTIF & PAROI (9) ============
  {
    id: 'oesophage',
    plateKey: 'plate_abdomen_digestif',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [476, 95], [558, 95], [562, 295], [482, 295],
        ],
      },
    ],
    labelPos: [520, 185],
    box: { x: 460, y: 85, w: 120, h: 220 },
  },
  {
    id: 'foie',
    plateKey: 'plate_abdomen_digestif',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [180, 450], [220, 315], [340, 268], [485, 295], [648, 295],
          [678, 335], [525, 445], [360, 520], [215, 612], [185, 565],
        ],
      },
    ],
    labelPos: [350, 405],
    box: { x: 170, y: 258, w: 518, h: 365 },
  },
  {
    id: 'vesicule-biliaire',
    plateKey: 'plate_abdomen_digestif',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [365, 485], [398, 505], [352, 568], [308, 572], [298, 538], [332, 505],
        ],
      },
    ],
    labelPos: [336, 538],
    box: { x: 286, y: 472, w: 124, h: 112 },
  },
  {
    id: 'estomac',
    plateKey: 'plate_abdomen_digestif',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [555, 445], [615, 365], [685, 355], [740, 445], [735, 545],
          [665, 638], [545, 658], [435, 620], [380, 655], [340, 625],
          [375, 545], [475, 535], [555, 500],
        ],
      },
    ],
    labelPos: [595, 515],
    box: { x: 330, y: 345, w: 422, h: 324 },
  },
  {
    id: 'rate',
    plateKey: 'plate_abdomen_digestif',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [690, 315], [755, 310], [825, 405], [830, 520], [778, 565],
          [732, 505], [735, 395],
        ],
      },
    ],
    labelPos: [778, 430],
    box: { x: 678, y: 298, w: 162, h: 278 },
  },
  {
    id: 'colon',
    plateKey: 'plate_abdomen_digestif',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [190, 615], [312, 615], [320, 1045], [225, 1075], [190, 945],
        ],
      },
      {
        kind: 'polygon',
        points: [
          [205, 605], [795, 565], [805, 675], [505, 785], [205, 725],
        ],
      },
      {
        kind: 'polygon',
        points: [
          [695, 625], [815, 610], [812, 1025], [705, 1135], [455, 1185],
          [445, 1075], [635, 1045], [695, 945],
        ],
      },
    ],
    labelPos: [255, 865],
    box: { x: 180, y: 558, w: 645, h: 640 },
  },
  {
    id: 'intestin-grele',
    plateKey: 'plate_abdomen_digestif',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [312, 758], [695, 750], [708, 1010], [510, 1085], [355, 1080], [302, 915],
        ],
      },
    ],
    labelPos: [500, 910],
    box: { x: 292, y: 740, w: 428, h: 356 },
  },
  {
    id: 'abdominaux',
    plateKey: 'plate_abdomen_digestif',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [48, 828], [132, 812], [182, 1152], [90, 1158],
        ],
      },
    ],
    labelPos: [110, 985],
    box: { x: 38, y: 800, w: 155, h: 370 },
  },
  {
    id: 'obliques',
    plateKey: 'plate_abdomen_digestif',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [878, 808], [952, 828], [905, 1165], [818, 1135],
        ],
      },
    ],
    labelPos: [886, 985],
    box: { x: 806, y: 796, w: 158, h: 380 },
  },

  // ============ ABDOMEN — PLAN 2 : REINS, PANCRÉAS & VESSIE (5) ============
  {
    id: 'pancreas',
    plateKey: 'plate_abdomen_profond',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [388, 370], [475, 305], [685, 270], [762, 250], [755, 310],
          [620, 375], [490, 485], [405, 475], [382, 425],
        ],
      },
    ],
    labelPos: [580, 345],
    box: { x: 370, y: 240, w: 405, h: 256 },
  },
  {
    id: 'rein-droit',
    plateKey: 'plate_abdomen_profond',
    shapes: [{ kind: 'ellipse', cx: 300, cy: 565, rx: 78, ry: 132 }],
    labelPos: [298, 575],
    box: { x: 210, y: 422, w: 180, h: 286 },
  },
  {
    id: 'rein-gauche',
    plateKey: 'plate_abdomen_profond',
    shapes: [{ kind: 'ellipse', cx: 698, cy: 530, rx: 78, ry: 132 }],
    labelPos: [700, 535],
    box: { x: 610, y: 388, w: 180, h: 286 },
  },
  {
    id: 'ureteres',
    plateKey: 'plate_abdomen_profond',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [355, 580], [392, 580], [395, 975], [435, 1035], [405, 1055], [360, 975],
        ],
      },
      {
        kind: 'polygon',
        points: [
          [610, 545], [648, 545], [642, 975], [590, 1045], [562, 1025], [606, 965],
        ],
      },
    ],
    labelPos: [376, 820],
    box: { x: 346, y: 535, w: 314, h: 532 },
  },
  {
    id: 'vessie',
    plateKey: 'plate_abdomen_profond',
    shapes: [{ kind: 'ellipse', cx: 500, cy: 1072, rx: 106, ry: 82 }],
    labelPos: [500, 1072],
    box: { x: 382, y: 978, w: 236, h: 188 },
  },

  // ============ DOS & COLONNE VERTÉBRALE (5) ============
  {
    id: 'vertebres-cervicales',
    plateKey: 'plate_dos',
    shapes: [
      {
        kind: 'polygon',
        points: [[428, 145], [482, 145], [482, 295], [428, 295]],
      },
      {
        kind: 'polygon',
        points: [[518, 145], [572, 145], [572, 295], [518, 295]],
      },
    ],
    labelPos: [445, 218],
    box: { x: 416, y: 135, w: 170, h: 172 },
  },
  {
    id: 'vertebres-thoraciques',
    plateKey: 'plate_dos',
    shapes: [
      {
        kind: 'polygon',
        points: [[418, 295], [482, 295], [482, 765], [418, 765]],
      },
      {
        kind: 'polygon',
        points: [[518, 295], [582, 295], [582, 765], [518, 765]],
      },
    ],
    labelPos: [432, 525],
    box: { x: 405, y: 285, w: 192, h: 492 },
  },
  {
    id: 'vertebres-lombales',
    plateKey: 'plate_dos',
    shapes: [
      {
        kind: 'polygon',
        points: [[395, 765], [476, 765], [476, 1045], [395, 1045]],
      },
      {
        kind: 'polygon',
        points: [[524, 765], [608, 765], [608, 1045], [524, 1045]],
      },
    ],
    labelPos: [420, 905],
    box: { x: 382, y: 755, w: 240, h: 302 },
  },
  {
    id: 'sacrum',
    plateKey: 'plate_dos',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [380, 1045], [620, 1045], [595, 1180], [515, 1290], [485, 1290], [405, 1180],
        ],
      },
    ],
    labelPos: [500, 1145],
    box: { x: 368, y: 1035, w: 266, h: 268 },
  },
  {
    id: 'moelle-epiniere',
    plateKey: 'plate_dos',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [482, 145], [518, 145], [524, 1068], [476, 1068],
        ],
      },
    ],
    labelPos: [500, 610],
    box: { x: 450, y: 135, w: 100, h: 945 },
  },

  // ============ BASSIN, JAMBE & PIED (8) ============
  {
    id: 'bassin',
    plateKey: 'plate_membre_inf',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [310, 110], [400, 82], [465, 125], [535, 125], [605, 82], [695, 110],
          [685, 205], [615, 280], [575, 355], [425, 355], [385, 280], [315, 205],
        ],
      },
    ],
    labelPos: [500, 210],
    box: { x: 298, y: 72, w: 412, h: 295 },
  },
  {
    id: 'femur',
    plateKey: 'plate_membre_inf',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [350, 248], [412, 260], [380, 345], [408, 650], [435, 695],
          [432, 738], [372, 738], [358, 685], [316, 385], [285, 318],
        ],
      },
    ],
    labelPos: [358, 505],
    box: { x: 278, y: 240, w: 168, h: 508 },
  },
  {
    id: 'patella',
    plateKey: 'plate_membre_inf',
    shapes: [{ kind: 'ellipse', cx: 402, cy: 705, rx: 32, ry: 34 }],
    labelPos: [402, 705],
    box: { x: 355, y: 655, w: 96, h: 100 },
  },
  {
    id: 'tibia',
    plateKey: 'plate_membre_inf',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [368, 742], [440, 742], [428, 1085], [422, 1115], [360, 1115], [358, 1055], [370, 840],
        ],
      },
    ],
    labelPos: [400, 928],
    box: { x: 348, y: 732, w: 106, h: 396 },
  },
  {
    id: 'fibula',
    plateKey: 'plate_membre_inf',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [322, 765], [354, 765], [362, 1125], [338, 1125], [335, 840],
        ],
      },
    ],
    labelPos: [338, 945],
    box: { x: 308, y: 755, w: 68, h: 382 },
  },
  {
    id: 'os-pied',
    plateKey: 'plate_membre_inf',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [345, 1118], [425, 1118], [435, 1180], [392, 1275], [278, 1275], [298, 1205],
        ],
      },
    ],
    labelPos: [360, 1200],
    box: { x: 268, y: 1108, w: 180, h: 180 },
  },
  {
    id: 'quadriceps',
    plateKey: 'plate_membre_inf',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [605, 275], [685, 248], [718, 415], [688, 655], [655, 705],
          [585, 695], [545, 565], [525, 380],
        ],
      },
    ],
    labelPos: [626, 480],
    box: { x: 515, y: 238, w: 214, h: 480 },
  },
  {
    id: 'mollets',
    plateKey: 'plate_membre_inf',
    shapes: [
      {
        kind: 'polygon',
        points: [
          [555, 805], [615, 795], [688, 775], [696, 955], [648, 1075], [605, 1075], [562, 925],
        ],
      },
    ],
    labelPos: [630, 925],
    box: { x: 545, y: 765, w: 162, h: 322 },
  },
];

export function getPlateViewsForRegion(regionId: BodyRegionId): PlateViewDef[] {
  return PLATE_VIEWS[regionId] ?? PLATE_VIEWS.tete;
}

export function getHotspotsForPlate(plateKey: PlateKey): PlateHotspot[] {
  return PLATE_HOTSPOTS.filter((h) => h.plateKey === plateKey);
}

export function getPlateKeyForStructure(structureId: string): PlateKey | null {
  return PLATE_HOTSPOTS.find((h) => h.id === structureId)?.plateKey ?? null;
}
