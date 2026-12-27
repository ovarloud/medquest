import { Bone, CheckCircle2, Compass, Heart, Sparkles, Target } from 'lucide-react';
import { ANATOMY_STRUCTURES } from '../data/anatomyStructures3D';
import { BODY_REGIONS, DIFFICULTY_META } from '../data/bodyRegions';
import { computeRegionMastery } from '../lib/gamification';
import { useProgress } from '../lib/progressStore';
import type { BodyRegionId, DifficultyLevel } from '../types';

interface BodyRegionsHubProps {
  onOpenRegion: (regionId: BodyRegionId, initialActivity?: 'explore' | 'tactile' | 'visual') => void;
}

export function BodyRegionsHub({ onOpenRegion }: BodyRegionsHubProps) {
  const { state, setDifficultyLevel } = useProgress();
  const difficulty = state.profile.difficultyLevel;
  const masteredMap = state.profile.masteredStructures ?? {};

  const totalStructures = ANATOMY_STRUCTURES.length;
  const totalMastered = ANATOMY_STRUCTURES.filter((s) => (masteredMap[s.id] ?? 0) >= difficulty).length;
  const totalBones = ANATOMY_STRUCTURES.filter((s) => s.category === 'os').length;
  const bonesMastered = ANATOMY_STRUCTURES.filter(
    (s) => s.category === 'os' && (masteredMap[s.id] ?? 0) >= difficulty
  ).length;
  const globalPct = Math.round((totalMastered / Math.max(1, totalStructures)) * 100);

  return (
    <div className="space-y-5">
      {/* 3-Level Progressive Difficulty Card */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3.5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold">Choisis ton niveau de progression</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tu peux changer à tout moment : commence en douceur puis monte jusqu’au concours !
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-soft)] px-3.5 py-1.5 text-xs font-extrabold text-[var(--primary)]">
            <Bone className="w-3.5 h-3.5" /> {bonesMastered}/{totalBones} os connus
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {([1, 2, 3] as DifficultyLevel[]).map((lvl) => {
            const meta = DIFFICULTY_META[lvl];
            const active = difficulty === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficultyLevel(lvl)}
                className={`text-left rounded-2xl border-2 p-3.5 transition-all space-y-1 ${
                  active ? 'shadow-sm' : 'border-[var(--border)] bg-[var(--surface-muted)]/50 opacity-85 hover:opacity-100'
                }`}
                style={active ? { borderColor: meta.badgeColor, background: `color-mix(in srgb, ${meta.badgeColor} 10%, var(--surface))` } : undefined}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold" style={{ color: meta.badgeColor }}>
                    {meta.label}
                  </span>
                  {active && <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: meta.badgeColor }} />}
                </div>
                <p className="text-xs leading-snug">{meta.description}</p>
                <div className="text-[11px] italic text-[var(--text-muted)] pt-0.5">{meta.example}</div>
              </button>
            );
          })}
        </div>

        {/* Overall progress bar */}
        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Progression globale (Niveau {difficulty})</span>
            <span className="text-[var(--text)]">
              {totalMastered} / {totalStructures} os & organes maîtrisés ({globalPct}%)
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${globalPct}%`, background: DIFFICULTY_META[difficulty].badgeColor }}
            />
          </div>
        </div>

        {difficulty === 1 && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-300 px-3.5 py-2.5 text-xs text-emerald-950 dark:bg-emerald-950/55 dark:border-emerald-500/40 dark:text-emerald-100 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-extrabold">Parcours débutant recommandé :</span>
            <span>1. Explorer avec repères</span>
            <span className="opacity-50">→</span>
            <span>2. Quiz tactile guidé</span>
            <span className="opacity-50">→</span>
            <span>3. Quiz visuel</span>
          </div>
        )}
      </section>

      {/* 7 Body Region Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {BODY_REGIONS.map((region) => {
          const m = computeRegionMastery(region, masteredMap, difficulty);
          const circumference = 2 * Math.PI * 20;
          const dashOffset = circumference - (m.pct / 100) * circumference;

          return (
            <div
              key={region.id}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col justify-between gap-3.5 shadow-sm hover:border-[var(--primary)]/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: region.accentColor }}>
                    Partie {region.order}/7 · {m.masteredCount}/{m.totalCount} maîtrisés
                  </div>
                  <h3 className="font-extrabold text-base leading-snug">{region.title}</h3>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{region.subtitle}</p>
                </div>

                <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                  <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                    <circle cx="24" cy="24" r="20" fill="none" stroke="var(--surface-muted)" strokeWidth="4.5" />
                    <circle
                      cx="24"
                      cy="24"
                      r="20"
                      fill="none"
                      stroke={region.accentColor}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                  <span className="absolute text-[10px] font-extrabold">{m.pct}%</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                {region.boneIds.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-1">
                    <Bone className="w-3 h-3" /> {region.boneIds.length} os
                  </span>
                )}
                {region.organIds.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-1">
                    <Heart className="w-3 h-3 text-rose-500" /> {region.organIds.length}{' '}
                    {region.organIds.length > 1 ? 'organes/éléments' : 'organe/élément'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => onOpenRegion(region.id, 'explore')}
                  className="py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] hover:bg-[var(--primary-soft)] text-[11px] font-bold inline-flex items-center justify-center gap-1 min-h-[38px]"
                >
                  <Compass className="w-3.5 h-3.5" /> Isoler
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRegion(region.id, 'tactile')}
                  className="py-2 rounded-xl bg-[var(--accent)] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 min-h-[38px]"
                >
                  <Target className="w-3.5 h-3.5" /> Tactile
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRegion(region.id, 'visual')}
                  className="py-2 rounded-xl bg-[var(--primary)] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 min-h-[38px]"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Visuel
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
