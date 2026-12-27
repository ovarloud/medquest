import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  Focus,
  Ghost,
  HeartPulse,
  Layers,
  RotateCcw,
  Sparkles,
  Target,
  X,
  ZoomIn,
} from 'lucide-react';
import { ANATOMY_PRESETS, ANATOMY_STRUCTURES, SYSTEM_META } from '../data/anatomyStructures3D';
import { DIFFICULTY_META, getRegionById } from '../data/bodyRegions';
import type { AnatomyPresetId, AnatomyStructure3D, AnatomySystem, BodyRegionId } from '../types';
import { useProgress } from '../lib/progressStore';
import { createAnatomyMaterials } from '../three/proceduralTextures';
import { buildBodyShell, buildSkeletonSystem } from '../three/buildBodyAndSkeleton';
import {
  buildCardioSystem,
  buildDigestifSystem,
  buildMuscularSystem,
  buildNervousSystem,
  buildRespiratorySystem,
} from '../three/buildOrgans';

export type IsolationMode = 'none' | 'ghost' | 'solo';

interface AnatomyViewer3DProps {
  initialPreset?: AnatomyPresetId;
  regionId?: BodyRegionId;
  filterChapterId?: string;
  compact?: boolean;
  controlledSelectedId?: string | null;
  isolationModeOverride?: IsolationMode;
  hideInternalControls?: boolean;
  disableLocateButton?: boolean;
  quizTargetLayer?: { system: AnatomySystem; id: string } | null;
  onStructureTap?: (structure: AnatomyStructure3D) => void;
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

function getInitialVisibility(preset: AnatomyPresetId, regionId?: BodyRegionId): Record<AnatomySystem, boolean> {
  if (regionId) {
    const region = getRegionById(regionId);
    return {
      squelette: region.systems.includes('squelette'),
      musculaire: region.systems.includes('musculaire'),
      cardio: region.systems.includes('cardio'),
      nerveux: region.systems.includes('nerveux'),
      respiratoire: region.systems.includes('respiratoire'),
      digestif: region.systems.includes('digestif'),
    };
  }
  if (preset === 'coeur') {
    return { squelette: false, musculaire: false, cardio: true, nerveux: false, respiratoire: false, digestif: false };
  }
  if (preset === 'cerveau') {
    return { squelette: false, musculaire: false, cardio: false, nerveux: true, respiratoire: false, digestif: false };
  }
  if (preset === 'membre-sup' || preset === 'membre-inf') {
    return { squelette: true, musculaire: true, cardio: false, nerveux: false, respiratoire: false, digestif: false };
  }
  return { squelette: true, musculaire: false, cardio: true, nerveux: true, respiratoire: true, digestif: true };
}

export function AnatomyViewer3D({
  initialPreset = 'corps',
  regionId,
  filterChapterId,
  compact = false,
  controlledSelectedId,
  isolationModeOverride,
  hideInternalControls = false,
  disableLocateButton = false,
  quizTargetLayer = null,
  onStructureTap,
  onOpenChapter,
}: AnatomyViewer3DProps) {
  const { state, recordLocate3DHit, recordStructureDiscovered, markExplorerDone } = useProgress();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const startPreset = regionId ? getRegionById(regionId).preset : initialPreset;

  const [visibleSystems, setVisibleSystems] = useState<Record<AnatomySystem, boolean>>(() =>
    getInitialVisibility(startPreset, regionId)
  );
  const [explode, setExplode] = useState(0);
  const [shellOpacity, setShellOpacity] = useState(regionId ? 0.08 : 0.14);
  const [activePreset, setActivePreset] = useState<AnatomyPresetId>(startPreset);
  const [heartCutaway, setHeartCutaway] = useState(false);
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const [internalIsolation, setInternalIsolation] = useState<IsolationMode>('ghost');
  const [webglError, setWebglError] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(!compact && !hideInternalControls);

  const selectedId = controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId;
  const isolationMode = isolationModeOverride ?? internalIsolation;
  const difficulty = state.profile.difficultyLevel;

  // Keep callbacks & dynamic props fresh for the mounted Three.js pointer listeners
  const callbacksRef = useRef({
    onStructureTap,
    recordStructureDiscovered,
    recordLocate3DHit,
    markExplorerDone,
  });
  callbacksRef.current = {
    onStructureTap,
    recordStructureDiscovered,
    recordLocate3DHit,
    markExplorerDone,
  };
  const regionIdRef = useRef(regionId);
  regionIdRef.current = regionId;
  const quizTargetLayerRef = useRef(quizTargetLayer);
  quizTargetLayerRef.current = quizTargetLayer;

  // "Pointe en 3D" standalone game mode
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
    anteriorShell?: THREE.Group;
    cutawayInterior?: THREE.Group;
    heartAssembly?: THREE.Group;
    flightStartPos?: THREE.Vector3;
    flightStartTarget?: THREE.Vector3;
    desiredPos?: THREE.Vector3;
    desiredTarget?: THREE.Vector3;
    flightProgress?: number;
    selectedId?: string | null;
    isolationMode?: IsolationMode;
    locateMode?: boolean;
    currentTarget?: AnatomyStructure3D | null;
    reducedMotion?: boolean;
    scene?: THREE.Scene;
  }>({});

