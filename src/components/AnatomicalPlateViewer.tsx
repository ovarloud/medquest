import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Eye, Focus, Layers, Minus, Plus, RotateCcw, Tag } from 'lucide-react';
import { ANATOMY_STRUCTURES } from '../data/anatomyStructures3D';
import {
  getHotspotsForPlate,
  getPlateViewsForRegion,
  getPlateKeyForStructure,
  type HotspotShape,
  type PlateHotspot,
  type PlateKey,
} from '../data/plateHotspots';
import type { AnatomyStructure3D, BodyRegionId } from '../types';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const FULL_BOX: Box = { x: 0, y: 0, w: 1000, h: 1333 };

function shapeArea(shape: HotspotShape): number {
  if (shape.kind === 'ellipse') return Math.PI * shape.rx * shape.ry;
  const pts = shape.points;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

function hotspotArea(h: PlateHotspot): number {
  return h.shapes.reduce((acc, s) => acc + shapeArea(s), 0);
}

function renderShapeEl(
  shape: HotspotShape,
  key: string,
  props: React.SVGProps<SVGEllipseElement & SVGPolygonElement>
) {
  if (shape.kind === 'ellipse') {
    const transform = shape.rotation
      ? `rotate(${shape.rotation} ${shape.cx} ${shape.cy})`
      : undefined;
    return (
      <ellipse
        key={key}
        cx={shape.cx}
        cy={shape.cy}
        rx={shape.rx}
        ry={shape.ry}
        transform={transform}
        {...props}
      />
    );
  }
  const pts = shape.points.map(([x, y]) => `${x},${y}`).join(' ');
  return <polygon key={key} points={pts} {...props} />;
}

function clampBox(b: Box): Box {
  const w = Math.max(260, Math.min(FULL_BOX.w, b.w));
  const h = Math.max(346, Math.min(FULL_BOX.h, b.h));
  return {
    x: Math.max(-60, Math.min(FULL_BOX.w - w + 60, b.x)),
    y: Math.max(-60, Math.min(FULL_BOX.h - h + 60, b.y)),
    w,
    h,
  };
}

interface AnatomicalPlateViewerProps {
  regionId: BodyRegionId;
  selectedId: string | null;
  wrongTapId?: string | null;
  activePlaneHintId?: string | null;
  isolateSelected?: boolean;
  hideLabels?: boolean;
  showTargetPins?: boolean;
  showAllLabelsDefault?: boolean;
  onSelect: (structure: AnatomyStructure3D) => void;
}

export function AnatomicalPlateViewer({
  regionId,
  selectedId,
  wrongTapId = null,
  activePlaneHintId = null,
  isolateSelected = true,
  hideLabels = false,
  showTargetPins = false,
  showAllLabelsDefault = false,
  onSelect,
}: AnatomicalPlateViewerProps) {
  const maskUid = useId().replace(/:/g, '');
  const views = useMemo(() => getPlateViewsForRegion(regionId), [regionId]);
  const [activePlateKey, setActivePlateKey] = useState<PlateKey>(views[0].key);
  const [targetBox, setTargetBox] = useState<Box>(FULL_BOX);
  const [viewBox, setViewBox] = useState<Box>(FULL_BOX);
  const [solo, setSolo] = useState<boolean>(isolateSelected);
  const [showAllLabels, setShowAllLabels] = useState<boolean>(showAllLabelsDefault);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewBoxRef = useRef<Box>(FULL_BOX);
  const targetBoxRef = useRef<Box>(FULL_BOX);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    startBox: Box;
    pinchDist: number;
    pinchCenter: [number, number];
    canceledTap: boolean;
  }>({
    startX: 0,
    startY: 0,
    startBox: FULL_BOX,
    pinchDist: 0,
    pinchCenter: [500, 666],
    canceledTap: false,
  });

  useEffect(() => {
    setSolo(isolateSelected);
  }, [isolateSelected]);

  useEffect(() => {
    setShowAllLabels(showAllLabelsDefault);
  }, [showAllLabelsDefault, regionId]);

  useEffect(() => {
    viewBoxRef.current = viewBox;
  }, [viewBox]);

  useEffect(() => {
    targetBoxRef.current = targetBox;
  }, [targetBox]);

  // Reset plate & zoom on region change
  useEffect(() => {
    setActivePlateKey(views[0].key);
    setTargetBox(FULL_BOX);
    setViewBox(FULL_BOX);
  }, [regionId, views]);

  // Auto-switch plane (e.g. abdomen digestive vs retroperitoneal) without revealing target
  useEffect(() => {
    if (!activePlaneHintId) return;
    const pk = getPlateKeyForStructure(activePlaneHintId);
    if (pk && views.some((v) => v.key === pk)) {
      setActivePlateKey((prev) => {
        if (prev !== pk) {
          setTargetBox(FULL_BOX);
          return pk;
        }
        return prev;
      });
    }
  }, [activePlaneHintId, views]);

  // Also switch plane & smoothly zoom when a specific structure is selected
  useEffect(() => {
    if (!selectedId) {
      setTargetBox(FULL_BOX);
      return;
    }
    const pk = getPlateKeyForStructure(selectedId);
    if (pk && views.some((v) => v.key === pk) && pk !== activePlateKey) {
      setActivePlateKey(pk);
    }
    const list = pk ? getHotspotsForPlate(pk) : getHotspotsForPlate(activePlateKey);
    const h = list.find((item) => item.id === selectedId);
    if (!h) return;

    const padX = Math.max(85, h.box.w * 0.28);
    const padY = Math.max(105, h.box.h * 0.28);
    let w = h.box.w + padX * 2;
    let ht = h.box.h + padY * 2;
    // Match SVG aspect ratio (1000 / 1333 = 0.75)
    const aspect = FULL_BOX.w / FULL_BOX.h;
    if (w / ht > aspect) ht = w / aspect;
    else w = ht * aspect;

    w = Math.max(290, Math.min(FULL_BOX.w, w));
    ht = Math.max(386, Math.min(FULL_BOX.h, ht));
    const cx = h.box.x + h.box.w / 2;
    const cy = h.box.y + h.box.h / 2;
    setTargetBox(clampBox({ x: cx - w / 2, y: cy - ht / 2, w, h: ht }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, regionId]);

  // Smooth RAF flight for dynamic zoom
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const cur = viewBoxRef.current;
      const dx = targetBox.x - cur.x;
      const dy = targetBox.y - cur.y;
      const dw = targetBox.w - cur.w;
      const dh = targetBox.h - cur.h;
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(dw) + Math.abs(dh) < 1.0) {
        setViewBox(targetBox);
        return;
      }
      setViewBox({
        x: cur.x + dx * 0.18,
        y: cur.y + dy * 0.18,
        w: cur.w + dw * 0.18,
        h: cur.h + dh * 0.18,
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [targetBox]);

  const activeView = views.find((v) => v.key === activePlateKey) ?? views[0];

  // Sort largest area first, smallest LAST so tiny organs always sit on top for clicking!
  const hotspots = useMemo(() => {
    return [...getHotspotsForPlate(activePlateKey)].sort((a, b) => hotspotArea(b) - hotspotArea(a));
  }, [activePlateKey]);

  const selectedHotspot = useMemo(
    () => hotspots.find((h) => h.id === selectedId) ?? null,
    [hotspots, selectedId]
  );
  const wrongHotspot = useMemo(
    () => hotspots.find((h) => h.id === wrongTapId) ?? null,
    [hotspots, wrongTapId]
  );
  const selectedMeta = useMemo(
    () => ANATOMY_STRUCTURES.find((s) => s.id === selectedId) ?? null,
    [selectedId]
  );
  const wrongMeta = useMemo(
    () => ANATOMY_STRUCTURES.find((s) => s.id === wrongTapId) ?? null,
    [wrongTapId]
  );

  const zoomFactor = useMemo(() => FULL_BOX.w / Math.max(260, targetBox.w), [targetBox.w]);

  const adjustZoom = (factor: number, focusX?: number, focusY?: number) => {
    setTargetBox((prev) => {
      const cx = focusX ?? prev.x + prev.w / 2;
      const cy = focusY ?? prev.y + prev.h / 2;
      const nw = Math.max(260, Math.min(FULL_BOX.w, prev.w / factor));
      const nh = Math.max(346, Math.min(FULL_BOX.h, prev.h / factor));
      return clampBox({ x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh });
    });
  };

  const clientToSvg = (clientX: number, clientY: number): [number, number] => {
    const svg = svgRef.current;
    if (!svg) return [500, 666];
    const rect = svg.getBoundingClientRect();
    const vb = viewBoxRef.current;
    const x = vb.x + ((clientX - rect.left) / Math.max(1, rect.width)) * vb.w;
    const y = vb.y + ((clientY - rect.top) / Math.max(1, rect.height)) * vb.h;
    return [x, y];
  };

  // Non-passive wheel listener so preventDefault() stops page scrolling while zooming plate
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const [fx, fy] = clientToSvg(e.clientX, e.clientY);
      adjustZoom(e.deltaY < 0 ? 1.2 : 0.84, fx, fy);
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, []);

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      gestureRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startBox: targetBoxRef.current,
        pinchDist: 0,
        pinchCenter: [500, 666],
        canceledTap: false,
      };
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      gestureRef.current = {
        ...gestureRef.current,
        startBox: targetBoxRef.current,
        pinchDist: Math.max(10, dist),
        pinchCenter: clientToSvg(midX, midY),
        canceledTap: true,
      };
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gestureRef.current;

    if (pointersRef.current.size >= 2 && g.pinchDist > 0) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      const scale = dist / g.pinchDist;
      const nw = Math.max(260, Math.min(FULL_BOX.w, g.startBox.w / scale));
      const nh = Math.max(346, Math.min(FULL_BOX.h, g.startBox.h / scale));
      setTargetBox(
        clampBox({
          x: g.pinchCenter[0] - nw / 2,
          y: g.pinchCenter[1] - nh / 2,
          w: nw,
          h: nh,
        })
      );
      g.canceledTap = true;
      return;
    }

    if (pointersRef.current.size === 1) {
      const movedDist = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);
      if (movedDist > 10) {
        g.canceledTap = true;
      }
      if (!g.canceledTap || !svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const sx = g.startBox.w / Math.max(1, rect.width);
      const sy = g.startBox.h / Math.max(1, rect.height);
      setTargetBox(
        clampBox({
          ...g.startBox,
          x: g.startBox.x - (e.clientX - g.startX) * sx,
          y: g.startBox.y - (e.clientY - g.startY) * sy,
        })
      );
    }
  };

  const handleSvgPointerUpOrCancel = (e: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 0) {
      // Allow crisp taps immediately after releasing
      const wasTap = !gestureRef.current.canceledTap;
      if (wasTap && e.type === 'pointerup') {
        const el = (e.target as Element | null)?.closest?.('[data-hotspot-id]');
        const id = el?.getAttribute('data-hotspot-id');
        if (id) {
          const st = ANATOMY_STRUCTURES.find((s) => s.id === id);
          if (st) onSelect(st);
        }
      }
      gestureRef.current.canceledTap = false;
      gestureRef.current.pinchDist = 0;
    }
  };

  const labelScale = Math.max(0.55, Math.min(1, viewBox.w / 820));

  return (
    <div className="relative rounded-3xl overflow-hidden border border-[var(--border)] bg-[#F7F9FB] select-none shadow-sm">
      {/* Top Floating Controls */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full bg-white/92 dark:bg-slate-900/90 backdrop-blur border border-slate-200 dark:border-slate-700 px-1.5 py-1 shadow-sm text-slate-800 dark:text-slate-100">
          <button
            type="button"
            onClick={() => adjustZoom(0.75)}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Dézoomer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-bold px-1.5 tabular-nums">{zoomFactor.toFixed(1)}×</span>
          <button
            type="button"
            onClick={() => adjustZoom(1.35)}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Zoomer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setTargetBox(FULL_BOX)}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Réinitialiser le zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          {!hideLabels && (
            <button
              type="button"
              onClick={() => setShowAllLabels((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-bold border shadow-sm backdrop-blur ${
                showAllLabels
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white/92 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              Étiquettes
            </button>
          )}
          <button
            type="button"
            onClick={() => setSolo((s) => !s)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-bold border shadow-sm backdrop-blur ${
              solo
                ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                : 'bg-white/92 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            {solo ? <Focus className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {solo ? 'Isolé' : 'Contexte'}
          </button>
        </div>
      </div>

      {/* High-Res Medical Illustration Stage */}
      <svg
        ref={svgRef}
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
        className="w-full h-[430px] sm:h-[520px] block touch-none cursor-grab active:cursor-grabbing bg-[#F7F9FB]"
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUpOrCancel}
        onPointerCancel={handleSvgPointerUpOrCancel}
      >
        <defs>
          <filter id={`softBlur-${maskUid}`} x="-12%" y="-12%" width="124%" height="124%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          <filter id={`glowOk-${maskUid}`} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#10b981" floodOpacity="0.9" />
          </filter>
          <filter id={`glowWarn-${maskUid}`} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#f59e0b" floodOpacity="0.9" />
          </filter>
          <mask id={`spot-${maskUid}`}>
            <rect x="0" y="0" width="1000" height="1333" fill="#ffffff" />
            {selectedHotspot && (
              <g filter={`url(#softBlur-${maskUid})`}>
                {selectedHotspot.shapes.map((sh, i) =>
                  renderShapeEl(sh, `m-${i}`, { fill: '#000000' })
                )}
              </g>
            )}
          </mask>
        </defs>

        {/* Base ultra-realistic medical plate */}
        <image
          href={activeView.src}
          x="0"
          y="0"
          width="1000"
          height="1333"
          preserveAspectRatio="xMidYMid meet"
        />

        {/* Feathered Spotlight Isolation Dimmer */}
        {selectedHotspot && (
          <rect
            x="0"
            y="0"
            width="1000"
            height="1333"
            fill="#0f172a"
            fillOpacity={solo ? 0.58 : 0.24}
            mask={`url(#spot-${maskUid})`}
            pointerEvents="none"
          />
        )}

        {/* Selected Highlight Outline */}
        {selectedHotspot && (
          <g pointerEvents="none" filter={`url(#glowOk-${maskUid})`}>
            {selectedHotspot.shapes.map((sh, i) =>
              renderShapeEl(sh, `sel-${i}`, {
                fill: '#10b981',
                fillOpacity: 0.14,
                stroke: '#10b981',
                strokeWidth: 7 * labelScale,
                strokeLinejoin: 'round',
              })
            )}
          </g>
        )}

        {/* Wrong Tap Feedback Outline */}
        {wrongHotspot && (
          <g pointerEvents="none" filter={`url(#glowWarn-${maskUid})`}>
            {wrongHotspot.shapes.map((sh, i) =>
              renderShapeEl(sh, `wr-${i}`, {
                fill: '#f59e0b',
                fillOpacity: 0.22,
                stroke: '#f59e0b',
                strokeWidth: 7 * labelScale,
                strokeLinejoin: 'round',
              })
            )}
          </g>
        )}

        {/* Clickable Hitboxes (largest first, smallest last so tiny organs are always clickable on top) */}
        {hotspots.map((h) => (
          <g
            key={h.id}
            data-hotspot-id={h.id}
            className="cursor-pointer"
            pointerEvents="all"
          >
            {h.shapes.map((sh, idx) =>
              renderShapeEl(sh, `hit-${h.id}-${idx}`, {
                fill: 'rgba(15,118,110,0.001)',
                stroke: 'transparent',
                strokeWidth: 16,
              })
            )}
          </g>
        ))}

        {/* Level 1 Tactile Helper Dots (no names shown — helps beginners see where to tap!) */}
        {showTargetPins &&
          hotspots.map((h) => {
            const isWrong = wrongTapId === h.id;
            const isSel = selectedId === h.id;
            return (
              <g
                key={`pin-${h.id}`}
                data-hotspot-id={h.id}
                className="cursor-pointer"
              >
                <circle
                  cx={h.labelPos[0]}
                  cy={h.labelPos[1]}
                  r={22 * labelScale}
                  fill={isSel ? '#10b981' : isWrong ? '#f59e0b' : '#0f766e'}
                  fillOpacity={0.22}
                />
                <circle
                  cx={h.labelPos[0]}
                  cy={h.labelPos[1]}
                  r={10 * labelScale}
                  fill={isSel ? '#10b981' : isWrong ? '#f59e0b' : '#0f766e'}
                  stroke="#ffffff"
                  strokeWidth={3.5 * labelScale}
                />
              </g>
            );
          })}

        {/* All labels overview in Level 1 Explorer */}
        {!hideLabels &&
          showAllLabels &&
          !selectedId &&
          hotspots.map((h) => {
            const st = ANATOMY_STRUCTURES.find((s) => s.id === h.id);
            if (!st) return null;
            const shortName = st.name.split(' (')[0];
            const pillW = Math.max(106, shortName.length * 12.2 + 26) * labelScale;
            const pillH = 34 * labelScale;
            const px = Math.max(12, Math.min(1000 - pillW - 12, h.labelPos[0] - pillW / 2));
            const py = Math.max(12, Math.min(1333 - pillH - 12, h.labelPos[1] - pillH / 2));
            return (
              <g
                key={`lbl-${h.id}`}
                data-hotspot-id={h.id}
                className="cursor-pointer"
              >
                <rect
                  x={px}
                  y={py}
                  width={pillW}
                  height={pillH}
                  rx={pillH / 2}
                  fill={st.category === 'os' ? '#0f172a' : '#0f766e'}
                  fillOpacity="0.86"
                  stroke="#ffffff"
                  strokeWidth={2 * labelScale}
                />
                <text
                  x={px + pillW / 2}
                  y={py + pillH * 0.66}
                  textAnchor="middle"
                  fontSize={18 * labelScale}
                  fontWeight="700"
                  fill="#ffffff"
                >
                  {shortName}
                </text>
              </g>
            );
          })}

        {/* Focused single callout badge when inspecting or after correct answer */}
        {!hideLabels && selectedMeta && selectedHotspot && (
          <g pointerEvents="none">
            <circle
              cx={selectedHotspot.labelPos[0]}
              cy={selectedHotspot.labelPos[1]}
              r={10 * labelScale}
              fill="#10b981"
              stroke="#ffffff"
              strokeWidth={3.5 * labelScale}
            />
            {(() => {
              const txt = selectedMeta.name.split(' (')[0];
              const w = Math.max(150, txt.length * 14.5 + 38) * labelScale;
              const h = 44 * labelScale;
              const x = Math.max(16, Math.min(1000 - w - 16, selectedHotspot.labelPos[0] - w / 2));
              const y = Math.max(16, selectedHotspot.labelPos[1] - h - 18 * labelScale);
              return (
                <>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={h / 2}
                    fill="#064e3b"
                    fillOpacity="0.94"
                    stroke="#34d399"
                    strokeWidth={2.5 * labelScale}
                  />
                  <text
                    x={x + w / 2}
                    y={y + h * 0.66}
                    textAnchor="middle"
                    fontSize={22 * labelScale}
                    fontWeight="800"
                    fill="#ffffff"
                  >
                    {txt}
                  </text>
                </>
              );
            })()}
          </g>
        )}

        {/* Brief amber pill showing what was mistakenly tapped */}
        {wrongMeta && wrongHotspot && wrongTapId !== selectedId && (
          <g pointerEvents="none">
            {(() => {
              const txt = `Touché : ${wrongMeta.name.split(' (')[0]}`;
              const w = Math.max(170, txt.length * 13.5 + 34) * labelScale;
              const h = 42 * labelScale;
              const x = Math.max(16, Math.min(1000 - w - 16, wrongHotspot.labelPos[0] - w / 2));
              const y = Math.max(16, wrongHotspot.labelPos[1] - h - 16 * labelScale);
              return (
                <>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={h / 2}
                    fill="#92400e"
                    fillOpacity="0.95"
                    stroke="#fbbf24"
                    strokeWidth={2.5 * labelScale}
                  />
                  <text
                    x={x + w / 2}
                    y={y + h * 0.66}
                    textAnchor="middle"
                    fontSize={20 * labelScale}
                    fontWeight="800"
                    fill="#ffffff"
                  >
                    {txt}
                  </text>
                </>
              );
            })()}
          </g>
        )}
      </svg>

      {/* Depth / Sub-plate switcher (e.g. Abdomen Digestif vs Reins/Pancréas/Vessie) */}
      {views.length > 1 && (
        <div className="border-t border-slate-200 bg-white/95 px-3 py-2 flex items-center justify-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 mr-1">
            <Layers className="w-3.5 h-3.5" /> Plan :
          </span>
          {views.map((v) => (
            <button
              key={v.key}
              type="button"
              onClick={() => {
                setActivePlateKey(v.key);
                setTargetBox(FULL_BOX);
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
                v.key === activePlateKey
                  ? 'bg-[var(--primary)] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
