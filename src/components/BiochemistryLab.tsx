import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Atom,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gauge,
  GitBranch,
  Play,
  Pause,
  Puzzle,
  RotateCcw,
} from 'lucide-react';
import { CPK_COLORS, MOLECULES_3D } from '../data/molecules3D';
import { METABOLIC_PATHWAYS } from '../data/metabolicPathways';
import type { Atom3D, PathwayId } from '../types';
import { useProgress } from '../lib/progressStore';

interface BiochemistryLabProps {
  initialTab?: 'molecules' | 'pathways' | 'enzymes';
  initialMoleculeId?: string;
  initialPathwayId?: PathwayId;
  compact?: boolean;
}

function MoleculeViewer3D({
  moleculeId,
  onSelectAtom,
}: {
  moleculeId: string;
  onSelectAtom: (atom: Atom3D | null) => void;
}) {
  const { state } = useProgress();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const molecule = useMemo(() => MOLECULES_3D.find((m) => m.id === moleculeId) ?? MOLECULES_3D[0], [moleculeId]);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setWebglError(true);
      return;
    }

    const w = Math.max(240, container.clientWidth);
    const h = Math.max(260, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.className = 'touch-canvas w-full h-full block';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(state.profile.theme === 'dark' ? '#0F1A2E' : '#F1F5F9');

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 40);
    const camZ = molecule.id === 'dna-helix' ? 8.6 : molecule.id === 'glucose' ? 8.2 : molecule.id === 'phospholipid' ? 8.0 : 7.0;
    const targetY = molecule.id === 'glucose' ? 0.55 : molecule.id === 'atp' ? 0.35 : 0;
    camera.position.set(0, targetY + 0.8, camZ);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, targetY, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.4;
    controls.maxDistance = 14;

    scene.add(new THREE.HemisphereLight('#ffffff', '#64748b', 1.2));
    const dir = new THREE.DirectionalLight('#ffffff', 1.15);
    dir.position.set(4, 6, 5);
    scene.add(dir);

    const molGroup = new THREE.Group();
    const atomById = new Map<string, Atom3D>();

    molecule.atoms.forEach((atom) => {
      atomById.set(atom.id, atom);
      const spec = CPK_COLORS[atom.element];
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(spec.radius, 22, 20),
        new THREE.MeshStandardMaterial({ color: spec.hex, roughness: 0.28, metalness: 0.12 })
      );
      mesh.position.set(...atom.position);
      mesh.userData.atom = atom;
      molGroup.add(mesh);
    });

    const addBondCylinder = (a: THREE.Vector3, b: THREE.Vector3, offset: THREE.Vector3 | null) => {
      const start = offset ? a.clone().add(offset) : a;
      const end = offset ? b.clone().add(offset) : b;
      const diff = new THREE.Vector3().subVectors(end, start);
      const len = diff.length();
      if (len < 0.01) return;
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, len, 10),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.45, metalness: 0.15 })
      );
      cyl.position.copy(start).addScaledVector(diff, 0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.clone().normalize());
      molGroup.add(cyl);
    };

    molecule.bonds.forEach((bond) => {
      const fa = atomById.get(bond.from);
      const tb = atomById.get(bond.to);
      if (!fa || !tb) return;
      const va = new THREE.Vector3(...fa.position);
      const vb = new THREE.Vector3(...tb.position);
      if (bond.order === 2) {
        addBondCylinder(va, vb, new THREE.Vector3(0, 0, 0.08));
        addBondCylinder(va, vb, new THREE.Vector3(0, 0, -0.08));
      } else {
        addBondCylinder(va, vb, null);
      }
    });

    scene.add(molGroup);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dx = 0;
    let dy = 0;
    const onDown = (e: PointerEvent) => {
      dx = e.clientX;
      dy = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - dx, e.clientY - dy) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(molGroup.children, false);
      const hit = hits.find((h) => h.object.userData.atom);
      onSelectAtom(hit ? (hit.object.userData.atom as Atom3D) : null);
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const nw = Math.max(220, container.clientWidth);
      const nh = Math.max(240, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (!state.profile.reducedMotion) {
        molGroup.rotation.y += 0.004;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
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
  }, [molecule, state.profile.reducedMotion, state.profile.theme, onSelectAtom]);

  if (webglError) {
    return (
      <div className="h-[320px] rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] flex items-center justify-center p-4 text-center text-sm text-[var(--text-muted)]">
        Visualisation moléculaire 3D indisponible sur ce navigateur.
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full" />;
}

export function BiochemistryLab({
  initialTab = 'molecules',
  initialMoleculeId = 'glucose',
  initialPathwayId = 'glycolyse',
  compact = false,
}: BiochemistryLabProps) {
  const { recordPathwayCompleted, markExplorerDone } = useProgress();
  const [tab, setTab] = useState<'molecules' | 'pathways' | 'enzymes'>(initialTab);

  // Molecules state
  const [moleculeId, setMoleculeId] = useState(initialMoleculeId);
  const [selectedAtom, setSelectedAtom] = useState<Atom3D | null>(null);
  const molecule = useMemo(() => MOLECULES_3D.find((m) => m.id === moleculeId) ?? MOLECULES_3D[0], [moleculeId]);

  // Pathways state
  const [pathwayId, setPathwayId] = useState<PathwayId>(initialPathwayId);
  const pathway = useMemo(() => METABOLIC_PATHWAYS.find((p) => p.id === pathwayId) ?? METABOLIC_PATHWAYS[0], [pathwayId]);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Mini-game "Assemble la voie"
  const [puzzleActive, setPuzzleActive] = useState(false);
  const [puzzlePool, setPuzzlePool] = useState<string[]>([]);
  const [puzzleOrder, setPuzzleOrder] = useState<string[]>([]);
  const [puzzleResult, setPuzzleResult] = useState<'idle' | 'ok' | 'wrong'>('idle');

  // Enzymology simulator state
  const [vmax, setVmax] = useState(100);
  const [km, setKm] = useState(25);
  const [substrate, setSubstrate] = useState(25);
  const [inhibitor, setInhibitor] = useState<'none' | 'competitive' | 'noncompetitive'>('none');

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % pathway.steps.length);
    }, 2400);
    return () => window.clearInterval(t);
  }, [playing, pathway.steps.length]);

  const cumulativeLedger = useMemo(() => {
    const slice = pathway.steps.slice(0, stepIdx + 1);
    return slice.reduce(
      (acc, st) => ({
        atp: acc.atp + st.atpDelta + (st.gtpDelta ?? 0),
        nadh: acc.nadh + st.nadhDelta,
        fadh2: acc.fadh2 + st.fadh2Delta,
        co2: acc.co2 + st.co2Delta,
      }),
      { atp: 0, nadh: 0, fadh2: 0, co2: 0 }
    );
  }, [pathway, stepIdx]);

  const startPuzzle = () => {
    const names = pathway.steps.map((s) => s.product);
    const shuffled = [...names].sort(() => Math.random() - 0.5);
    setPuzzlePool(shuffled);
    setPuzzleOrder([]);
    setPuzzleResult('idle');
    setPuzzleActive(true);
  };

  const checkPuzzle = () => {
    const target = pathway.steps.map((s) => s.product);
    const ok = target.every((name, idx) => puzzleOrder[idx] === name);
    setPuzzleResult(ok ? 'ok' : 'wrong');
    if (ok) {
      recordPathwayCompleted('bio-metabolisme');
    }
  };

  const effVmax = inhibitor === 'noncompetitive' ? vmax * 0.55 : vmax;
  const effKm = inhibitor === 'competitive' ? km * 2.2 : km;
  const currentV = (effVmax * substrate) / (effKm + substrate);

  const chartPath = (vM: number, kM: number) => {
    const pts: string[] = [];
    for (let s = 0; s <= 120; s += 3) {
      const x = 44 + (s / 120) * 320;
      const v = (vM * s) / (kM + s);
      const y = 185 - (v / 140) * 155;
      pts.push(`${s === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div className="space-y-3">
      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={() => setTab('molecules')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold min-h-[38px] whitespace-nowrap transition-colors ${
            tab === 'molecules' ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface)] border border-[var(--border)]'
          }`}
        >
          <Atom className="w-3.5 h-3.5" /> Molécules 3D
        </button>
        <button
          type="button"
          onClick={() => setTab('pathways')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold min-h-[38px] whitespace-nowrap transition-colors ${
            tab === 'pathways' ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface)] border border-[var(--border)]'
          }`}
        >
          <GitBranch className="w-3.5 h-3.5" /> Voies métaboliques
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('enzymes');
            markExplorerDone('bio-enzymologie', 'biochemistry', 25);
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold min-h-[38px] whitespace-nowrap transition-colors ${
            tab === 'enzymes' ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface)] border border-[var(--border)]'
          }`}
        >
          <Gauge className="w-3.5 h-3.5" /> Simulateur Enzymes
        </button>
      </div>

      {/* TAB 1: MOLECULES 3D */}
      {tab === 'molecules' && (
        <div className="space-y-3">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {MOLECULES_3D.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMoleculeId(m.id);
                  setSelectedAtom(null);
                  markExplorerDone(m.chapterId, 'biochemistry', 25);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] transition-colors ${
                  moleculeId === m.id
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]'
                }`}
              >
                {m.name.split(' (')[0]}
              </button>
            ))}
          </div>

          <div
            className={`relative rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] ${
              compact ? 'h-[310px]' : 'h-[44vh] min-h-[320px] max-h-[460px]'
            }`}
          >
            <MoleculeViewer3D moleculeId={molecule.id} onSelectAtom={setSelectedAtom} />
            <div className="pointer-events-none absolute top-3 left-3 rounded-xl bg-[var(--surface)]/85 backdrop-blur border border-[var(--border)] px-3 py-1.5">
              <div className="text-xs font-bold">{molecule.name}</div>
              <div className="text-[11px] font-mono text-[var(--primary)]">{molecule.formula}</div>
            </div>

            {selectedAtom && (
              <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:w-72 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur p-3 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs">
                    {selectedAtom.label} · {selectedAtom.group}
                  </span>
                  <span
                    className="w-3 h-3 rounded-full border border-slate-400/50"
                    style={{ background: CPK_COLORS[selectedAtom.element].hex }}
                  />
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1">{selectedAtom.groupInfo}</p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
            <p className="text-sm leading-relaxed">{molecule.description}</p>
            <div className="rounded-xl bg-[var(--primary-soft)]/70 px-3 py-2 text-xs">
              <strong className="text-[var(--primary)]">Repère PASS :</strong> {molecule.passTip}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {Object.entries(CPK_COLORS).map(([sym, c]) => (
                <span key={sym} className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <span className="w-2.5 h-2.5 rounded-full border border-slate-400/40" style={{ background: c.hex }} />
                  {c.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: METABOLIC PATHWAYS */}
      {tab === 'pathways' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {METABOLIC_PATHWAYS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPathwayId(p.id);
                    setStepIdx(0);
                    setPlaying(false);
                    setPuzzleActive(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[36px] ${
                    pathwayId === p.id
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--surface)] border border-[var(--border)]'
                  }`}
                >
                  {p.id === 'glycolyse' ? 'Glycolyse' : p.id === 'krebs' ? 'Cycle de Krebs' : 'Chaîne respiratoire'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => (puzzleActive ? setPuzzleActive(false) : startPuzzle())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--warning)] text-white min-h-[36px]"
            >
              <Puzzle className="w-3.5 h-3.5" />
              {puzzleActive ? 'Voir la carte' : 'Assemble la voie'}
            </button>
          </div>

          {!puzzleActive ? (
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">{pathway.title}</h3>
                  <p className="text-xs text-[var(--text-muted)]">{pathway.compartment} · {pathway.subtitle}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    className="p-2 rounded-xl border border-[var(--border)] min-h-[36px] min-w-[36px] flex items-center justify-center"
                    aria-label="Étape précédente"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold min-h-[36px]"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {playing ? 'Pause' : 'Animer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.min(pathway.steps.length - 1, i + 1))}
                    className="p-2 rounded-xl border border-[var(--border)] min-h-[36px] min-w-[36px] flex items-center justify-center"
                    aria-label="Étape suivante"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Energy Ledger */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-[var(--surface-muted)] py-2 px-1">
                  <div className="text-[10px] uppercase font-bold text-[var(--text-muted)]">ATP/GTP</div>
                  <div className="text-sm font-bold text-[var(--primary)]">{cumulativeLedger.atp > 0 ? `+${cumulativeLedger.atp}` : cumulativeLedger.atp}</div>
                </div>
                <div className="rounded-xl bg-[var(--surface-muted)] py-2 px-1">
                  <div className="text-[10px] uppercase font-bold text-[var(--text-muted)]">NADH</div>
                  <div className="text-sm font-bold text-[var(--accent)]">{cumulativeLedger.nadh > 0 ? `+${cumulativeLedger.nadh}` : cumulativeLedger.nadh}</div>
                </div>
                <div className="rounded-xl bg-[var(--surface-muted)] py-2 px-1">
                  <div className="text-[10px] uppercase font-bold text-[var(--text-muted)]">FADH₂</div>
                  <div className="text-sm font-bold text-amber-600 dark:text-amber-400">{cumulativeLedger.fadh2 > 0 ? `+${cumulativeLedger.fadh2}` : cumulativeLedger.fadh2}</div>
                </div>
                <div className="rounded-xl bg-[var(--surface-muted)] py-2 px-1">
                  <div className="text-[10px] uppercase font-bold text-[var(--text-muted)]">CO₂</div>
                  <div className="text-sm font-bold">{cumulativeLedger.co2 > 0 ? `+${cumulativeLedger.co2}` : cumulativeLedger.co2}</div>
                </div>
              </div>

              {/* Interactive Step Timeline */}
              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {pathway.steps.map((st, idx) => {
                  const active = idx === stepIdx;
                  const passed = idx < stepIdx;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setStepIdx(idx);
                        setPlaying(false);
                      }}
                      className={`w-full text-left rounded-2xl border p-3 transition-colors ${
                        active
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)]/50'
                          : passed
                            ? 'border-[var(--border)] bg-[var(--surface-muted)]/60'
                            : 'border-[var(--border)] bg-[var(--surface)] opacity-80'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs sm:text-sm font-bold">
                          {st.order}. {st.substrate} → {st.product}
                        </div>
                        {st.irreversible && (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300">
                            Irréversible
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--primary)] font-semibold mt-0.5">{st.enzyme}</div>
                      {active && (
                        <div className="text-xs text-[var(--text-muted)] mt-1.5 space-y-1">
                          <p>{st.note}</p>
                          {st.regulation && <p className="italic">Régulation : {st.regulation}</p>}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-xs">
                <strong>À retenir :</strong> {pathway.passTip}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm sm:text-base">Assemble la voie : {pathway.title.split(' (')[0]}</h3>
                  <p className="text-xs text-[var(--text-muted)]">Touche les produits dans l’ordre chronologique exact.</p>
                </div>
                <button
                  type="button"
                  onClick={startPuzzle}
                  className="p-2 rounded-xl border border-[var(--border)]"
                  title="Mélanger à nouveau"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Chosen sequence */}
              <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)]/60 p-3 min-h-[76px] flex flex-wrap gap-2">
                {puzzleOrder.length === 0 && (
                  <span className="text-xs text-[var(--text-muted)]">Sélectionne le 1er produit ci-dessous…</span>
                )}
                {puzzleOrder.map((item, idx) => (
                  <button
                    key={`${item}-${idx}`}
                    type="button"
                    onClick={() => {
                      setPuzzleOrder((o) => o.filter((_, i) => i !== idx));
                      setPuzzlePool((p) => [...p, item]);
                      setPuzzleResult('idle');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold"
                  >
                    {idx + 1}. {item}
                  </button>
                ))}
              </div>

              {/* Remaining pool */}
              <div className="flex flex-wrap gap-2">
                {puzzlePool.map((item, idx) => (
                  <button
                    key={`${item}-pool-${idx}`}
                    type="button"
                    onClick={() => {
                      setPuzzlePool((p) => p.filter((_, i) => i !== idx));
                      setPuzzleOrder((o) => [...o, item]);
                      setPuzzleResult('idle');
                    }}
                    className="px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-xs font-semibold min-h-[38px]"
                  >
                    {item}
                  </button>
                ))}
              </div>

              {puzzleOrder.length === pathway.steps.length && (
                <button
                  type="button"
                  onClick={checkPuzzle}
                  className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-white font-semibold text-sm min-h-[44px]"
                >
                  Vérifier l’ordre
                </button>
              )}

              {puzzleResult === 'ok' && (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Parfait ! Tu as reconstruit toute la voie (+45 XP).
                </div>
              )}
              {puzzleResult === 'wrong' && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 p-3 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  Presque ! Certaines étapes ne sont pas dans le bon ordre. Touche une pastille verte pour la déplacer.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MICHAELIS-MENTEN SIMULATOR */}
      {tab === 'enzymes' && (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-base">Cinétique de Michaelis-Menten</h3>
              <p className="text-xs text-[var(--text-muted)]">v = (Vmax × [S]) / (Km + [S])</p>
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'none', label: 'Sans inhibiteur' },
                  { id: 'competitive', label: 'Compétitif' },
                  { id: 'noncompetitive', label: 'Non compétitif' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setInhibitor(opt.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold min-h-[34px] ${
                    inhibitor === opt.id
                      ? 'bg-[var(--primary)] text-white'
                      : 'border border-[var(--border)] bg-[var(--surface-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 385 215" className="w-full max-w-[520px] mx-auto block">
              {/* Grid lines */}
              <line x1="44" y1="185" x2="364" y2="185" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
              <line x1="44" y1="22" x2="44" y2="185" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />

              {/* Vmax dashed line */}
              <line
                x1="44"
                y1={185 - (effVmax / 140) * 155}
                x2="364"
                y2={185 - (effVmax / 140) * 155}
                stroke="#0f766e"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              />
              <text x="49" y={Math.max(18, 180 - (effVmax / 140) * 155)} fontSize="11" fill="#0f766e" fontWeight="600">
                Vmax app = {effVmax.toFixed(0)}
              </text>

              {/* Base curve */}
              <path
                d={chartPath(vmax, km)}
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2"
                strokeDasharray={inhibitor === 'none' ? undefined : '5 4'}
              />
              {/* Effective curve */}
              <path d={chartPath(effVmax, effKm)} fill="none" stroke="#0284c7" strokeWidth="3" />

              {/* Km marker */}
              <line
                x1={44 + (Math.min(120, effKm) / 120) * 320}
                y1="185"
                x2={44 + (Math.min(120, effKm) / 120) * 320}
                y2={185 - (effVmax / 2 / 140) * 155}
                stroke="#ea580c"
                strokeDasharray="3 3"
              />
              <circle
                cx={44 + (Math.min(120, effKm) / 120) * 320}
                cy={185 - (effVmax / 2 / 140) * 155}
                r="4.5"
                fill="#ea580c"
              />

              {/* Current [S] marker */}
              <circle
                cx={44 + (substrate / 120) * 320}
                cy={185 - (currentV / 140) * 155}
                r="6"
                fill="#0f766e"
                stroke="#ffffff"
                strokeWidth="2"
              />

              <text x="200" y="206" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.7">
                Concentration en substrat [S] (mM)
              </text>
              <text
                x="14"
                y="105"
                transform="rotate(-90 14 105)"
                textAnchor="middle"
                fontSize="11"
                fill="currentColor"
                opacity="0.7"
              >
                Vitesse v
              </text>
            </svg>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="text-xs space-y-1">
              <div className="flex justify-between font-medium">
                <span>[S] Substrat</span>
                <span>{substrate} mM</span>
              </div>
              <input type="range" min={1} max={120} value={substrate} onChange={(e) => setSubstrate(Number(e.target.value))} className="w-full" />
            </label>
            <label className="text-xs space-y-1">
              <div className="flex justify-between font-medium">
                <span>Km basal</span>
                <span>{km} mM</span>
              </div>
              <input type="range" min={5} max={70} value={km} onChange={(e) => setKm(Number(e.target.value))} className="w-full" />
            </label>
            <label className="text-xs space-y-1">
              <div className="flex justify-between font-medium">
                <span>Vmax basale</span>
                <span>{vmax}</span>
              </div>
              <input type="range" min={40} max={135} value={vmax} onChange={(e) => setVmax(Number(e.target.value))} className="w-full" />
            </label>
          </div>

          <div className="rounded-xl bg-[var(--primary-soft)]/60 p-3 text-xs flex flex-wrap justify-between gap-2">
            <span>
              <strong>v actuelle :</strong> {currentV.toFixed(1)} · <strong>Km app :</strong> {effKm.toFixed(1)} mM
            </span>
            <span className="text-[var(--primary)] font-semibold">
              {inhibitor === 'none'
                ? 'Cinétique normale hyperbolique'
                : inhibitor === 'competitive'
                  ? 'Compétitif : Vmax inchangée, Km ↑'
                  : 'Non compétitif : Vmax ↓, Km inchangé'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