  const currentTarget = locateMode ? targetQueue[targetIdx] ?? null : null;

  const flyTo = (pos: [number, number, number], target: [number, number, number]) => {
    const cam = sceneRefs.current.camera;
    const ctrl = sceneRefs.current.controls;
    if (!cam || !ctrl) return;
    sceneRefs.current.flightStartPos = cam.position.clone();
    sceneRefs.current.flightStartTarget = ctrl.target.clone();
    sceneRefs.current.desiredPos = new THREE.Vector3(...pos);
    sceneRefs.current.desiredTarget = new THREE.Vector3(...target);
    sceneRefs.current.flightProgress = sceneRefs.current.reducedMotion ? 1 : 0;
  };

  useEffect(() => {
    sceneRefs.current.selectedId = selectedId;
    sceneRefs.current.isolationMode = isolationMode;
    sceneRefs.current.locateMode = locateMode;
    sceneRefs.current.currentTarget = currentTarget;
    sceneRefs.current.reducedMotion = state.profile.reducedMotion;
  }, [selectedId, isolationMode, locateMode, currentTarget, state.profile.reducedMotion]);

  // Ensure the correct depth/cutaway is open during Tactile Quiz without spoiling the target
  useEffect(() => {
    if (!quizTargetLayer) return;
    setVisibleSystems((prev) => ({ ...prev, [quizTargetLayer.system]: true }));
    if (
      quizTargetLayer.id === 'valve-mitrale' ||
      quizTargetLayer.id === 'valve-tricuspide' ||
      quizTargetLayer.id === 'valve-aortique'
    ) {
      setHeartCutaway(true);
    } else if (quizTargetLayer.system === 'cardio') {
      setHeartCutaway(false);
    }
  }, [quizTargetLayer?.id, quizTargetLayer?.system]);

  // Auto-fly camera to controlledSelectedId when parent changes it (visual/tactile quizzes)
  useEffect(() => {
    if (!controlledSelectedId) return;
    const struct = ANATOMY_STRUCTURES.find((s) => s.id === controlledSelectedId);
    if (!struct) return;
    if (struct.id === 'valve-mitrale' || struct.id === 'valve-tricuspide' || struct.id === 'valve-aortique') {
      setHeartCutaway(true);
    }
    setVisibleSystems((prev) => ({ ...prev, [struct.system]: true }));
    const distScale = isolationMode === 'solo' ? 0.58 : 0.85;
    flyTo(
      [
        struct.focusTarget[0] + struct.cameraOffset[0] * distScale,
        struct.focusTarget[1] + struct.cameraOffset[1] * distScale,
        struct.focusTarget[2] + struct.cameraOffset[2] * distScale,
      ],
      struct.focusTarget
    );
  }, [controlledSelectedId, isolationMode]);

  useEffect(() => {
    if (regionId) {
      const reg = getRegionById(regionId);
      setActivePreset(reg.preset);
      setVisibleSystems(getInitialVisibility(reg.preset, regionId));
      setShellOpacity(0.06);
      setHeartCutaway(false);
    }
  }, [regionId]);

