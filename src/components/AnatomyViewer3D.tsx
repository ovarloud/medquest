import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  Layers,
  RotateCcw,
  Sparkles,
  Target,
  X,
  ZoomIn,
} from 'lucide-react';
import { ANATOMY_PRESETS, ANATOMY_STRUCTURES, SYSTEM_META } from '../data/anatomyStructures3D';
import type { AnatomyPresetId, AnatomyStructure3D, AnatomySystem } from '../types';
import { useProgress } from '../lib/progressStore';

interface AnatomyViewer3DProps {
  initialPreset?: AnatomyPresetId;
  filterChapterId?: string;
  compact?: boolean;
  onOpenChapter?: (chapterId: string) => void;
}

const ALL_SYSTEMS: AnatomySystem[] = [
  'squelette',
  'musculaire',
  'cardio',
  'nerveux',
  'respiratoire',
  'digestif',
];

function tagObject(obj: THREE.Object3D, structureId: string, system: AnatomySystem) {
  obj.traverse((child) => {
    child.userData.structureId = structureId;
    child.userData.system = system;
  });
}

function makeMat(color: string, opts: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.42,
    metalness: 0.06,
    ...opts,
  });
}

function buildHumanAnatomy() {
  const root = new THREE.Group();
  const systemGroups: Record<AnatomySystem, THREE.Group> = {
    squelette: new THREE.Group(),
    musculaire: new THREE.Group(),
    cardio: new THREE.Group(),
    nerveux: new THREE.Group(),
    respiratoire: new THREE.Group(),
    digestif: new THREE.Group(),
  };

  Object.entries(systemGroups).forEach(([sys, group]) => {
    group.name = sys;
    root.add(group);
  });

  // Outer translucent skin shell
  const shellGroup = new THREE.Group();
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: '#93c5fd',
    transparent: true,
    opacity: 0.14,
    roughness: 0.55,
    metalness: 0.02,
    depthWrite: false,
  });

  const addShellPart = (geo: THREE.BufferGeometry, pos: [number, number, number], rot?: [number, number, number], scale?: [number, number, number]) => {
    const m = new THREE.Mesh(geo, shellMat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scale) m.scale.set(...scale);
    shellGroup.add(m);
  };
  addShellPart(new THREE.SphereGeometry(0.145, 24, 24), [0, 1.66, 0], undefined, [0.88, 1.08, 0.96]); // head
  addShellPart(new THREE.CylinderGeometry(0.065, 0.075, 0.13, 18), [0, 1.5, 0]); // neck
  addShellPart(new THREE.CapsuleGeometry(0.185, 0.34, 12, 24), [0, 1.24, 0], undefined, [1.22, 1.0, 0.72]); // chest
  addShellPart(new THREE.CapsuleGeometry(0.155, 0.25, 12, 24), [0, 0.92, 0], undefined, [1.12, 1.0, 0.74]); // abdomen/pelvis
  for (const s of [-1, 1]) {
    addShellPart(new THREE.CapsuleGeometry(0.056, 0.44, 10, 16), [s * 0.34, 1.13, 0], [0, 0, s * -0.14]); // arms
    addShellPart(new THREE.CapsuleGeometry(0.078, 0.62, 10, 18), [s * 0.13, 0.43, 0], [0, 0, s * 0.03]); // legs
  }
  root.add(shellGroup);

  // ---- SQUELETTE ----
  const boneMat = () => makeMat('#e2e8f0', { roughness: 0.52, metalness: 0.05 });

  // Crâne
  const skull = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 24, 24),
    boneMat()
  );
  skull.position.set(0, 1.665, -0.005);
  skull.scale.set(0.86, 1.02, 0.95);
  tagObject(skull, 'crane', 'squelette');
  systemGroups.squelette.add(skull);

  // Rachis
  const spineGroup = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.034, 12), boneMat());
    const y = 0.86 + i * 0.042;
    const zCurve = Math.sin((i / 15) * Math.PI * 1.45) * 0.025 - 0.085;
    v.position.set(0, y, zCurve);
    spineGroup.add(v);
  }
  tagObject(spineGroup, 'rachis', 'squelette');
  systemGroups.squelette.add(spineGroup);

  // Sternum & Côtes
  const ribGroup = new THREE.Group();
  const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.21, 0.022), boneMat());
  sternum.position.set(0, 1.255, 0.118);
  ribGroup.add(sternum);
  for (let r = 0; r < 6; r++) {
    const y = 1.36 - r * 0.042;
    const radiusX = 0.165 + Math.sin((r / 5) * Math.PI) * 0.035;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(radiusX, 0.009, 8, 28, Math.PI * 1.55), boneMat());
    rib.position.set(0, y, 0.0);
    rib.rotation.x = Math.PI / 2 + 0.16;
    rib.rotation.z = Math.PI * 0.72;
    rib.scale.set(1.0, 0.66, 1.0);
    ribGroup.add(rib);
  }
  for (const s of [-1, 1]) {
    const clavicle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.18, 10), boneMat());
    clavicle.position.set(s * 0.11, 1.41, 0.08);
    clavicle.rotation.z = s * (Math.PI / 2 - 0.18);
    ribGroup.add(clavicle);
  }
  tagObject(ribGroup, 'sternum-cotes', 'squelette');
  systemGroups.squelette.add(ribGroup);

  // Humérus & avant-bras
  const humerusGroup = new THREE.Group();
  for (const s of [-1, 1]) {
    const hum = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.24, 8, 12), boneMat());
    hum.position.set(s * 0.31, 1.24, 0);
    hum.rotation.z = s * -0.15;
    humerusGroup.add(hum);
    const radius = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.21, 8, 10), boneMat());
    radius.position.set(s * 0.355, 0.96, 0.012);
    radius.rotation.z = s * -0.11;
    humerusGroup.add(radius);
  }
  tagObject(humerusGroup, 'humerus', 'squelette');
  systemGroups.squelette.add(humerusGroup);

  // Bassin
  const pelvisGroup = new THREE.Group();
  for (const s of [-1, 1]) {
    const ilium = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 10, 20, Math.PI * 1.15), boneMat());
    ilium.position.set(s * 0.095, 0.83, 0);
    ilium.rotation.y = Math.PI / 2;
    ilium.rotation.z = -0.35;
    ilium.scale.set(0.8, 1.15, 0.7);
    pelvisGroup.add(ilium);
  }
  const sacrum = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 8), boneMat());
  sacrum.position.set(0, 0.8, -0.055);
  sacrum.rotation.x = Math.PI;
  pelvisGroup.add(sacrum);
  tagObject(pelvisGroup, 'bassin', 'squelette');
  systemGroups.squelette.add(pelvisGroup);

  // Fémurs
  const femurGroup = new THREE.Group();
  for (const s of [-1, 1]) {
    const femur = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.33, 8, 14), boneMat());
    femur.position.set(s * 0.128, 0.56, 0);
    femur.rotation.z = s * 0.05;
    femurGroup.add(femur);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), boneMat());
    head.position.set(s * 0.105, 0.75, 0);
    femurGroup.add(head);
  }
  tagObject(femurGroup, 'femur', 'squelette');
  systemGroups.squelette.add(femurGroup);

  // Tibia & Fibula
  const tibiaGroup = new THREE.Group();
  for (const s of [-1, 1]) {
    const tibia = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.31, 8, 12), boneMat());
    tibia.position.set(s * 0.12, 0.2, 0);
    tibiaGroup.add(tibia);
    const fibula = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.29, 8, 10), boneMat());
    fibula.position.set(s * 0.155, 0.19, -0.01);
    tibiaGroup.add(fibula);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.16), boneMat());
    foot.position.set(s * 0.128, 0.02, 0.045);
    tibiaGroup.add(foot);
  }
  tagObject(tibiaGroup, 'tibia', 'squelette');
  systemGroups.squelette.add(tibiaGroup);

  // ---- MUSCULAIRE ----
  const pecGroup = new THREE.Group();
  for (const s of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 16), makeMat('#c24957', { roughness: 0.55 }));
    pec.position.set(s * 0.095, 1.3, 0.11);
    pec.scale.set(1.18, 0.78, 0.45);
    pecGroup.add(pec);
  }
  tagObject(pecGroup, 'pectoral', 'musculaire');
  systemGroups.musculaire.add(pecGroup);

  const deltGroup = new THREE.Group();
  for (const s of [-1, 1]) {
    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 16), makeMat('#b43d4c', { roughness: 0.55 }));
    delt.position.set(s * 0.275, 1.36, 0.01);
    delt.scale.set(0.9, 1.28, 0.95);
    deltGroup.add(delt);
  }
  tagObject(deltGroup, 'deltoide', 'musculaire');
  systemGroups.musculaire.add(deltGroup);

  const absGroup = new THREE.Group();
  for (let row = 0; row < 3; row++) {
    for (const s of [-1, 1]) {
      const ab = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.068, 0.028), makeMat('#be4b55', { roughness: 0.55 }));
      ab.position.set(s * 0.036, 1.07 - row * 0.078, 0.105);
      absGroup.add(ab);
    }
  }
  tagObject(absGroup, 'abdominaux', 'musculaire');
  systemGroups.musculaire.add(absGroup);

  const quadGroup = new THREE.Group();
  for (const s of [-1, 1]) {
    const quad = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.27, 10, 16), makeMat('#b84552', { roughness: 0.58 }));
    quad.position.set(s * 0.128, 0.56, 0.032);
    quad.scale.set(0.95, 1, 0.78);
    quadGroup.add(quad);
  }
  tagObject(quadGroup, 'quadriceps', 'musculaire');
  systemGroups.musculaire.add(quadGroup);

  // ---- CARDIOVASCULAIRE (cœur détaillé pour zoom profond) ----
  const heartGroup = new THREE.Group();
  // Atrium droit
  const ra = new THREE.Mesh(new THREE.SphereGeometry(0.04, 18, 18), makeMat('#3b82f6', { roughness: 0.32 }));
  ra.position.set(-0.015, 1.265, 0.065);
  tagObject(ra, 'oreillette-droite', 'cardio');
  heartGroup.add(ra);

  // Ventricule droit
  const rv = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.115, 20), makeMat('#2563eb', { roughness: 0.32 }));
  rv.position.set(0.016, 1.205, 0.085);
  rv.rotation.z = Math.PI + 0.38;
  rv.rotation.x = 0.22;
  tagObject(rv, 'ventricule-droit', 'cardio');
  heartGroup.add(rv);

  // Ventricule gauche (plus épais, forme l'apex)
  const lv = new THREE.Mesh(new THREE.SphereGeometry(0.054, 22, 22), makeMat('#dc2626', { roughness: 0.3 }));
  lv.position.set(0.068, 1.205, 0.068);
  lv.scale.set(0.88, 1.26, 0.92);
  lv.rotation.z = 0.34;
  tagObject(lv, 'ventricule-gauche', 'cardio');
  heartGroup.add(lv);

  // Valve mitrale (anneau doré brillant visible en zoom)
  const mitral = new THREE.Mesh(
    new THREE.TorusGeometry(0.024, 0.008, 12, 24),
    makeMat('#fbbf24', { emissive: '#92400e', emissiveIntensity: 0.25, roughness: 0.25 })
  );
  mitral.position.set(0.058, 1.246, 0.088);
  mitral.rotation.x = Math.PI / 2 - 0.35;
  tagObject(mitral, 'valve-mitrale', 'cardio');
  heartGroup.add(mitral);

  // Aorte (crosse + tronc descendant)
  const aortaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.035, 1.26, 0.06),
    new THREE.Vector3(0.03, 1.335, 0.045),
    new THREE.Vector3(0.0, 1.345, -0.01),
    new THREE.Vector3(-0.012, 1.18, -0.045),
    new THREE.Vector3(-0.01, 0.92, -0.048),
  ]);
  const aorta = new THREE.Mesh(new THREE.TubeGeometry(aortaCurve, 32, 0.016, 12, false), makeMat('#ef4444', { roughness: 0.3 }));
  tagObject(aorta, 'aorte', 'cardio');
  heartGroup.add(aorta);

  systemGroups.cardio.add(heartGroup);

  // ---- SYSTÈME NERVEUX (encéphale détaillé par lobes) ----
  const frontal = new THREE.Mesh(new THREE.SphereGeometry(0.064, 20, 18), makeMat('#f59e0b', { roughness: 0.42 }));
  frontal.position.set(0, 1.69, 0.052);
  frontal.scale.set(1.22, 0.92, 1.0);
  tagObject(frontal, 'lobe-frontal', 'nerveux');
  systemGroups.nerveux.add(frontal);

  const parietal = new THREE.Mesh(new THREE.SphereGeometry(0.064, 20, 18), makeMat('#fb923c', { roughness: 0.42 }));
  parietal.position.set(0, 1.715, -0.024);
  parietal.scale.set(1.28, 0.88, 0.95);
  tagObject(parietal, 'lobe-parietal', 'nerveux');
  systemGroups.nerveux.add(parietal);

  const temporalGroup = new THREE.Group();
  for (const s of [-1, 1]) {
    const temp = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 14), makeMat('#eab308', { roughness: 0.42 }));
    temp.position.set(s * 0.072, 1.64, -0.004);
    temp.scale.set(0.75, 0.82, 1.4);
    temporalGroup.add(temp);
  }
  tagObject(temporalGroup, 'lobe-temporal', 'nerveux');
  systemGroups.nerveux.add(temporalGroup);

  const occipital = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 16), makeMat('#f97316', { roughness: 0.42 }));
  occipital.position.set(0, 1.66, -0.076);
  occipital.scale.set(1.2, 0.9, 0.82);
  tagObject(occipital, 'lobe-occipital', 'nerveux');
  systemGroups.nerveux.add(occipital);

  const cerebellum = new THREE.Mesh(new THREE.SphereGeometry(0.044, 18, 16), makeMat('#d97706', { roughness: 0.5 }));
  cerebellum.position.set(0, 1.585, -0.072);
  cerebellum.scale.set(1.38, 0.72, 0.88);
  tagObject(cerebellum, 'cervelet', 'nerveux');
  systemGroups.nerveux.add(cerebellum);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.009, 0.62, 10), makeMat('#fcd34d', { roughness: 0.4 }));
  cord.position.set(0, 1.24, -0.055);
  tagObject(cord, 'moelle-epiniere', 'nerveux');
  systemGroups.nerveux.add(cord);

  // ---- APPAREIL RESPIRATOIRE ----
  const tracheaGroup = new THREE.Group();
  const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.16, 12), makeMat('#38bdf8', { roughness: 0.4 }));
  trachea.position.set(0, 1.41, 0.025);
  tracheaGroup.add(trachea);
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0035, 6, 16), makeMat('#bae6fd'));
    ring.position.set(0, 1.35 + i * 0.024, 0.025);
    ring.rotation.x = Math.PI / 2;
    tracheaGroup.add(ring);
  }
  tagObject(tracheaGroup, 'trachee', 'respiratoire');
  systemGroups.respiratoire.add(tracheaGroup);

  const lungR = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.145, 14, 20), makeMat('#0ea5e9', { transparent: true, opacity: 0.86, roughness: 0.48 }));
  lungR.position.set(-0.115, 1.245, 0.025);
  lungR.scale.set(1.0, 1.0, 0.92);
  tagObject(lungR, 'poumon-droit', 'respiratoire');
  systemGroups.respiratoire.add(lungR);

  const lungL = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 14, 20), makeMat('#0284c7', { transparent: true, opacity: 0.86, roughness: 0.48 }));
  lungL.position.set(0.125, 1.245, 0.022);
  lungL.scale.set(0.92, 1.0, 0.9);
  tagObject(lungL, 'poumon-gauche', 'respiratoire');
  systemGroups.respiratoire.add(lungL);

  const diaphragm = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.36),
    makeMat('#0369a1', { side: THREE.DoubleSide, roughness: 0.55 })
  );
  diaphragm.position.set(0, 1.005, 0.02);
  diaphragm.scale.set(1.12, 0.9, 0.68);
  tagObject(diaphragm, 'diaphragme', 'respiratoire');
  systemGroups.respiratoire.add(diaphragm);

  // ---- DIGESTIF & URINAIRE ----
  const liver = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 16), makeMat('#9a3412', { roughness: 0.36 }));
  liver.position.set(-0.082, 1.055, 0.065);
  liver.scale.set(1.28, 0.65, 0.82);
  liver.rotation.z = 0.25;
  tagObject(liver, 'foie', 'digestif');
  systemGroups.digestif.add(liver);

  const stomachCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 1.08, 0.05),
    new THREE.Vector3(0.085, 1.045, 0.065),
    new THREE.Vector3(0.095, 0.975, 0.068),
    new THREE.Vector3(0.025, 0.96, 0.052),
  ]);
  const stomach = new THREE.Mesh(new THREE.TubeGeometry(stomachCurve, 22, 0.036, 14, false), makeMat('#ea580c', { roughness: 0.42 }));
  tagObject(stomach, 'estomac', 'digestif');
  systemGroups.digestif.add(stomach);

  const intestGroup = new THREE.Group();
  const colon = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 12, 28, Math.PI * 1.45), makeMat('#14b8a6', { roughness: 0.48 }));
  colon.position.set(0, 0.885, 0.055);
  colon.rotation.z = -0.72;
  intestGroup.add(colon);
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.11, 6, 12), makeMat('#2dd4bf', { roughness: 0.48 }));
    loop.position.set((i % 2 === 0 ? 1 : -1) * 0.015, 0.92 - i * 0.028, 0.062);
    loop.rotation.z = Math.PI / 2 + (i % 2 === 0 ? 0.08 : -0.08);
    intestGroup.add(loop);
  }
  tagObject(intestGroup, 'intestins', 'digestif');
  systemGroups.digestif.add(intestGroup);

  const kidneysGroup = new THREE.Group();
  const kRight = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.044, 10, 14), makeMat('#7f1d1d', { roughness: 0.35 }));
  kRight.position.set(-0.072, 0.98, -0.065);
  const kLeft = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.044, 10, 14), makeMat('#7f1d1d', { roughness: 0.35 }));
  kLeft.position.set(0.072, 1.005, -0.065); // rein droit légèrement plus bas !
  kidneysGroup.add(kRight, kLeft);
  tagObject(kidneysGroup, 'reins', 'digestif');
  systemGroups.digestif.add(kidneysGroup);

  return { root, systemGroups, shellGroup, shellMat, heartGroup };
}

