import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, Focus, Eye } from 'lucide-react';
import type { AnatomyStructure3D, BodyRegionId } from '../types';
import { ANATOMY_STRUCTURES } from '../data/anatomyStructures3D';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PlateElement {
  id: string;
  box: Box;
  labelPos: [number, number];
}

const FULL_BOX: Box = { x: 0, y: 0, w: 400, h: 460 };

const PLATE_ELEMENTS: Record<BodyRegionId, PlateElement[]> = {
  tete: [
    { id: 'crane', box: { x: 96, y: 24, w: 210, h: 175 }, labelPos: [200, 44] },
    { id: 'mandibule', box: { x: 112, y: 266, w: 176, h: 118 }, labelPos: [200, 368] },
    { id: 'lobe-frontal', box: { x: 108, y: 80, w: 94, h: 98 }, labelPos: [152, 128] },
    { id: 'lobe-parietal', box: { x: 182, y: 66, w: 98, h: 92 }, labelPos: [232, 112] },
    { id: 'lobe-temporal', box: { x: 158, y: 154, w: 104, h: 66 }, labelPos: [210, 188] },
    { id: 'lobe-occipital', box: { x: 246, y: 120, w: 72, h: 86 }, labelPos: [284, 166] },
    { id: 'cervelet', box: { x: 222, y: 198, w: 84, h: 66 }, labelPos: [264, 232] },
    { id: 'tronc-cerebral', box: { x: 182, y: 210, w: 50, h: 110 }, labelPos: [206, 268] },
  ],
  'membre-sup': [
    { id: 'clavicule', box: { x: 86, y: 40, w: 148, h: 36 }, labelPos: [160, 56] },
    { id: 'scapula', box: { x: 64, y: 68, w: 122, h: 124 }, labelPos: [122, 124] },
    { id: 'deltoide', box: { x: 182, y: 54, w: 76, h: 78 }, labelPos: [222, 92] },
    { id: 'humerus', box: { x: 204, y: 78, w: 66, h: 154 }, labelPos: [236, 160] },
    { id: 'biceps', box: { x: 248, y: 108, w: 54, h: 102 }, labelPos: [274, 160] },
    { id: 'radius', box: { x: 246, y: 224, w: 54, h: 126 }, labelPos: [278, 286] },
    { id: 'ulna', box: { x: 202, y: 220, w: 52, h: 132 }, labelPos: [226, 286] },
    { id: 'os-main', box: { x: 216, y: 344, w: 102, h: 102 }, labelPos: [266, 396] },
  ],
  thorax: [
    { id: 'larynx', box: { x: 170, y: 28, w: 60, h: 48 }, labelPos: [200, 50] },
    { id: 'trachee', box: { x: 178, y: 72, w: 44, h: 98 }, labelPos: [200, 120] },
    { id: 'bronches', box: { x: 122, y: 156, w: 156, h: 72 }, labelPos: [200, 190] },
    { id: 'poumon-droit', box: { x: 56, y: 124, w: 120, h: 200 }, labelPos: [112, 224] },
    { id: 'poumon-gauche', box: { x: 224, y: 126, w: 120, h: 196 }, labelPos: [286, 224] },
    { id: 'diaphragme', box: { x: 64, y: 300, w: 272, h: 78 }, labelPos: [200, 342] },
    { id: 'sternum', box: { x: 176, y: 130, w: 48, h: 170 }, labelPos: [200, 212] },
    { id: 'cotes', box: { x: 42, y: 112, w: 316, h: 216 }, labelPos: [84, 152] },
    { id: 'pectoral', box: { x: 76, y: 118, w: 248, h: 96 }, labelPos: [200, 158] },
  ],
  coeur: [
    { id: 'aorte', box: { x: 146, y: 26, w: 110, h: 134 }, labelPos: [200, 68] },
    { id: 'veines-caves', box: { x: 86, y: 58, w: 68, h: 356 }, labelPos: [116, 130] },
    { id: 'tronc-pulmonaire', box: { x: 168, y: 102, w: 146, h: 96 }, labelPos: [242, 138] },
    { id: 'oreillette-droite', box: { x: 100, y: 158, w: 86, h: 98 }, labelPos: [138, 206] },
    { id: 'oreillette-gauche', box: { x: 228, y: 150, w: 84, h: 86 }, labelPos: [272, 192] },
    { id: 'ventricule-droit', box: { x: 120, y: 234, w: 106, h: 136 }, labelPos: [168, 300] },
    { id: 'ventricule-gauche', box: { x: 204, y: 226, w: 114, h: 158 }, labelPos: [262, 306] },
    { id: 'arteres-coronaires', box: { x: 166, y: 210, w: 100, h: 146 }, labelPos: [214, 276] },
    { id: 'valve-tricuspide', box: { x: 132, y: 232, w: 58, h: 42 }, labelPos: [160, 252] },
    { id: 'valve-mitrale', box: { x: 214, y: 226, w: 58, h: 42 }, labelPos: [242, 246] },
    { id: 'valve-aortique', box: { x: 184, y: 182, w: 48, h: 38 }, labelPos: [208, 202] },
  ],
  abdomen: [
    { id: 'oesophage', box: { x: 184, y: 16, w: 34, h: 90 }, labelPos: [200, 56] },
    { id: 'foie', box: { x: 58, y: 78, w: 182, h: 106 }, labelPos: [132, 128] },
    { id: 'vesicule-biliaire', box: { x: 112, y: 156, w: 44, h: 52 }, labelPos: [134, 182] },
    { id: 'estomac', box: { x: 194, y: 98, w: 126, h: 126 }, labelPos: [256, 158] },
    { id: 'rate', box: { x: 294, y: 96, w: 62, h: 86 }, labelPos: [324, 140] },
    { id: 'pancreas', box: { x: 158, y: 192, w: 150, h: 50 }, labelPos: [232, 218] },
    { id: 'rein-droit', box: { x: 74, y: 186, w: 64, h: 90 }, labelPos: [106, 232] },
    { id: 'rein-gauche', box: { x: 262, y: 170, w: 64, h: 90 }, labelPos: [294, 216] },
    { id: 'colon', box: { x: 84, y: 228, w: 232, h: 158 }, labelPos: [108, 300] },
    { id: 'intestin-grele', box: { x: 128, y: 256, w: 146, h: 108 }, labelPos: [200, 308] },
    { id: 'ureteres', box: { x: 132, y: 258, w: 136, h: 130 }, labelPos: [200, 370] },
    { id: 'vessie', box: { x: 162, y: 378, w: 76, h: 62 }, labelPos: [200, 408] },
    { id: 'abdominaux', box: { x: 148, y: 134, w: 104, h: 214 }, labelPos: [200, 240] },
    { id: 'obliques', box: { x: 46, y: 156, w: 308, h: 190 }, labelPos: [68, 250] },
  ],
  dos: [
    { id: 'vertebres-cervicales', box: { x: 152, y: 36, w: 96, h: 90 }, labelPos: [200, 82] },
    { id: 'vertebres-thoraciques', box: { x: 146, y: 122, w: 108, h: 146 }, labelPos: [200, 194] },
    { id: 'vertebres-lombales', box: { x: 140, y: 266, w: 120, h: 96 }, labelPos: [200, 314] },
    { id: 'sacrum', box: { x: 140, y: 360, w: 120, h: 86 }, labelPos: [200, 400] },
    { id: 'moelle-epiniere', box: { x: 174, y: 38, w: 52, h: 274 }, labelPos: [200, 180] },
  ],
  'membre-inf': [
    { id: 'bassin', box: { x: 64, y: 26, w: 272, h: 106 }, labelPos: [200, 74] },
    { id: 'femur', box: { x: 120, y: 98, w: 76, h: 156 }, labelPos: [158, 178] },
    { id: 'quadriceps', box: { x: 192, y: 106, w: 76, h: 132 }, labelPos: [232, 172] },
    { id: 'patella', box: { x: 142, y: 232, w: 52, h: 48 }, labelPos: [168, 256] },
    { id: 'tibia', box: { x: 152, y: 266, w: 48, h: 124 }, labelPos: [176, 330] },
    { id: 'fibula', box: { x: 112, y: 270, w: 40, h: 122 }, labelPos: [130, 330] },
    { id: 'mollets', box: { x: 204, y: 268, w: 66, h: 120 }, labelPos: [236, 326] },
    { id: 'os-pied', box: { x: 108, y: 382, w: 172, h: 66 }, labelPos: [194, 416] },
  ],
};