  useEffect(() => {
    const groups = sceneRefs.current.systemGroups;
    if (!groups) return;
    ALL_SYSTEMS.forEach((sys) => {
      groups[sys].visible = visibleSystems[sys];
    });
  }, [visibleSystems]);

  useEffect(() => {
    if (sceneRefs.current.shellMat) {
      sceneRefs.current.shellMat.opacity = isolationMode === 'solo' && selectedId ? 0 : shellOpacity;
      sceneRefs.current.shellMat.visible = shellOpacity > 0.01 && !(isolationMode === 'solo' && selectedId);
    }
  }, [shellOpacity, isolationMode, selectedId]);

  useEffect(() => {
    const { anteriorShell, cutawayInterior } = sceneRefs.current;
    if (!anteriorShell || !cutawayInterior) return;
    anteriorShell.visible = !heartCutaway;
    cutawayInterior.visible = heartCutaway;
  }, [heartCutaway]);

  useEffect(() => {
    const groups = sceneRefs.current.systemGroups;
    if (!groups) return;
    groups.squelette.position.set(0, 0, -explode * 0.24);
    groups.nerveux.position.set(-explode * 0.42, explode * 0.12, 0);
    groups.cardio.position.set(explode * 0.34, 0.02 * explode, explode * 0.28);
    groups.respiratoire.position.set(explode * 0.56, 0.04 * explode, -explode * 0.05);
    groups.digestif.position.set(-explode * 0.38, -explode * 0.08, explode * 0.20);
    groups.musculaire.position.set(explode * 0.68, 0, explode * 0.16);
  }, [explode]);