export function AnatomyViewer3D({
  initialPreset = 'corps',
  filterChapterId,
  compact = false,
  onOpenChapter,
}: AnatomyViewer3DProps) {
  const { state, recordLocate3DHit, markExplorerDone } = useProgress();
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [visibleSystems, setVisibleSystems] = useState<Record<AnatomySystem, boolean>>({
    squelette: true,
    musculaire: initialPreset === 'corps' ? false : false,
    cardio: true,
    nerveux: true,
    respiratoire: true,
    digestif: true,
  });
  const [explode, setExplode] = useState(0);
  const [shellOpacity, setShellOpacity] = useState(0.14);
  const [activePreset, setActivePreset] = useState<AnatomyPresetId>(initialPreset);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(!compact);

  // "Pointe en 3D" game mode
  const [locateMode, setLocateMode] = useState(false);
  const [targetQueue, setTargetQueue] = useState<AnatomyStructure3D[]>([]);
  const [targetIdx, setTargetIdx] = useState(0);
  const [locateFeedback, setLocateFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [locateScore, setLocateScore] = useState(0);

  const selectedStructure = useMemo(
    () => ANATOMY_STRUCTURES.find((s) => s.id === selectedId) ?? null,
    [selectedId]
  );

  const sceneRefs = useRef<{
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    systemGroups?: Record<AnatomySystem, THREE.Group>;
    shellMat?: THREE.MeshPhysicalMaterial;
    desiredPos?: THREE.Vector3;
    desiredTarget?: THREE.Vector3;
    selectedId?: string | null;
    locateMode?: boolean;
    currentTarget?: AnatomyStructure3D | null;
    reducedMotion?: boolean;
    theme?: 'light' | 'dark';
    renderer?: THREE.WebGLRenderer;
    scene?: THREE.Scene;
    heartGroup?: THREE.Group;
  }>({});

  const currentTarget = locateMode ? targetQueue[targetIdx] ?? null : null;

  useEffect(() => {
    sceneRefs.current.selectedId = selectedId;
    sceneRefs.current.locateMode = locateMode;
    sceneRefs.current.currentTarget = currentTarget;
    sceneRefs.current.reducedMotion = state.profile.reducedMotion;
    sceneRefs.current.theme = state.profile.theme;
  }, [selectedId, locateMode, currentTarget, state.profile.reducedMotion, state.profile.theme]);

  useEffect(() => {
    const groups = sceneRefs.current.systemGroups;
    if (!groups) return;
    ALL_SYSTEMS.forEach((sys) => {
      groups[sys].visible = visibleSystems[sys];
    });
  }, [visibleSystems]);

  useEffect(() => {
    if (sceneRefs.current.shellMat) {
      sceneRefs.current.shellMat.opacity = shellOpacity;
      sceneRefs.current.shellMat.visible = shellOpacity > 0.01;
    }
  }, [shellOpacity]);

  useEffect(() => {
    const groups = sceneRefs.current.systemGroups;
    if (!groups) return;
    // Smooth horizontal spread for exploded view
    groups.squelette.position.set(0, 0, -explode * 0.25);
    groups.nerveux.position.set(-explode * 0.42, explode * 0.14, 0);
    groups.cardio.position.set(explode * 0.34, 0.02 * explode, explode * 0.32);
    groups.respiratoire.position.set(explode * 0.56, 0.04 * explode, -explode * 0.06);
    groups.digestif.position.set(-explode * 0.38, -explode * 0.08, explode * 0.22);
    groups.musculaire.position.set(explode * 0.68, 0, explode * 0.18);
  }, [explode]);

  useEffect(() => {
    const preset = ANATOMY_PRESETS[activePreset];
    if (!preset || !sceneRefs.current.camera) return;
    sceneRefs.current.desiredPos = new THREE.Vector3(...preset.position);
    sceneRefs.current.desiredTarget = new THREE.Vector3(...preset.target);
    if (activePreset === 'coeur') {
      setVisibleSystems((v) => ({ ...v, cardio: true, musculaire: false }));
      setShellOpacity(0.06);
    } else if (activePreset === 'cerveau') {
      setVisibleSystems((v) => ({ ...v, nerveux: true, musculaire: false }));
      setShellOpacity(0.08);
    }
  }, [activePreset]);

  useEffect(() => {
    if (sceneRefs.current.scene) {
      sceneRefs.current.scene.background = new THREE.Color(
        state.profile.theme === 'dark' ? '#0F1A2E' : '#ECF2F7'
      );
    }
  }, [state.profile.theme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(260, container.clientWidth);
    const height = Math.max(280, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.className = 'touch-canvas w-full h-full block';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(state.profile.theme === 'dark' ? '#0F1A2E' : '#ECF2F7');

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 30);
    const preset = ANATOMY_PRESETS[initialPreset];
    camera.position.set(...preset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.28;
    controls.maxDistance = 6.2;
    controls.target.set(...preset.target);
    controls.update();

    // Lights
    const hemi = new THREE.HemisphereLight('#ffffff', '#64748b', 1.15);
    const keyLight = new THREE.DirectionalLight('#ffffff', 1.15);
    keyLight.position.set(2.5, 3.8, 3.2);
    const fillLight = new THREE.DirectionalLight('#93c5fd', 0.65);
    fillLight.position.set(-2.2, 1.5, -2.5);
    scene.add(hemi, keyLight, fillLight);

    // Subtle anatomical podium ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.48, 48),
      new THREE.MeshBasicMaterial({ color: '#0f766e', transparent: true, opacity: 0.24, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.004;
    scene.add(ring);

    const { root, systemGroups, shellMat, heartGroup } = buildHumanAnatomy();
    scene.add(root);
    systemGroups.musculaire.visible = false;

    sceneRefs.current = {
      ...sceneRefs.current,
      camera,
      controls,
      systemGroups,
      shellMat,
      renderer,
      scene,
      heartGroup,
    };

    // Raycasting on clean tap (ignore drag > 6px)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      sceneRefs.current.desiredPos = undefined;
      sceneRefs.current.desiredTarget = undefined;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const candidates: THREE.Object3D[] = [];
      ALL_SYSTEMS.forEach((sys) => {
        if (systemGroups[sys].visible) candidates.push(...systemGroups[sys].children);
      });
      const hits = raycaster.intersectObjects(candidates, true);
      const hit = hits.find((h) => h.object.userData.structureId);
      if (!hit) return;

      const hitId = hit.object.userData.structureId as string;
      const struct = ANATOMY_STRUCTURES.find((s) => s.id === hitId);
      if (!struct) return;

      if (sceneRefs.current.locateMode && sceneRefs.current.currentTarget) {
        const tgt = sceneRefs.current.currentTarget;
        if (hitId === tgt.id) {
          setLocateFeedback({ ok: true, text: `Bravo ! C’est bien : ${tgt.name} (+15 XP).` });
          setLocateScore((s) => s + 1);
          recordLocate3DHit(tgt.chapterId);
          setSelectedId(hitId);
          window.setTimeout(() => {
            setTargetIdx((idx) => idx + 1);
            setLocateFeedback(null);
          }, 1250);
        } else {
          setLocateFeedback({
            ok: false,
            text: `Pas encore : tu as touché « ${struct.name} ». Indice : système ${SYSTEM_META[tgt.system].label.toLowerCase()}.`,
          });
          setSelectedId(hitId);
        }
      } else {
        setSelectedId(hitId);
        markExplorerDone(struct.chapterId, 'anatomy', 25);
        sceneRefs.current.desiredTarget = new THREE.Vector3(...struct.focusTarget);
        sceneRefs.current.desiredPos = new THREE.Vector3(
          struct.focusTarget[0] + struct.cameraOffset[0],
          struct.focusTarget[1] + struct.cameraOffset[1],
          struct.focusTarget[2] + struct.cameraOffset[2]
        );
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(220, container.clientWidth);
      const h = Math.max(260, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (sceneRefs.current.desiredPos && sceneRefs.current.desiredTarget) {
        const lerpAlpha = sceneRefs.current.reducedMotion ? 1 : 0.12;
        camera.position.lerp(sceneRefs.current.desiredPos, lerpAlpha);
        controls.target.lerp(sceneRefs.current.desiredTarget, lerpAlpha);
        if (camera.position.distanceTo(sceneRefs.current.desiredPos) < 0.015) {
          sceneRefs.current.desiredPos = undefined;
          sceneRefs.current.desiredTarget = undefined;
        }
      }

      // Subtle physiological heartbeat when reducedMotion is OFF
      if (!sceneRefs.current.reducedMotion && sceneRefs.current.heartGroup) {
        const beat = 1 + Math.pow(Math.sin(elapsed * 3.6), 10) * 0.045;
        heartGroup.scale.setScalar(beat);
      } else if (sceneRefs.current.heartGroup) {
        heartGroup.scale.setScalar(1);
      }

      // Highlight selected structure
      ALL_SYSTEMS.forEach((sys) => {
        systemGroups[sys].traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if (mat && 'emissive' in mat) {
              const isSel = mesh.userData.structureId === sceneRefs.current.selectedId;
              mat.emissive.set(isSel ? '#0f766e' : '#000000');
              mat.emissiveIntensity = isSel ? 0.55 : 0;
            }
          }
        });
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startLocateChallenge = () => {
    const pool = filterChapterId
      ? ANATOMY_STRUCTURES.filter((s) => s.chapterId === filterChapterId)
      : ANATOMY_STRUCTURES.filter((s) =>
          ['ventricule-gauche', 'valve-mitrale', 'lobe-occipital', 'cervelet', 'foie', 'poumon-droit', 'femur', 'rachis'].includes(s.id)
        );
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 6);
    setTargetQueue(shuffled);
    setTargetIdx(0);
    setLocateScore(0);
    setLocateFeedback(null);
    setLocateMode(true);
    setSelectedId(null);
    setExplode(0);
    setShellOpacity(0.06);
    setVisibleSystems({
      squelette: true,
      musculaire: false,
      cardio: true,
      nerveux: true,
      respiratoire: true,
      digestif: true,
    });
    if (shuffled[0]) {
      setActivePreset(shuffled[0].preset);
    }
  };

  const isolateSystem = (sys: AnatomySystem) => {
    setVisibleSystems({
      squelette: sys === 'squelette',
      musculaire: sys === 'musculaire',
      cardio: sys === 'cardio',
      nerveux: sys === 'nerveux',
      respiratoire: sys === 'respiratoire',
      digestif: sys === 'digestif',
    });
  };

  const resetAllSystems = () => {
    setVisibleSystems({
      squelette: true,
      musculaire: false,
      cardio: true,
      nerveux: true,
      respiratoire: true,
      digestif: true,
    });
    setExplode(0);
    setShellOpacity(0.14);
    setActivePreset('corps');
    setSelectedId(null);
  };

  if (webglError) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h3 className="font-semibold text-base">Atlas anatomique interactif</h3>
        <p className="text-sm text-[var(--text-muted)]">
          La vue 3D interactive n’est pas disponible sur cet appareil, mais tu peux explorer toutes les structures et leurs repères PASS/LAS ci-dessous.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ANATOMY_STRUCTURES.filter((s) => !filterChapterId || s.chapterId === filterChapterId).map((s) => (
            <div key={s.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
              <div className="font-medium text-sm">{s.name}</div>
              <div className="text-xs italic text-[var(--text-muted)]">{s.latinName}</div>
              <p className="text-xs mt-1">{s.role}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const locateFinished = locateMode && targetQueue.length > 0 && targetIdx >= targetQueue.length;

  return (
    <div className={`flex flex-col ${compact ? 'h-full min-h-[380px]' : 'gap-3'}`}>
      {/* Top Action & Preset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 max-w-full">
          {(Object.keys(ANATOMY_PRESETS) as AnatomyPresetId[]).map((pid) => (
            <button
              key={pid}
              type="button"
              onClick={() => setActivePreset(pid)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors min-h-[36px] ${
                activePreset === pid
                  ? 'bg-[var(--primary)] text-white'
                  : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              {ANATOMY_PRESETS[pid].label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (locateMode ? setLocateMode(false) : startLocateChallenge())}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold min-h-[36px] transition-colors ${
              locateMode
                ? 'bg-[var(--danger)] text-white'
                : 'bg-[var(--accent)] text-white hover:opacity-90'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            {locateMode ? 'Quitter le défi' : 'Pointe en 3D'}
          </button>
          <button
            type="button"
            onClick={() => setControlsOpen((o) => !o)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium border border-[var(--border)] bg-[var(--surface)] min-h-[36px]"
            aria-label="Afficher ou masquer les calques"
          >
            <Layers className="w-3.5 h-3.5" />
            Calques
          </button>
        </div>
      </div>

      {/* Locate Mode Banner */}
      {locateMode && !locateFinished && currentTarget && (
        <div className="mb-2 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--accent)]">
              Défi Pointe en 3D · Question {targetIdx + 1}/{targetQueue.length}
            </div>
            <div className="text-sm sm:text-base font-bold mt-0.5">
              Touche : <span className="underline decoration-2">{currentTarget.name}</span>
            </div>
          </div>
          <div className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
            Score : {locateScore}/{targetQueue.length}
          </div>
        </div>
      )}

      {locateFeedback && (
        <div
          className={`mb-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium flex items-center gap-2 ${
            locateFeedback.ok
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
              : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30'
          }`}
        >
          {locateFeedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <Sparkles className="w-4 h-4 shrink-0" />}
          {locateFeedback.text}
        </div>
      )}

      {locateFinished && (
        <div className="mb-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-bold text-sm sm:text-base">
              Défi 3D terminé : {locateScore}/{targetQueue.length} structures trouvées !
            </div>
            <div className="text-xs text-[var(--text-muted)]">+{locateScore * 15} XP ajoutés à ton profil.</div>
          </div>
          <button
            type="button"
            onClick={startLocateChallenge}
            className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold"
          >
            Rejouer
          </button>
        </div>
      )}

      {/* Main 3D Stage */}
      <div
        className={`relative rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] ${
          compact ? 'flex-1 min-h-[340px]' : 'h-[56vh] min-h-[360px] max-h-[600px]'
        }`}
      >
        <div ref={mountRef} className="w-full h-full" />

        {/* Subtle gesture hint */}
        <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)]/85 backdrop-blur px-2.5 py-1 text-[11px] font-medium border border-[var(--border)]">
          <ZoomIn className="w-3.5 h-3.5 text-[var(--primary)]" />
          Pincer pour zoomer · Glisser pour pivoter · Toucher un organe
        </div>

        {/* Reset camera button */}
        <button
          type="button"
          onClick={resetAllSystems}
          className="absolute top-3 right-3 p-2 rounded-full bg-[var(--surface)]/90 backdrop-blur border border-[var(--border)] shadow-sm hover:bg-[var(--surface-muted)]"
          title="Réinitialiser la vue"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Floating Structure Card */}
        {selectedStructure && (
          <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:w-80 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur p-3.5 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ background: SYSTEM_META[selectedStructure.system].color }}
                  />
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    {SYSTEM_META[selectedStructure.system].label}
                  </span>
                </div>
                <h4 className="font-bold text-sm sm:text-base leading-tight mt-0.5">{selectedStructure.name}</h4>
                <div className="text-xs italic text-[var(--text-muted)]">{selectedStructure.latinName}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="p-1 rounded-lg hover:bg-[var(--surface-muted)]"
                aria-label="Fermer la fiche"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs mt-2 leading-relaxed">{selectedStructure.role}</p>
            <div className="mt-2 rounded-xl bg-[var(--primary-soft)]/70 px-2.5 py-2 text-[11px] leading-snug">
              <strong className="text-[var(--primary)]">Repère PASS :</strong> {selectedStructure.passTip}
            </div>
            {onOpenChapter && (
              <button
                type="button"
                onClick={() => onOpenChapter(selectedStructure.chapterId)}
                className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold py-2 min-h-[38px]"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Ouvrir la fiche du chapitre
              </button>
            )}
          </div>
        )}
      </div>

      {/* Layer Controls Drawer */}
      {controlsOpen && (
        <div className="mt-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {ALL_SYSTEMS.map((sys) => {
              const active = visibleSystems[sys];
              return (
                <div key={sys} className="inline-flex items-center rounded-full border border-[var(--border)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setVisibleSystems((prev) => ({ ...prev, [sys]: !prev[sys] }))}
                    className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 min-h-[34px] transition-colors ${
                      active ? 'bg-[var(--surface-muted)] text-[var(--text)]' : 'opacity-50 text-[var(--text-muted)]'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: SYSTEM_META[sys].color }} />
                    {SYSTEM_META[sys].shortLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => isolateSystem(sys)}
                    title={`Isoler ${SYSTEM_META[sys].label}`}
                    className="px-2 py-1.5 text-[11px] border-l border-[var(--border)] hover:bg-[var(--primary-soft)] min-h-[34px]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="text-xs flex flex-col gap-1">
              <span className="flex justify-between font-medium">
                <span>Vue éclatée</span>
                <span className="text-[var(--text-muted)]">{Math.round(explode * 100)} %</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={explode}
                onChange={(e) => setExplode(Number(e.target.value))}
                className="w-full"
              />
            </label>
            <label className="text-xs flex flex-col gap-1">
              <span className="flex justify-between font-medium">
                <span>Enveloppe corporelle</span>
                <span className="text-[var(--text-muted)]">{Math.round(shellOpacity * 100)} %</span>
              </span>
              <input
                type="range"
                min={0}
                max={0.55}
                step={0.02}
                value={shellOpacity}
                onChange={(e) => setShellOpacity(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