interface AnatomicalPlateViewerProps {
  regionId: BodyRegionId;
  selectedId: string | null;
  isolateSelected?: boolean;
  hideLabels?: boolean;
  onSelect: (structure: AnatomyStructure3D) => void;
}

export function AnatomicalPlateViewer({
  regionId,
  selectedId,
  isolateSelected = true,
  hideLabels = false,
  onSelect,
}: AnatomicalPlateViewerProps) {
  const [targetBox, setTargetBox] = useState<Box>(FULL_BOX);
  const [viewBox, setViewBox] = useState<Box>(FULL_BOX);
  const [solo, setSolo] = useState<boolean>(isolateSelected);
  const dragRef = useRef<{ active: boolean; x: number; y: number; box: Box; moved: boolean } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewBoxRef = useRef<Box>(FULL_BOX);

  useEffect(() => {
    setSolo(isolateSelected);
  }, [isolateSelected]);

  useEffect(() => {
    viewBoxRef.current = viewBox;
  }, [viewBox]);

  // Reset view when region changes
  useEffect(() => {
    setTargetBox(FULL_BOX);
    setViewBox(FULL_BOX);
  }, [regionId]);

  // Auto dynamic zoom onto selected structure
  useEffect(() => {
    if (!selectedId) {
      setTargetBox(FULL_BOX);
      return;
    }
    const el = (PLATE_ELEMENTS[regionId] ?? []).find((p) => p.id === selectedId);
    if (!el) return;
    const pad = 42;
    const w = Math.min(FULL_BOX.w, Math.max(150, el.box.w + pad * 2));
    const h = Math.min(FULL_BOX.h, Math.max(170, el.box.h + pad * 2));
    const cx = el.box.x + el.box.w / 2;
    const cy = el.box.y + el.box.h / 2;
    setTargetBox({
      x: Math.max(-20, Math.min(FULL_BOX.w - w + 20, cx - w / 2)),
      y: Math.max(-20, Math.min(FULL_BOX.h - h + 20, cy - h / 2)),
      w,
      h,
    });
  }, [selectedId, regionId]);

  // Smooth RAF interpolation for dynamic zoom flight
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const cur = viewBoxRef.current;
      const dx = targetBox.x - cur.x;
      const dy = targetBox.y - cur.y;
      const dw = targetBox.w - cur.w;
      const dh = targetBox.h - cur.h;
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(dw) + Math.abs(dh) < 0.6) {
        setViewBox(targetBox);
        return;
      }
      setViewBox({
        x: cur.x + dx * 0.16,
        y: cur.y + dy * 0.16,
        w: cur.w + dw * 0.16,
        h: cur.h + dh * 0.16,
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [targetBox]);

  const zoomFactor = useMemo(() => FULL_BOX.w / Math.max(80, targetBox.w), [targetBox.w]);

  const adjustZoom = (factor: number) => {
    setTargetBox((prev) => {
      const cx = prev.x + prev.w / 2;
      const cy = prev.y + prev.h / 2;
      const nw = Math.max(110, Math.min(FULL_BOX.w, prev.w / factor));
      const nh = Math.max(126, Math.min(FULL_BOX.h, prev.h / factor));
      return {
        x: Math.max(-30, Math.min(FULL_BOX.w - nw + 30, cx - nw / 2)),
        y: Math.max(-30, Math.min(FULL_BOX.h - nh + 30, cy - nh / 2)),
        w: nw,
        h: nh,
      };
    });
  };

  const handleTapId = (id: string) => {
    if (dragRef.current?.moved) return;
    const st = ANATOMY_STRUCTURES.find((s) => s.id === id);
    if (st) onSelect(st);
  };

  const getOpacity = (id: string) => {
    if (!selectedId) return 1;
    if (id === selectedId) return 1;
    return solo ? 0.14 : 0.42;
  };

  const getGlow = (id: string) => (selectedId === id ? 'url(#selectedGlow)' : undefined);

  const selectedMeta = useMemo(
    () => ANATOMY_STRUCTURES.find((s) => s.id === selectedId) ?? null,
    [selectedId]
  );
  const selectedEl = useMemo(
    () => (PLATE_ELEMENTS[regionId] ?? []).find((p) => p.id === selectedId) ?? null,
    [regionId, selectedId]
  );

  return (
    <div className="relative rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] select-none">
      {/* Top Floating Zoom Bar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-[var(--surface)]/92 backdrop-blur border border-[var(--border)] px-1.5 py-1 shadow-sm">
          <button
            type="button"
            onClick={() => adjustZoom(0.75)}
            className="p-1.5 rounded-full hover:bg-[var(--surface-muted)]"
            aria-label="Dézoomer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-bold px-1.5 tabular-nums">{zoomFactor.toFixed(1)}×</span>
          <button
            type="button"
            onClick={() => adjustZoom(1.35)}
            className="p-1.5 rounded-full hover:bg-[var(--surface-muted)]"
            aria-label="Zoomer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setTargetBox(FULL_BOX)}
            className="p-1.5 rounded-full hover:bg-[var(--surface-muted)]"
            aria-label="Réinitialiser le zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSolo((s) => !s)}
          className={`pointer-events-auto inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold border shadow-sm backdrop-blur ${
            solo
              ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
              : 'bg-[var(--surface)]/92 border-[var(--border)] text-[var(--text)]'
          }`}
        >
          {solo ? <Focus className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {solo ? 'Isolé' : 'Contexte'}
        </button>
      </div>

      {/* Interactive Shaded Medical Illustration SVG */}
      <svg
        ref={svgRef}
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
        className="w-full h-[390px] sm:h-[440px] block touch-none cursor-grab active:cursor-grabbing"
        onWheel={(e) => {
          e.preventDefault();
          adjustZoom(e.deltaY < 0 ? 1.18 : 0.85);
        }}
        onPointerDown={(e) => {
          dragRef.current = { active: true, x: e.clientX, y: e.clientY, box: targetBox, moved: false };
        }}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d?.active || !svgRef.current) return;
          const dist = Math.hypot(e.clientX - d.x, e.clientY - d.y);
          if (dist > 5) d.moved = true;
          if (!d.moved) return;
          const rect = svgRef.current.getBoundingClientRect();
          const sx = d.box.w / Math.max(1, rect.width);
          const sy = d.box.h / Math.max(1, rect.height);
          setTargetBox({
            ...d.box,
            x: Math.max(-40, Math.min(FULL_BOX.w - d.box.w + 40, d.box.x - (e.clientX - d.x) * sx)),
            y: Math.max(-40, Math.min(FULL_BOX.h - d.box.h + 40, d.box.y - (e.clientY - d.y) * sy)),
          });
        }}
        onPointerUp={() => {
          if (dragRef.current) dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          if (dragRef.current) dragRef.current.active = false;
        }}
      >
        <defs>
          <radialGradient id="plateBg" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#dce7f0" stopOpacity="0.9" />
          </radialGradient>
          <linearGradient id="boneGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#cbbca4" />
            <stop offset="32%" stopColor="#f7f1e3" />
            <stop offset="68%" stopColor="#ebe1cc" />
            <stop offset="100%" stopColor="#bda98d" />
          </linearGradient>
          <linearGradient id="muscleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d05c64" />
            <stop offset="50%" stopColor="#a72d39" />
            <stop offset="100%" stopColor="#6e1924" />
          </linearGradient>
          <radialGradient id="heartGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#e24b55" />
            <stop offset="55%" stopColor="#a81d2c" />
            <stop offset="100%" stopColor="#5e0d18" />
          </radialGradient>
          <radialGradient id="heartRvGrad" cx="40%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#d44558" />
            <stop offset="65%" stopColor="#942032" />
            <stop offset="100%" stopColor="#56111d" />
          </radialGradient>
          <linearGradient id="arteryGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#991b1b" />
            <stop offset="40%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
          <linearGradient id="veinGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="40%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
          <radialGradient id="lungGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#eab3b7" />
            <stop offset="55%" stopColor="#c47e88" />
            <stop offset="100%" stopColor="#854b58" />
          </radialGradient>
          <radialGradient id="liverGrad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#b14a3b" />
            <stop offset="60%" stopColor="#7c2820" />
            <stop offset="100%" stopColor="#46130e" />
          </radialGradient>
          <radialGradient id="stomachGrad" cx="38%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#f0a28f" />
            <stop offset="58%" stopColor="#c96b59" />
            <stop offset="100%" stopColor="#82382c" />
          </radialGradient>
          <radialGradient id="brainGrad" cx="38%" cy="28%" r="75%">
            <stop offset="0%" stopColor="#f3cec2" />
            <stop offset="60%" stopColor="#d89d8e" />
            <stop offset="100%" stopColor="#9a5c50" />
          </radialGradient>
          <radialGradient id="kidneyGrad" cx="38%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#b64c4d" />
            <stop offset="65%" stopColor="#7a252a" />
            <stop offset="100%" stopColor="#481014" />
          </radialGradient>
          <linearGradient id="colonGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#e3a48b" />
            <stop offset="55%" stopColor="#c27a61" />
            <stop offset="100%" stopColor="#8e4e3a" />
          </linearGradient>
          <linearGradient id="gbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7ab855" />
            <stop offset="100%" stopColor="#386420" />
          </linearGradient>
          <filter id="organShadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#0f172a" floodOpacity="0.24" />
          </filter>
          <filter id="selectedGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#0f766e" floodOpacity="0.85" />
          </filter>
        </defs>

        <rect width="400" height="460" fill="url(#plateBg)" />

        {/* ======= TÊTE & ENCÉPHALE ======= */}
        {regionId === 'tete' && (
          <g filter="url(#organShadow)">
            <g opacity={getOpacity('crane')} filter={getGlow('crane')} onClick={() => handleTapId('crane')} className="cursor-pointer">
              <path d="M92 204 C78 122 126 42 206 38 C288 36 332 110 314 198 C306 238 286 266 254 274 L124 266 C100 248 94 228 92 204Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2.5" />
              <ellipse cx="146" cy="196" rx="22" ry="18" fill="#5b4d3e" opacity="0.28" />
            </g>
            <g opacity={getOpacity('mandibule')} filter={getGlow('mandibule')} onClick={() => handleTapId('mandibule')} className="cursor-pointer">
              <path d="M128 272 C126 320 144 358 188 368 L228 362 C258 346 270 306 268 270 L244 270 C242 302 232 324 202 332 C170 336 154 316 152 274Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2.5" />
              <path d="M148 278 Q198 292 246 278" stroke="#f8fafc" strokeWidth="6" strokeLinecap="round" fill="none" />
            </g>
            <g opacity={getOpacity('lobe-frontal')} filter={getGlow('lobe-frontal')} onClick={() => handleTapId('lobe-frontal')} className="cursor-pointer">
              <path d="M108 176 C106 118 142 78 196 74 L204 166 C168 164 134 176 108 176Z" fill="url(#brainGrad)" stroke="#7a3e34" strokeWidth="2" />
              <path d="M126 142 Q150 116 178 128 M120 112 Q148 88 184 96 M140 162 Q166 144 192 152" stroke="#7a3e34" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.7" />
            </g>
            <g opacity={getOpacity('lobe-parietal')} filter={getGlow('lobe-parietal')} onClick={() => handleTapId('lobe-parietal')} className="cursor-pointer">
              <path d="M196 74 C236 68 268 88 282 122 L248 160 L204 166Z" fill="url(#brainGrad)" stroke="#7a3e34" strokeWidth="2" />
              <path d="M208 98 Q236 90 258 106 M212 128 Q238 118 256 134 M222 148 Q242 142 252 152" stroke="#7a3e34" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.7" />
            </g>
            <g opacity={getOpacity('lobe-temporal')} filter={getGlow('lobe-temporal')} onClick={() => handleTapId('lobe-temporal')} className="cursor-pointer">
              <path d="M158 172 C180 162 222 158 254 164 C264 188 242 214 202 214 C172 214 152 194 158 172Z" fill="url(#brainGrad)" stroke="#7a3e34" strokeWidth="2" />
              <path d="M170 186 Q204 178 240 186 M178 202 Q206 196 232 202" stroke="#7a3e34" strokeWidth="2" fill="none" opacity="0.72" />
            </g>
            <g opacity={getOpacity('lobe-occipital')} filter={getGlow('lobe-occipital')} onClick={() => handleTapId('lobe-occipital')} className="cursor-pointer">
              <path d="M282 122 C310 144 316 176 298 204 L250 202 L248 160Z" fill="url(#brainGrad)" stroke="#7a3e34" strokeWidth="2" />
              <path d="M266 152 Q288 158 298 176 M260 180 Q282 184 292 196" stroke="#7a3e34" strokeWidth="2" fill="none" opacity="0.72" />
            </g>
            <g opacity={getOpacity('cervelet')} filter={getGlow('cervelet')} onClick={() => handleTapId('cervelet')} className="cursor-pointer">
              <ellipse cx="262" cy="232" rx="40" ry="29" fill="#c79578" stroke="#6f3f2c" strokeWidth="2" />
              <path d="M228 220 Q262 214 296 220 M226 232 Q262 226 298 232 M230 244 Q262 238 294 244" stroke="#6f3f2c" strokeWidth="1.8" fill="none" />
            </g>
            <g opacity={getOpacity('tronc-cerebral')} filter={getGlow('tronc-cerebral')} onClick={() => handleTapId('tronc-cerebral')} className="cursor-pointer">
              <path d="M192 212 C182 228 182 246 192 260 L194 312 L218 312 L222 256 C230 242 228 224 218 212Z" fill="#e5d5bf" stroke="#8a7459" strokeWidth="2" />
            </g>
          </g>
        )}

        {/* ======= ÉPAULE, BRAS & MAIN ======= */}
        {regionId === 'membre-sup' && (
          <g filter="url(#organShadow)">
            <g opacity={getOpacity('scapula')} filter={getGlow('scapula')} onClick={() => handleTapId('scapula')} className="cursor-pointer">
              <path d="M84 82 L182 92 L126 192 Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2.4" />
              <path d="M88 106 L186 92" stroke="#b5a389" strokeWidth="8" strokeLinecap="round" />
            </g>
            <g opacity={getOpacity('clavicule')} filter={getGlow('clavicule')} onClick={() => handleTapId('clavicule')} className="cursor-pointer">
              <path d="M90 62 C136 42 178 68 218 64" stroke="url(#boneGrad)" strokeWidth="14" strokeLinecap="round" fill="none" />
              <path d="M90 62 C136 42 178 68 218 64" stroke="#8c7a62" strokeWidth="2" strokeLinecap="round" fill="none" />
            </g>
            <g opacity={getOpacity('deltoide')} filter={getGlow('deltoide')} onClick={() => handleTapId('deltoide')} className="cursor-pointer">
              <path d="M190 66 C234 54 260 88 242 128 C218 118 202 104 190 66Z" fill="url(#muscleGrad)" stroke="#5c161e" strokeWidth="1.8" opacity="0.88" />
            </g>
            <g opacity={getOpacity('humerus')} filter={getGlow('humerus')} onClick={() => handleTapId('humerus')} className="cursor-pointer">
              <circle cx="222" cy="94" r="18" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
              <path d="M214 106 L232 106 L248 216 L220 218 Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
              <ellipse cx="234" cy="222" rx="22" ry="12" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('biceps')} filter={getGlow('biceps')} onClick={() => handleTapId('biceps')} className="cursor-pointer">
              <path d="M250 112 C286 128 292 178 264 208 C246 184 246 138 250 112Z" fill="url(#muscleGrad)" stroke="#5c161e" strokeWidth="1.8" opacity="0.92" />
            </g>
            <g opacity={getOpacity('radius')} filter={getGlow('radius')} onClick={() => handleTapId('radius')} className="cursor-pointer">
              <path d="M252 232 L266 232 L284 348 L262 350 Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
              <ellipse cx="259" cy="232" rx="10" ry="6" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="1.8" />
            </g>
            <g opacity={getOpacity('ulna')} filter={getGlow('ulna')} onClick={() => handleTapId('ulna')} className="cursor-pointer">
              <path d="M216 226 L238 226 L244 348 L228 348 Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
              <circle cx="226" cy="222" r="12" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="1.8" />
            </g>
            <g opacity={getOpacity('os-main')} filter={getGlow('os-main')} onClick={() => handleTapId('os-main')} className="cursor-pointer">
              <rect x="230" y="352" width="54" height="22" rx="10" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
              <path d="M234 374 L224 422 M248 374 L248 438 M264 374 L268 434 M278 374 L288 424 M284 364 L312 384" stroke="url(#boneGrad)" strokeWidth="10" strokeLinecap="round" />
              <path d="M234 374 L224 422 M248 374 L248 438 M264 374 L268 434 M278 374 L288 424 M284 364 L312 384" stroke="#8c7a62" strokeWidth="1.5" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* ======= THORAX & POUMONS ======= */}
        {regionId === 'thorax' && (
          <g filter="url(#organShadow)">
            <g opacity={getOpacity('larynx')} filter={getGlow('larynx')} onClick={() => handleTapId('larynx')} className="cursor-pointer">
              <rect x="176" y="34" width="48" height="36" rx="12" fill="#b8ced9" stroke="#64748b" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('trachee')} filter={getGlow('trachee')} onClick={() => handleTapId('trachee')} className="cursor-pointer">
              <rect x="184" y="72" width="32" height="92" rx="6" fill="#d9969c" stroke="#7d4a52" strokeWidth="1.8" />
              {[84, 98, 112, 126, 140, 154].map((ry) => (
                <path key={ry} d={`M184 ${ry} Q200 ${ry + 5} 216 ${ry}`} stroke="#dce8ee" strokeWidth="5" fill="none" />
              ))}
            </g>
            <g opacity={getOpacity('bronches')} filter={getGlow('bronches')} onClick={() => handleTapId('bronches')} className="cursor-pointer">
              <path d="M196 160 L132 214 M204 160 L268 214 M156 194 L142 232 M246 194 L256 232" stroke="#d9969c" strokeWidth="14" strokeLinecap="round" fill="none" />
            </g>
            <g opacity={getOpacity('poumon-droit')} filter={getGlow('poumon-droit')} onClick={() => handleTapId('poumon-droit')} className="cursor-pointer">
              <path d="M168 140 C128 126 78 176 66 266 C60 302 88 318 158 308 Z" fill="url(#lungGrad)" stroke="#74404d" strokeWidth="2.2" />
              <path d="M72 252 Q122 224 166 206 M82 210 Q124 212 166 206" stroke="#643340" strokeWidth="2.2" fill="none" />
            </g>
            <g opacity={getOpacity('poumon-gauche')} filter={getGlow('poumon-gauche')} onClick={() => handleTapId('poumon-gauche')} className="cursor-pointer">
              <path d="M232 140 C274 128 324 176 334 266 C340 304 306 318 246 306 C238 286 226 268 232 246 Z" fill="url(#lungGrad)" stroke="#74404d" strokeWidth="2.2" />
              <path d="M326 246 Q278 218 236 198" stroke="#643340" strokeWidth="2.2" fill="none" />
            </g>
            <g opacity={getOpacity('diaphragme')} filter={getGlow('diaphragme')} onClick={() => handleTapId('diaphragme')} className="cursor-pointer">
              <path d="M64 334 Q130 292 200 320 Q270 292 336 334 Q270 368 200 348 Q130 368 64 334Z" fill="url(#muscleGrad)" stroke="#5c161e" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('cotes')} filter={getGlow('cotes')} onClick={() => handleTapId('cotes')} className="cursor-pointer">
              {[136, 166, 196, 226, 256, 286].map((y, idx) => (
                <g key={y} opacity="0.58">
                  <path d={`M184 ${y} C120 ${y - 8} 60 ${y + 10} 52 ${y + 22}`} stroke="url(#boneGrad)" strokeWidth={idx < 4 ? 10 : 8} fill="none" strokeLinecap="round" />
                  <path d={`M216 ${y} C280 ${y - 8} 340 ${y + 10} 348 ${y + 22}`} stroke="url(#boneGrad)" strokeWidth={idx < 4 ? 10 : 8} fill="none" strokeLinecap="round" />
                </g>
              ))}
            </g>
            <g opacity={getOpacity('sternum')} filter={getGlow('sternum')} onClick={() => handleTapId('sternum')} className="cursor-pointer">
              <path d="M180 132 L220 132 L212 164 L210 278 L200 298 L190 278 L188 164 Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" opacity="0.92" />
            </g>
            <g opacity={getOpacity('pectoral')} filter={getGlow('pectoral')} onClick={() => handleTapId('pectoral')} className="cursor-pointer">
              <path d="M196 136 L94 128 C78 164 88 206 188 204 Z" fill="url(#muscleGrad)" opacity="0.34" stroke="#7f1d1d" strokeWidth="1.5" />
              <path d="M204 136 L306 128 C322 164 312 206 212 204 Z" fill="url(#muscleGrad)" opacity="0.34" stroke="#7f1d1d" strokeWidth="1.5" />
            </g>
          </g>
        )}

        {/* ======= CŒUR & GROS VAISSEAUX ======= */}
        {regionId === 'coeur' && (
          <g filter="url(#organShadow)">
            <g opacity={getOpacity('veines-caves')} filter={getGlow('veines-caves')} onClick={() => handleTapId('veines-caves')} className="cursor-pointer">
              <rect x="96" y="64" width="38" height="122" rx="14" fill="url(#veinGrad)" stroke="#1e3a8a" strokeWidth="2" />
              <rect x="102" y="294" width="38" height="114" rx="14" fill="url(#veinGrad)" stroke="#1e3a8a" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('aorte')} filter={getGlow('aorte')} onClick={() => handleTapId('aorte')} className="cursor-pointer">
              <path d="M198 168 L198 92 C198 54 248 54 248 96 L248 152" stroke="url(#arteryGrad)" strokeWidth="30" fill="none" strokeLinecap="round" />
              <path d="M190 66 L176 28 M212 58 L212 20 M234 62 L254 26" stroke="url(#arteryGrad)" strokeWidth="14" strokeLinecap="round" />
            </g>
            <g opacity={getOpacity('tronc-pulmonaire')} filter={getGlow('tronc-pulmonaire')} onClick={() => handleTapId('tronc-pulmonaire')} className="cursor-pointer">
              <path d="M192 214 L208 136 L298 132 M208 136 L138 136" stroke="url(#veinGrad)" strokeWidth="24" strokeLinecap="round" fill="none" />
            </g>
            <g opacity={getOpacity('oreillette-droite')} filter={getGlow('oreillette-droite')} onClick={() => handleTapId('oreillette-droite')} className="cursor-pointer">
              <ellipse cx="140" cy="206" rx="44" ry="48" fill="url(#heartRvGrad)" stroke="#4c0d18" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('oreillette-gauche')} filter={getGlow('oreillette-gauche')} onClick={() => handleTapId('oreillette-gauche')} className="cursor-pointer">
              <ellipse cx="268" cy="196" rx="40" ry="38" fill="url(#heartGrad)" stroke="#4c0d18" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('ventricule-droit')} filter={getGlow('ventricule-droit')} onClick={() => handleTapId('ventricule-droit')} className="cursor-pointer">
              <path d="M118 240 L214 236 L222 364 C166 362 126 324 118 240Z" fill="url(#heartRvGrad)" stroke="#4c0d18" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('ventricule-gauche')} filter={getGlow('ventricule-gauche')} onClick={() => handleTapId('ventricule-gauche')} className="cursor-pointer">
              <path d="M214 234 L302 228 C312 316 286 382 230 388 C222 346 218 294 214 234Z" fill="url(#heartGrad)" stroke="#4c0d18" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('valve-tricuspide')} filter={getGlow('valve-tricuspide')} onClick={() => handleTapId('valve-tricuspide')} className="cursor-pointer">
              <path d="M136 244 L152 268 L166 246 L180 266" stroke="#f5efe6" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </g>
            <g opacity={getOpacity('valve-mitrale')} filter={getGlow('valve-mitrale')} onClick={() => handleTapId('valve-mitrale')} className="cursor-pointer">
              <path d="M222 240 L242 268 L262 238" stroke="#f5efe6" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </g>
            <g opacity={getOpacity('valve-aortique')} filter={getGlow('valve-aortique')} onClick={() => handleTapId('valve-aortique')} className="cursor-pointer">
              <circle cx="206" cy="200" r="14" fill="#f5efe6" stroke="#991b1b" strokeWidth="3" />
            </g>
            <g opacity={getOpacity('arteres-coronaires')} filter={getGlow('arteres-coronaires')} onClick={() => handleTapId('arteres-coronaires')} className="cursor-pointer">
              <path d="M206 214 C216 254 220 302 228 358 M218 274 L268 300 M198 228 C166 242 152 276 154 310" stroke="#ef4444" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            </g>
          </g>
        )}

        {/* ======= ABDOMEN & REINS (TOUS SÉPARÉS !) ======= */}
        {regionId === 'abdomen' && (
          <g filter="url(#organShadow)">
            <g opacity={getOpacity('oesophage')} filter={getGlow('oesophage')} onClick={() => handleTapId('oesophage')} className="cursor-pointer">
              <rect x="190" y="18" width="22" height="86" rx="10" fill="#c76e60" stroke="#78352c" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('rein-droit')} filter={getGlow('rein-droit')} onClick={() => handleTapId('rein-droit')} className="cursor-pointer">
              <ellipse cx="106" cy="232" rx="26" ry="42" fill="url(#kidneyGrad)" stroke="#481014" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('rein-gauche')} filter={getGlow('rein-gauche')} onClick={() => handleTapId('rein-gauche')} className="cursor-pointer">
              <ellipse cx="294" cy="216" rx="26" ry="42" fill="url(#kidneyGrad)" stroke="#481014" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('ureteres')} filter={getGlow('ureteres')} onClick={() => handleTapId('ureteres')} className="cursor-pointer">
              <path d="M126 246 Q158 318 184 388 M274 232 Q242 314 216 388" stroke="#e4b698" strokeWidth="6" strokeLinecap="round" fill="none" />
            </g>
            <g opacity={getOpacity('rate')} filter={getGlow('rate')} onClick={() => handleTapId('rate')} className="cursor-pointer">
              <ellipse cx="326" cy="142" rx="24" ry="38" fill="#6b2b4a" stroke="#3f1428" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('pancreas')} filter={getGlow('pancreas')} onClick={() => handleTapId('pancreas')} className="cursor-pointer">
              <path d="M168 214 C216 218 262 212 302 198 C306 214 294 228 272 228 L166 238 Z" fill="#dfae74" stroke="#8a6235" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('foie')} filter={getGlow('foie')} onClick={() => handleTapId('foie')} className="cursor-pointer">
              <path d="M68 158 C62 94 128 74 232 96 C214 142 152 178 68 158Z" fill="url(#liverGrad)" stroke="#46130e" strokeWidth="2.2" />
              <path d="M162 88 L156 156" stroke="#e8d7c6" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
            </g>
            <g opacity={getOpacity('vesicule-biliaire')} filter={getGlow('vesicule-biliaire')} onClick={() => handleTapId('vesicule-biliaire')} className="cursor-pointer">
              <path d="M128 164 C118 176 116 196 130 202 C146 204 148 184 140 164Z" fill="url(#gbGrad)" stroke="#244512" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('estomac')} filter={getGlow('estomac')} onClick={() => handleTapId('estomac')} className="cursor-pointer">
              <path d="M210 104 C252 88 308 118 308 164 C308 210 248 228 202 192 C232 184 248 156 210 104Z" fill="url(#stomachGrad)" stroke="#7a3226" strokeWidth="2.2" />
            </g>
            <g opacity={getOpacity('colon')} filter={getGlow('colon')} onClick={() => handleTapId('colon')} className="cursor-pointer">
              <path d="M98 352 L98 258 C98 232 302 232 302 260 L302 348 C302 372 224 374 202 374" stroke="url(#colonGrad)" strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <path d="M98 352 L98 258 C98 232 302 232 302 260 L302 348 C302 372 224 374 202 374" stroke="#8e4e3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="16 8" />
            </g>
            <g opacity={getOpacity('intestin-grele')} filter={getGlow('intestin-grele')} onClick={() => handleTapId('intestin-grele')} className="cursor-pointer">
              <path d="M136 270 C186 254 218 286 264 274 C274 294 134 300 138 318 C142 336 266 324 260 342 C254 358 148 350 144 358" stroke="#e4a490" strokeWidth="18" strokeLinecap="round" fill="none" />
            </g>
            <g opacity={getOpacity('vessie')} filter={getGlow('vessie')} onClick={() => handleTapId('vessie')} className="cursor-pointer">
              <ellipse cx="200" cy="408" rx="34" ry="26" fill="#d38275" stroke="#7d3b32" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('abdominaux')} filter={getGlow('abdominaux')} onClick={() => handleTapId('abdominaux')} className="cursor-pointer">
              <rect x="160" y="148" width="34" height="190" rx="14" fill="url(#muscleGrad)" opacity="0.20" />
              <rect x="206" y="148" width="34" height="190" rx="14" fill="url(#muscleGrad)" opacity="0.20" />
            </g>
            <g opacity={getOpacity('obliques')} filter={getGlow('obliques')} onClick={() => handleTapId('obliques')} className="cursor-pointer">
              <path d="M56 170 L98 182 L94 334 L58 316 Z M344 170 L302 182 L306 334 L342 316 Z" fill="url(#muscleGrad)" opacity="0.22" />
            </g>
          </g>
        )}

        {/* ======= DOS & COLONNE VERTÉBRALE ======= */}
        {regionId === 'dos' && (
          <g filter="url(#organShadow)">
            <g opacity={getOpacity('vertebres-cervicales')} filter={getGlow('vertebres-cervicales')} onClick={() => handleTapId('vertebres-cervicales')} className="cursor-pointer">
              {[42, 54, 66, 78, 90, 102, 114].map((y) => (
                <rect key={y} x="168" y={y} width="64" height="9" rx="4" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="1.4" />
              ))}
            </g>
            <g opacity={getOpacity('vertebres-thoraciques')} filter={getGlow('vertebres-thoraciques')} onClick={() => handleTapId('vertebres-thoraciques')} className="cursor-pointer">
              {Array.from({ length: 12 }, (_, i) => 128 + i * 11.5).map((y) => (
                <rect key={y} x="158" y={y} width="84" height="9.5" rx="4" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="1.4" />
              ))}
            </g>
            <g opacity={getOpacity('vertebres-lombales')} filter={getGlow('vertebres-lombales')} onClick={() => handleTapId('vertebres-lombales')} className="cursor-pointer">
              {[270, 288, 306, 324, 342].map((y) => (
                <rect key={y} x="148" y={y} width="104" height="14" rx="6" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="1.8" />
              ))}
            </g>
            <g opacity={getOpacity('sacrum')} filter={getGlow('sacrum')} onClick={() => handleTapId('sacrum')} className="cursor-pointer">
              <path d="M148 364 L252 364 L214 434 L186 434 Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
              <circle cx="182" cy="386" r="4" fill="#5b4d3e" />
              <circle cx="218" cy="386" r="4" fill="#5b4d3e" />
              <circle cx="188" cy="404" r="3.5" fill="#5b4d3e" />
              <circle cx="212" cy="404" r="3.5" fill="#5b4d3e" />
            </g>
            <g opacity={getOpacity('moelle-epiniere')} filter={getGlow('moelle-epiniere')} onClick={() => handleTapId('moelle-epiniere')} className="cursor-pointer">
              <rect x="193" y="42" width="14" height="252" rx="7" fill="#eccf7e" stroke="#a6842c" strokeWidth="1.8" />
              <path d="M200 294 L184 352 M200 294 L200 356 M200 294 L216 352" stroke="#eccf7e" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* ======= BASSIN, JAMBE & PIED ======= */}
        {regionId === 'membre-inf' && (
          <g filter="url(#organShadow)">
            <g opacity={getOpacity('bassin')} filter={getGlow('bassin')} onClick={() => handleTapId('bassin')} className="cursor-pointer">
              <path d="M74 64 C90 22 168 30 200 72 C232 30 310 22 326 64 C320 110 264 134 200 118 C136 134 80 110 74 64Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2.4" />
            </g>
            <g opacity={getOpacity('femur')} filter={getGlow('femur')} onClick={() => handleTapId('femur')} className="cursor-pointer">
              <circle cx="144" cy="108" r="17" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
              <path d="M144 108 L174 126 L180 238 L152 242 L152 128 Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
              <ellipse cx="166" cy="240" rx="24" ry="12" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('quadriceps')} filter={getGlow('quadriceps')} onClick={() => handleTapId('quadriceps')} className="cursor-pointer">
              <path d="M202 114 C252 124 268 188 232 232 C198 214 192 152 202 114Z" fill="url(#muscleGrad)" stroke="#5c161e" strokeWidth="1.8" opacity="0.92" />
            </g>
            <g opacity={getOpacity('patella')} filter={getGlow('patella')} onClick={() => handleTapId('patella')} className="cursor-pointer">
              <ellipse cx="168" cy="256" rx="18" ry="18" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2.2" />
            </g>
            <g opacity={getOpacity('tibia')} filter={getGlow('tibia')} onClick={() => handleTapId('tibia')} className="cursor-pointer">
              <path d="M158 272 L192 272 L182 384 L164 384 Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('fibula')} filter={getGlow('fibula')} onClick={() => handleTapId('fibula')} className="cursor-pointer">
              <path d="M128 278 L142 278 L138 390 L124 390 Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
            </g>
            <g opacity={getOpacity('mollets')} filter={getGlow('mollets')} onClick={() => handleTapId('mollets')} className="cursor-pointer">
              <path d="M214 274 C258 286 266 342 236 378 C210 360 206 308 214 274Z" fill="url(#muscleGrad)" stroke="#5c161e" strokeWidth="1.8" opacity="0.92" />
            </g>
            <g opacity={getOpacity('os-pied')} filter={getGlow('os-pied')} onClick={() => handleTapId('os-pied')} className="cursor-pointer">
              <path d="M122 396 C168 386 236 402 272 426 L264 438 L120 434 Z" fill="url(#boneGrad)" stroke="#8c7a62" strokeWidth="2" />
            </g>
          </g>
        )}

        {/* Crisp anatomical callout pin when inspecting (hidden during visual quiz) */}
        {!hideLabels && selectedMeta && selectedEl && (
          <g pointerEvents="none">
            <circle cx={selectedEl.labelPos[0]} cy={selectedEl.labelPos[1]} r="5" fill="#0f766e" stroke="#ffffff" strokeWidth="2" />
            <rect
              x={Math.max(8, Math.min(FULL_BOX.w - 154, selectedEl.labelPos[0] - 72))}
              y={Math.max(8, selectedEl.labelPos[1] - 32)}
              width="144"
              height="24"
              rx="12"
              fill="#0f172a"
              fillOpacity="0.88"
            />
            <text
              x={Math.max(80, Math.min(FULL_BOX.w - 82, selectedEl.labelPos[0]))}
              y={Math.max(24, selectedEl.labelPos[1] - 16)}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#ffffff"
            >
              {selectedMeta.name.split(' (')[0]}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