  useEffect(() => {
    const preset = ANATOMY_PRESETS[activePreset];
    if (!preset) return;
    flyTo(preset.position, preset.target);
    if (!regionId) {
      if (activePreset === 'coeur') {
        setVisibleSystems({ squelette: false, musculaire: false, cardio: true, nerveux: false, respiratoire: false, digestif: false });
        setShellOpacity(0.0);
      } else if (activePreset === 'cerveau') {
        setVisibleSystems({ squelette: false, musculaire: false, cardio: false, nerveux: true, respiratoire: false, digestif: false });
        setShellOpacity(0.04);
      } else if (activePreset === 'membre-sup' || activePreset === 'membre-inf') {
        setVisibleSystems({ squelette: true, musculaire: true, cardio: false, nerveux: false, respiratoire: false, digestif: false });
        setShellOpacity(0.08);
      } else if (activePreset === 'corps') {
        setVisibleSystems({ squelette: true, musculaire: false, cardio: true, nerveux: true, respiratoire: true, digestif: true });
        setShellOpacity(0.14);
        setHeartCutaway(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePreset]);

  useEffect(() => {
    if (sceneRefs.current.scene) {
      sceneRefs.current.scene.background = new THREE.Color(
        state.profile.theme === 'dark' ? '#0D1628' : '#EBF1F6'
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
    const height = Math.max(300, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.className = 'touch-canvas w-full h-full block';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(state.profile.theme === 'dark' ? '#0D1628' : '#EBF1F6');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.04, 24);
    const preset = ANATOMY_PRESETS[startPreset];
    camera.position.set(...preset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.14;
    controls.maxDistance = 5.4;
    controls.target.set(...preset.target);
    controls.update();

    const hemi = new THREE.HemisphereLight('#f8fafc', '#64748b', 0.92);
    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.38);
    keyLight.position.set(2.2, 3.6, 3.0);
    const fillLight = new THREE.DirectionalLight('#dbeafe', 0.76);
    fillLight.position.set(-2.4, 1.8, 2.0);
    const rimLight = new THREE.DirectionalLight('#ccfbf1', 0.88);
    rimLight.position.set(-1.0, 2.6, -2.8);
    scene.add(hemi, keyLight, fillLight, rimLight);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.36, 56),
      new THREE.MeshBasicMaterial({ color: '#0f766e', transparent: true, opacity: 0.25, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.003;
    scene.add(ring);

    const mats = createAnatomyMaterials();
    const shell = buildBodyShell(mats);
    const squelette = buildSkeletonSystem(mats);
    const cardioRes = buildCardioSystem(mats);
    const nerveux = buildNervousSystem(mats);
    const respiratoire = buildRespiratorySystem(mats);
    const digestif = buildDigestifSystem(mats);
    const musculaire = buildMuscularSystem(mats);

    const systemGroups: Record<AnatomySystem, THREE.Group> = {
      squelette,
      musculaire,
      cardio: cardioRes.group,
      nerveux,
      respiratoire,
      digestif,
    };

    const initialVis = getInitialVisibility(startPreset, regionId);
    ALL_SYSTEMS.forEach((sys) => {
      systemGroups[sys].visible = initialVis[sys];
    });

    // Save original material props once for clean, glitch-free ghost/solo isolation
    ALL_SYSTEMS.forEach((sys) => {
      systemGroups[sys].traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          const m = mesh.material as THREE.MeshStandardMaterial;
          if (m) {
            mesh.userData.origOpacity = m.opacity;
            mesh.userData.origTransparent = m.transparent;
            mesh.userData.origDepthWrite = m.depthWrite;
            mesh.userData.origVisible = mesh.visible;
          }
        }
      });
    });

    scene.add(shell, squelette, cardioRes.group, nerveux, respiratoire, digestif, musculaire);

    sceneRefs.current = {
      ...sceneRefs.current,
      camera,
      controls,
      systemGroups,
      shellMat: mats.shell,
      anteriorShell: cardioRes.anteriorShell,
      cutawayInterior: cardioRes.cutawayInterior,
      heartAssembly: cardioRes.heartAssembly,
      scene,
    };

    const isAncestorsVisible = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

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
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const candidates: THREE.Object3D[] = [];
      ALL_SYSTEMS.forEach((sys) => {
        if (systemGroups[sys].visible) candidates.push(...systemGroups[sys].children);
      });
      const hits = raycaster.intersectObjects(candidates, true);
      const validHits = hits.filter((h) => {
        if (!h.object.visible || !h.object.userData.structureId || !isAncestorsVisible(h.object)) {
          return false;
        }
        if (h.object.userData.nonInteractive) return false;
        const m = (h.object as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (m && m.transparent && m.opacity < 0.3) return false;
        return true;
      });
      if (validHits.length === 0) return;

      const activeRegion = regionIdRef.current;
      const preferredHit = activeRegion
        ? validHits.find((h) => {
            const st = ANATOMY_STRUCTURES.find((s) => s.id === h.object.userData.structureId);
            return st?.regionId === activeRegion;
          }) ?? validHits[0]
        : validHits[0];

      const hitId = preferredHit.object.userData.structureId as string;
      const struct = ANATOMY_STRUCTURES.find((s) => s.id === hitId);
      if (!struct) return;

      callbacksRef.current.recordStructureDiscovered(struct.id);

      if (callbacksRef.current.onStructureTap) {
        callbacksRef.current.onStructureTap(struct);
        return;
      }

      if (sceneRefs.current.locateMode && sceneRefs.current.currentTarget) {
        const tgt = sceneRefs.current.currentTarget;
        if (hitId === tgt.id) {
          setLocateFeedback({ ok: true, text: `Bravo ! C’est bien : ${tgt.name} (+15 XP).` });
          setLocateScore((s) => s + 1);
          callbacksRef.current.recordLocate3DHit(tgt.chapterId);
          setInternalSelectedId(hitId);
          window.setTimeout(() => {
            setTargetIdx((idx) => idx + 1);
            setLocateFeedback(null);
          }, 1250);
        } else {
          setLocateFeedback({
            ok: false,
            text: `Tu as touché « ${struct.name} ». Indice : ${tgt.simpleHint}`,
          });
          setInternalSelectedId(hitId);
        }
      } else {
        setInternalSelectedId(hitId);
        callbacksRef.current.markExplorerDone(struct.chapterId, 'anatomy', 25);
        flyTo(
          [
            struct.focusTarget[0] + struct.cameraOffset[0] * 0.9,
            struct.focusTarget[1] + struct.cameraOffset[1] * 0.9,
            struct.focusTarget[2] + struct.cameraOffset[2] * 0.9,
          ],
          struct.focusTarget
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

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      // Dynamic cubic-eased camera flight
      if (
        sceneRefs.current.desiredPos &&
        sceneRefs.current.desiredTarget &&
        sceneRefs.current.flightStartPos &&
        sceneRefs.current.flightStartTarget
      ) {
        const nextP = Math.min(1, (sceneRefs.current.flightProgress ?? 0) + (sceneRefs.current.reducedMotion ? 1 : dt * 1.9));
        sceneRefs.current.flightProgress = nextP;
        const e = easeOutCubic(nextP);
        camera.position.lerpVectors(sceneRefs.current.flightStartPos, sceneRefs.current.desiredPos, e);
        controls.target.lerpVectors(sceneRefs.current.flightStartTarget, sceneRefs.current.desiredTarget, e);
        if (nextP >= 1) {
          sceneRefs.current.desiredPos = undefined;
          sceneRefs.current.desiredTarget = undefined;
        }
      }

      // Physiological lub-dub heartbeat
      if (!sceneRefs.current.reducedMotion && sceneRefs.current.heartAssembly) {
        const cycle = (elapsed * 1.15) % 1;
        const lub = Math.exp(-Math.pow((cycle - 0.15) / 0.045, 2)) * 0.028;
        const dub = Math.exp(-Math.pow((cycle - 0.30) / 0.038, 2)) * 0.016;
        sceneRefs.current.heartAssembly.scale.setScalar(1 + lub + dub);
      } else if (sceneRefs.current.heartAssembly) {
        sceneRefs.current.heartAssembly.scale.setScalar(1);
      }

      // Strict per-structure isolation (solo / ghost / none) + emissive highlight + tactile quiz depth peeling
      const selId = sceneRefs.current.selectedId;
      const isoMode = sceneRefs.current.isolationMode ?? 'none';
      const qt = quizTargetLayerRef.current;
      const activeReg = regionIdRef.current;

      ALL_SYSTEMS.forEach((sys) => {
        const peelGhost =
          !selId &&
          qt &&
          ((activeReg === 'tete' && qt.system === 'nerveux' && sys === 'squelette') ||
            (activeReg === 'thorax' && qt.system === 'respiratoire' && sys === 'squelette') ||
            (activeReg === 'dos' && qt.id === 'moelle-epiniere' && sys === 'squelette'));
        const peelHide =
          !selId &&
          qt &&
          ((activeReg === 'thorax' && qt.system === 'respiratoire' && sys === 'musculaire') ||
            (activeReg === 'abdomen' && qt.system === 'digestif' && sys === 'musculaire'));

        systemGroups[sys].traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            const mat = mesh.material as THREE.MeshStandardMaterial;
            const isSel = Boolean(selId) && mesh.userData.structureId === selId;
            const origOpacity = (mesh.userData.origOpacity as number) ?? 1;
            const origTransparent = (mesh.userData.origTransparent as boolean) ?? false;
            const origDepthWrite = (mesh.userData.origDepthWrite as boolean) ?? true;

            mesh.userData.nonInteractive = false;

            if (selId && isoMode === 'solo') {
              mesh.visible = isSel;
              if (mat) {
                mat.opacity = origOpacity;
                mat.transparent = origTransparent;
                mat.depthWrite = origDepthWrite;
              }
            } else if (selId && isoMode === 'ghost') {
              mesh.visible = true;
              if (!isSel) mesh.userData.nonInteractive = true;
              if (mat) {
                mat.opacity = isSel ? 1 : 0.11;
                mat.transparent = isSel ? origTransparent : true;
                mat.depthWrite = isSel ? origDepthWrite : false;
              }
            } else if (peelHide) {
              mesh.visible = false;
              mesh.userData.nonInteractive = true;
            } else if (peelGhost) {
              mesh.visible = true;
              mesh.userData.nonInteractive = true;
              if (mat) {
                mat.opacity = activeReg === 'dos' ? 0.14 : 0.09;
                mat.transparent = true;
                mat.depthWrite = false;
              }
            } else {
              mesh.visible = true;
              if (mat) {
                mat.opacity = origOpacity;
                mat.transparent = origTransparent;
                mat.depthWrite = origDepthWrite;
              }
            }

            if (mat && 'emissive' in mat) {
              mat.emissive.set(isSel ? '#0f766e' : '#000000');
              mat.emissiveIntensity = isSel ? 0.38 : 0;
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
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      mats.dispose();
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
      ? ANATOMY_STRUCTURES.filter((s) => s.chapterId === filterChapterId && s.minDifficulty <= difficulty)
      : ANATOMY_STRUCTURES.filter((s) => s.minDifficulty <= difficulty);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 6);
    setTargetQueue(shuffled);
    setTargetIdx(0);
    setLocateScore(0);
    setLocateFeedback(null);
    setLocateMode(true);
    setInternalSelectedId(null);
    setInternalIsolation('none');
    setExplode(0);
    setHeartCutaway(false);
    setShellOpacity(0.05);
    if (shuffled[0]) {
      setActivePreset(shuffled[0].preset);
      setVisibleSystems(getInitialVisibility(shuffled[0].preset, shuffled[0].regionId));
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
    setVisibleSystems(getInitialVisibility(regionId ? getRegionById(regionId).preset : 'corps', regionId));
    setExplode(0);
    setHeartCutaway(false);
    setShellOpacity(regionId ? 0.06 : 0.14);
    setActivePreset(regionId ? getRegionById(regionId).preset : 'corps');
    if (controlledSelectedId === undefined) setInternalSelectedId(null);
    if (isolationModeOverride === undefined) setInternalIsolation('ghost');
  };

  if (webglError) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h3 className="font-semibold text-base">Atlas anatomique interactif</h3>
        <p className="text-sm text-[var(--text-muted)]">
          La vue 3D n’est pas disponible sur cet appareil : passe sur la <strong>Planche illustrée HD</strong> pour zoomer et isoler chaque os et organe !
        </p>
      </div>
    );
  }

  const locateFinished = locateMode && targetQueue.length > 0 && targetIdx >= targetQueue.length;

  return (
    <div className={`flex flex-col ${compact ? 'gap-2' : 'gap-2.5'}`}>
      {/* Preset & Action Bar */}
      {!hideInternalControls && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 max-w-full">
            {(Object.keys(ANATOMY_PRESETS) as AnatomyPresetId[]).map((pid) => (
              <button
                key={pid}
                type="button"
                onClick={() => {
                  setActivePreset(pid);
                  setInternalSelectedId(null);
                }}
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

          <div className="flex flex-wrap items-center gap-1.5">
            {(visibleSystems.cardio || activePreset === 'coeur') && (
              <button
                type="button"
                onClick={() => {
                  setHeartCutaway((c) => !c);
                  if (!heartCutaway && activePreset !== 'coeur') setActivePreset('coeur');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold min-h-[36px] transition-colors ${
                  heartCutaway
                    ? 'bg-rose-600 text-white'
                    : 'bg-[var(--surface)] border border-rose-500/40 text-rose-600 dark:text-rose-400'
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5" />
                {heartCutaway ? 'Cœur fermé' : 'Coupe cœur'}
              </button>
            )}
            {!disableLocateButton && (
              <button
                type="button"
                onClick={() => (locateMode ? setLocateMode(false) : startLocateChallenge())}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold min-h-[36px] transition-colors ${
                  locateMode ? 'bg-[var(--danger)] text-white' : 'bg-[var(--accent)] text-white hover:opacity-90'
                }`}
              >
                <Target className="w-3.5 h-3.5" />
                {locateMode ? 'Quitter le défi' : 'Pointe en 3D'}
              </button>
            )}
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
      )}

      {/* Standalone Locate Challenge Banner */}
      {locateMode && !locateFinished && currentTarget && (
        <div className="mb-1 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--accent)]">
              {DIFFICULTY_META[difficulty].shortLabel} · Question {targetIdx + 1}/{targetQueue.length}
            </div>
            <div className="text-sm sm:text-base font-bold mt-0.5">
              {difficulty === 1
                ? `Touche : ${currentTarget.name}`
                : difficulty === 2
                  ? currentTarget.role
                  : currentTarget.passTip}
            </div>
          </div>
          <div className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)]">
            {locateScore}/{targetQueue.length}
          </div>
        </div>
      )}

      {locateFeedback && (
        <div
          className={`mb-1 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium flex items-center gap-2 ${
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
        <div className="mb-1 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-bold text-sm sm:text-base">
              Défi 3D terminé : {locateScore}/{targetQueue.length} trouvés !
            </div>
            <div className="text-xs text-[var(--text-muted)]">+{locateScore * 15} XP ajoutés.</div>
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
          compact ? 'h-[390px] sm:h-[440px]' : 'h-[58vh] min-h-[380px] max-h-[620px]'
        }`}
      >
        <div ref={mountRef} className="w-full h-full" />

        {/* Subtle gesture hint */}
        <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)]/85 backdrop-blur px-2.5 py-1 text-[11px] font-medium border border-[var(--border)]">
          <ZoomIn className="w-3.5 h-3.5 text-[var(--primary)]" />
          Pincer · Pivoter · Toucher un os ou organe
        </div>

        {/* Top right quick buttons: Heart cutaway + Reset */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {hideInternalControls && (regionId === 'coeur' || visibleSystems.cardio) && (
            <button
              type="button"
              onClick={() => setHeartCutaway((c) => !c)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold backdrop-blur border shadow-sm ${
                heartCutaway
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-[var(--surface)]/90 text-rose-600 dark:text-rose-400 border-[var(--border)]'
              }`}
            >
              <HeartPulse className="w-3.5 h-3.5" />
              {heartCutaway ? 'Fermé' : 'Coupe'}
            </button>
          )}
          <button
            type="button"
            onClick={resetAllSystems}
            className="p-2 rounded-full bg-[var(--surface)]/90 backdrop-blur border border-[var(--border)] shadow-sm hover:bg-[var(--surface-muted)]"
            title="Réinitialiser la vue"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Floating Individual Structure Detail Card (hidden when parent quiz handles UI) */}
        {!onStructureTap && selectedStructure && (
          <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:w-80 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur p-3.5 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ background: SYSTEM_META[selectedStructure.system].color }}
                  />
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                    {selectedStructure.category === 'os'
                      ? 'Os'
                      : selectedStructure.category === 'muscle'
                        ? 'Muscle'
                        : selectedStructure.category === 'vaisseau'
                          ? 'Vaisseau'
                          : 'Organe'}{' '}
                    · {SYSTEM_META[selectedStructure.system].shortLabel}
                  </span>
                </div>
                <h4 className="font-bold text-sm sm:text-base leading-tight mt-0.5">{selectedStructure.name}</h4>
                <div className="text-xs italic text-[var(--text-muted)]">{selectedStructure.latinName}</div>
              </div>
              <button
                type="button"
                onClick={() => setInternalSelectedId(null)}
                className="p-1 rounded-lg hover:bg-[var(--surface-muted)]"
                aria-label="Fermer la fiche"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Individual Isolation Mode Switcher */}
            <div className="mt-2.5 grid grid-cols-3 gap-1 bg-[var(--surface-muted)] p-1 rounded-xl">
              {(
                [
                  { id: 'solo', label: 'Seul 360°', icon: Focus },
                  { id: 'ghost', label: 'Contexte', icon: Ghost },
                  { id: 'none', label: 'Tout voir', icon: Eye },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setInternalIsolation(id)}
                  className={`py-1.5 rounded-lg text-[10px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                    internalIsolation === id
                      ? 'bg-[var(--surface)] text-[var(--primary)] shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Icon className="w-3 h-3" /> {label}
                </button>
              ))}
            </div>

            {/* Difficulty-adapted explanation */}
            <div className="mt-2.5 space-y-1.5 text-xs leading-relaxed">
              <p>
                <strong>Où le repérer :</strong> {selectedStructure.simpleHint}
              </p>
              {difficulty >= 2 && (
                <p>
                  <strong>Rôle :</strong> {selectedStructure.role}
                </p>
              )}
              {difficulty >= 3 && (
                <div className="rounded-xl bg-[var(--primary-soft)]/70 px-2.5 py-2 text-[11px] leading-snug">
                  <strong className="text-[var(--primary)]">Concours PASS :</strong> {selectedStructure.passTip}
                </div>
              )}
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
      {!hideInternalControls && controlsOpen && (
        <div className="mt-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-3">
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
