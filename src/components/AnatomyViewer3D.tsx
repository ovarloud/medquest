import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  HeartPulse,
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
import { createAnatomyMaterials } from '../three/proceduralTextures';
import { buildBodyShell, buildSkeletonSystem } from '../three/buildBodyAndSkeleton';
import {
  buildCardioSystem,
  buildDigestifSystem,
  buildMuscularSystem,
  buildNervousSystem,
  buildRespiratorySystem,
} from '../three/buildOrgans';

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
    musculaire: false,
    cardio: true,
    nerveux: true,
    respiratoire: true,
    digestif: true,
  });
  const [explode, setExplode] = useState(0);
  const [shellOpacity, setShellOpacity] = useState(0.14);
  const [activePreset, setActivePreset] = useState<AnatomyPresetId>(initialPreset);
  const [heartCutaway, setHeartCutaway] = useState(false);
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
    anteriorShell?: THREE.Group;
    cutawayInterior?: THREE.Group;
    heartAssembly?: THREE.Group;
    desiredPos?: THREE.Vector3;
    desiredTarget?: THREE.Vector3;
    selectedId?: string | null;
    locateMode?: boolean;
    currentTarget?: AnatomyStructure3D | null;
    reducedMotion?: boolean;
    scene?: THREE.Scene;
  }>({});

  const currentTarget = locateMode ? targetQueue[targetIdx] ?? null : null;

  useEffect(() => {
    sceneRefs.current.selectedId = selectedId;
    sceneRefs.current.locateMode = locateMode;
    sceneRefs.current.currentTarget = currentTarget;
    sceneRefs.current.reducedMotion = state.profile.reducedMotion;
  }, [selectedId, locateMode, currentTarget, state.profile.reducedMotion]);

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
    if (!preset || !sceneRefs.current.camera) return;
    sceneRefs.current.desiredPos = new THREE.Vector3(...preset.position);
    sceneRefs.current.desiredTarget = new THREE.Vector3(...preset.target);
    if (activePreset === 'coeur') {
      setVisibleSystems({
        squelette: false,
        musculaire: false,
        cardio: true,
        nerveux: false,
        respiratoire: false,
        digestif: false,
      });
      setShellOpacity(0.0);
    } else if (activePreset === 'cerveau') {
      setVisibleSystems({
        squelette: false,
        musculaire: false,
        cardio: false,
        nerveux: true,
        respiratoire: false,
        digestif: false,
      });
      setShellOpacity(0.04);
    } else {
      setVisibleSystems((prev) => ({
        ...prev,
        squelette: true,
        cardio: true,
        nerveux: true,
        respiratoire: true,
        digestif: true,
      }));
      setShellOpacity(0.14);
      setHeartCutaway(false);
    }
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

    // Medical Studio PBR Environment Reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.7;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.04, 24);
    const preset = ANATOMY_PRESETS[initialPreset];
    camera.position.set(...preset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.16;
    controls.maxDistance = 5.4;
    controls.target.set(...preset.target);
    controls.update();

    // Soft multi-point medical studio lighting
    const hemi = new THREE.HemisphereLight('#f8fafc', '#64748b', 0.9);
    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.35);
    keyLight.position.set(2.2, 3.6, 3.0);
    const fillLight = new THREE.DirectionalLight('#dbeafe', 0.72);
    fillLight.position.set(-2.4, 1.8, 2.0);
    const rimLight = new THREE.DirectionalLight('#ccfbf1', 0.85);
    rimLight.position.set(-1.0, 2.6, -2.8);
    scene.add(hemi, keyLight, fillLight, rimLight);

    // Clean anatomical plinth ring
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
    musculaire.visible = false;

    const systemGroups: Record<AnatomySystem, THREE.Group> = {
      squelette,
      musculaire,
      cardio: cardioRes.group,
      nerveux,
      respiratoire,
      digestif,
    };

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
      const hit = hits.find((h) => h.object.visible && h.object.userData.structureId && isAncestorsVisible(h.object));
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

    const isAncestorsVisible = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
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
        if (camera.position.distanceTo(sceneRefs.current.desiredPos) < 0.01) {
          sceneRefs.current.desiredPos = undefined;
          sceneRefs.current.desiredTarget = undefined;
        }
      }

      // Realistic physiological double-beat (lub-dub) around heart center
      if (!sceneRefs.current.reducedMotion && sceneRefs.current.heartAssembly) {
        const cycle = (elapsed * 1.15) % 1;
        const lub = Math.exp(-Math.pow((cycle - 0.15) / 0.045, 2)) * 0.028;
        const dub = Math.exp(-Math.pow((cycle - 0.30) / 0.038, 2)) * 0.016;
        sceneRefs.current.heartAssembly.scale.setScalar(1 + lub + dub);
      } else if (sceneRefs.current.heartAssembly) {
        sceneRefs.current.heartAssembly.scale.setScalar(1);
      }

      // Emissive selection highlight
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
      ? ANATOMY_STRUCTURES.filter((s) => s.chapterId === filterChapterId)
      : ANATOMY_STRUCTURES.filter((s) =>
          ['ventricule-gauche', 'arteres-coronaires', 'lobe-occipital', 'cervelet', 'foie', 'poumon-droit', 'femur', 'rachis'].includes(s.id)
        );
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 6);
    setTargetQueue(shuffled);
    setTargetIdx(0);
    setLocateScore(0);
    setLocateFeedback(null);
    setLocateMode(true);
    setSelectedId(null);
    setExplode(0);
    setHeartCutaway(false);
    setShellOpacity(0.05);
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
    setHeartCutaway(false);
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
              {heartCutaway ? 'Cœur fermé' : 'Coupe cœur (Valves)'}
            </button>
          )}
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
          compact ? 'flex-1 min-h-[340px]' : 'h-[58vh] min-h-[380px] max-h-[620px]'
        }`}
      >
        <div ref={mountRef} className="w-full h-full" />

        {/* Gesture hint */}
        <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)]/85 backdrop-blur px-2.5 py-1 text-[11px] font-medium border border-[var(--border)]">
          <ZoomIn className="w-3.5 h-3.5 text-[var(--primary)]" />
          Pincer pour zoomer · Glisser · Toucher un organe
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
