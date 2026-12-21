import { useState } from 'react';
import {
  Award,
  Car,
  CheckCircle2,
  Download,
  Flame,
  Moon,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react';
import { BADGES } from '../lib/gamification';
import { useProgress } from '../lib/progressStore';
import { usePwaInstall } from '../lib/usePwaInstall';
import { ALL_CHAPTERS } from '../data/chapters';

export function ProfileView() {
  const {
    state,
    levelInfo,
    updateProfileSettings,
    exportBackupJson,
    importBackupJson,
    resetAllProgress,
  } = useProgress();
  const { canPromptInstall, isStandalone, triggerInstall } = usePwaInstall();

  const [nameDraft, setNameDraft] = useState(state.profile.displayName);
  const [importText, setImportText] = useState('');
  const [backupMsg, setBackupMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const accuracy =
    state.profile.totalQuestionsAnswered > 0
      ? Math.round((state.profile.totalCorrectAnswers / state.profile.totalQuestionsAnswered) * 100)
      : 0;

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medquest-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg({ ok: true, text: 'Fichier de sauvegarde téléchargé ! Tu peux le transférer sur un autre appareil.' });
  };

  const handleCopyBackup = async () => {
    try {
      await navigator.clipboard.writeText(exportBackupJson());
      setBackupMsg({ ok: true, text: 'Sauvegarde copiée dans le presse-papiers.' });
    } catch {
      setBackupMsg({ ok: false, text: 'Impossible de copier automatiquement. Utilise le bouton Télécharger.' });
    }
  };

  const handleImport = (raw: string) => {
    try {
      importBackupJson(raw);
      setImportText('');
      setBackupMsg({ ok: true, text: 'Progression importée et fusionnée avec succès !' });
    } catch (err) {
      setBackupMsg({ ok: false, text: err instanceof Error ? err.message : 'Sauvegarde invalide.' });
    }
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => handleImport(String(reader.result ?? ''));
    reader.readAsText(file);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Identity & Stats */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">
              Niveau {levelInfo.level} · {levelInfo.title}
            </div>
            <h2 className="text-2xl font-extrabold">{state.profile.displayName}</h2>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4" /> Stockage 100 % local
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (nameDraft.trim()) updateProfileSettings({ displayName: nameDraft.trim().slice(0, 40) });
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="Prénom affiché"
            className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm min-h-[44px]"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-bold min-h-[44px]"
          >
            Enregistrer
          </button>
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-2xl bg-[var(--surface-muted)] p-3 text-center">
            <div className="text-lg font-extrabold text-[var(--primary)]">{state.profile.xp}</div>
            <div className="text-[11px] text-[var(--text-muted)] font-semibold">XP Total</div>
          </div>
          <div className="rounded-2xl bg-[var(--surface-muted)] p-3 text-center">
            <div className="text-lg font-extrabold text-orange-500 inline-flex items-center gap-1">
              <Flame className="w-4 h-4" /> {state.profile.streakDays}j
            </div>
            <div className="text-[11px] text-[var(--text-muted)] font-semibold">Série active</div>
          </div>
          <div className="rounded-2xl bg-[var(--surface-muted)] p-3 text-center">
            <div className="text-lg font-extrabold text-[var(--accent)]">{accuracy}%</div>
            <div className="text-[11px] text-[var(--text-muted)] font-semibold">Précision</div>
          </div>
          <div className="rounded-2xl bg-[var(--surface-muted)] p-3 text-center">
            <div className="text-lg font-extrabold">{state.profile.carSessionsCompleted}</div>
            <div className="text-[11px] text-[var(--text-muted)] font-semibold">Sessions trajet</div>
          </div>
        </div>
      </section>

      {/* Comfort Settings (Car Mode & Night Mode) */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 shadow-sm">
        <h3 className="font-bold text-base">Confort & Préférences</h3>
        <button
          type="button"
          onClick={() =>
            updateProfileSettings({ theme: state.profile.theme === 'dark' ? 'light' : 'dark' })
          }
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] p-3.5 hover:bg-[var(--surface-muted)] min-h-[52px]"
        >
          <div className="flex items-center gap-3 text-left">
            {state.profile.theme === 'dark' ? <Moon className="w-5 h-5 text-sky-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
            <div>
              <div className="font-semibold text-sm">Mode Nuit doux (trajets nocturnes)</div>
              <div className="text-xs text-[var(--text-muted)]">
                Actuel : {state.profile.theme === 'dark' ? 'Activé (sombre)' : 'Désactivé (clair)'}
              </div>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              state.profile.theme === 'dark' ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-muted)]'
            }`}
          >
            {state.profile.theme === 'dark' ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => updateProfileSettings({ reducedMotion: !state.profile.reducedMotion })}
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] p-3.5 hover:bg-[var(--surface-muted)] min-h-[52px]"
        >
          <div className="flex items-center gap-3 text-left">
            <Car className="w-5 h-5 text-[var(--primary)]" />
            <div>
              <div className="font-semibold text-sm">Confort voiture (réduire les animations)</div>
              <div className="text-xs text-[var(--text-muted)]">
                Fige les rotations 3D automatiques et transitions rapides.
              </div>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              state.profile.reducedMotion ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-muted)]'
            }`}
          >
            {state.profile.reducedMotion ? 'ON' : 'OFF'}
          </span>
        </button>
      </section>

      {/* Badges */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base inline-flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" /> Badges ({state.profile.badges.length}/{BADGES.length})
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {BADGES.map((badge) => {
            const unlocked = state.profile.badges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border p-3 space-y-1 transition-opacity ${
                  unlocked ? 'border-[var(--primary)]/40 bg-[var(--primary-soft)]/35' : 'border-[var(--border)] opacity-55'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: badge.color }} />
                  {unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                </div>
                <div className="font-bold text-xs">{badge.title}</div>
                <div className="text-[11px] text-[var(--text-muted)] leading-snug">{badge.description}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Chapter Mastery List */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 shadow-sm">
        <h3 className="font-bold text-base">Progression par chapitre</h3>
        <div className="space-y-2.5">
          {ALL_CHAPTERS.map((ch) => {
            const pct = state.chapterProgress[ch.id]?.masteryPct ?? 0;
            return (
              <div key={ch.id} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>{ch.title}</span>
                  <span className="text-[var(--text-muted)]">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: ch.accentColor }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Local Backup Export/Import */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 shadow-sm">
        <h3 className="font-bold text-base">Transférer entre iPhone & Tablette (100 % local)</h3>
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          Toutes tes données restent strictement sur cet appareil (aucun compte ni serveur externe). Exporte un fichier JSON pour fusionner tes XP et badges vers un autre appareil par AirDrop, câble ou fichier.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-bold min-h-[42px]"
          >
            <Download className="w-4 h-4" /> Exporter la sauvegarde
          </button>
          <button
            type="button"
            onClick={handleCopyBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border)] text-xs font-bold min-h-[42px]"
          >
            Copier le code JSON
          </button>
          <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-white text-xs font-bold min-h-[42px] cursor-pointer">
            <Upload className="w-4 h-4" /> Importer un fichier
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
          </label>
        </div>

        <div className="space-y-2 pt-1">
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Ou colle ici un code JSON de sauvegarde…"
            rows={2}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5 text-xs font-mono"
          />
          {importText.trim() && (
            <button
              type="button"
              onClick={() => handleImport(importText)}
              className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold"
            >
              Fusionner ce code
            </button>
          )}
        </div>

        {backupMsg && (
          <div
            className={`text-xs font-semibold rounded-xl px-3 py-2 ${
              backupMsg.ok
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
            }`}
          >
            {backupMsg.text}
          </div>
        )}
      </section>

      {/* Install Guide */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base inline-flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-[var(--accent)]" /> Installer MedQuest en plein écran
          </h3>
          {isStandalone && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> Application installée
            </span>
          )}
        </div>

        {canPromptInstall && (
          <button
            type="button"
            onClick={() => void triggerInstall()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-white font-bold text-sm py-3.5 px-4 min-h-[48px] shadow-sm hover:bg-[var(--primary-hover)] transition-colors"
          >
            <Download className="w-4 h-4" />
            Installer MedQuest sur cet appareil
          </button>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
          <div className="rounded-2xl bg-[var(--surface-muted)] p-3.5 space-y-1">
            <div className="font-bold">Pixel / Android (Chrome)</div>
            <p className="text-[var(--text-muted)]">
              1. Touche <strong>Installer MedQuest</strong> ci-dessus (ou le menu <strong>⋮</strong> en haut à droite).<br />
              2. Choisis <strong>Installer l’application</strong> pour l’ouvrir en plein écran sans barre de navigateur.
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--surface-muted)] p-3.5 space-y-1">
            <div className="font-bold">iPhone (Safari)</div>
            <p className="text-[var(--text-muted)]">
              1. Ouvre MedQuest dans Safari puis touche l’icône <strong>Partager</strong>.<br />
              2. Choisis <strong>Sur l’écran d’accueil</strong> pour jouer en plein écran sans connexion.
            </p>
          </div>
        </div>
      </section>

      {/* Reset */}
      <div className="flex justify-end pb-4">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--danger)]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Réinitialiser la progression locale
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--danger)]">Effacer tous les XP locaux ?</span>
            <button
              type="button"
              onClick={() => {
                resetAllProgress();
                setConfirmReset(false);
              }}
              className="px-3 py-1.5 rounded-xl bg-[var(--danger)] text-white text-xs font-bold"
            >
              Confirmer
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1.5 rounded-xl border border-[var(--border)] text-xs font-semibold"
            >
              Annuler
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
