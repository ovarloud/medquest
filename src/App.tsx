import { useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Compass,
  Download,
  Flame,
  Moon,
  Sparkles,
  Sun,
  User,
  WifiOff,
  CheckCircle2,
  X,
} from 'lucide-react';
import { ALL_CHAPTERS, getChapterById } from './data/chapters';
import { buildCarModeQuestions, getDueReviewCards } from './lib/gamification';
import { useProgress } from './lib/progressStore';
import { usePwaInstall } from './lib/usePwaInstall';
import type { BodyRegionId } from './types';
import { LearningPathView } from './components/LearningPathView';
import { AnatomyViewer3D } from './components/AnatomyViewer3D';
import { BodyRegionsHub } from './components/BodyRegionsHub';
import { RegionQuizStudio } from './components/RegionQuizStudio';
import { BiochemistryLab } from './components/BiochemistryLab';
import { ChapterWorkspace } from './components/ChapterWorkspace';
import { ProfileView } from './components/ProfileView';
import { QuizEngine } from './components/QuizEngine';

type Route =
  | { view: 'path' }
  | { view: 'anatomy' }
  | { view: 'region'; regionId: BodyRegionId; activity?: 'explore' | 'tactile' | 'visual' }
  | { view: 'biochem' }
  | { view: 'profile' }
  | { view: 'chapter'; chapterId: string }
  | { view: 'car-mode' }
  | { view: 'review' };

export default function App() {
  const { state, levelInfo, isOnline, offlineReady, recentToast, updateProfileSettings } = useProgress();
  const { canPromptInstall, isStandalone, isIos, dismissed, triggerInstall, dismissBanner } = usePwaInstall();
  const [route, setRoute] = useState<Route>({ view: 'path' });
  const [anatomySubTab, setAnatomySubTab] = useState<'regions' | 'atlas'>('regions');

  const carQuestions = useMemo(
    () => (route.view === 'car-mode' ? buildCarModeQuestions(ALL_CHAPTERS, state.reviewCards, 8) : []),
    [route.view, state.reviewCards]
  );

  const reviewQuestions = useMemo(() => {
    if (route.view !== 'review') return [];
    const dueIds = new Set(getDueReviewCards(state.reviewCards).map((c) => c.questionId));
    return ALL_CHAPTERS.flatMap((c) => c.questions).filter((q) => dueIds.has(q.id));
  }, [route.view, state.reviewCards]);

  const activeChapter = route.view === 'chapter' ? getChapterById(route.chapterId) : undefined;

  const navItems = [
    { id: 'path' as const, label: 'Parcours', icon: BookOpen },
    { id: 'anatomy' as const, label: 'Anatomie 3D', icon: Compass },
    { id: 'biochem' as const, label: 'Biochimie', icon: Atom },
    { id: 'profile' as const, label: 'Profil', icon: User },
  ];

  const isNavActive = (id: (typeof navItems)[number]['id']) =>
    route.view === id ||
    (id === 'anatomy' && route.view === 'region') ||
    (id === 'path' && (route.view === 'chapter' || route.view === 'car-mode' || route.view === 'review'));

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop / Android Tablet Landscape Left Rail */}
      <aside className="hidden md:flex md:flex-col md:w-60 lg:w-64 md:shrink-0 border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 h-screen p-4 gap-5">
        <div className="flex items-center gap-2.5 px-2 pt-1">
          <img src="./icons/icon.svg" alt="MedQuest" className="w-9 h-9 rounded-xl shadow-sm" />
          <div>
            <div className="font-extrabold text-lg leading-none tracking-tight">MedQuest</div>
            <div className="text-[11px] font-semibold text-[var(--text-muted)]">Anatomie & Biochimie</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5" aria-label="Navigation principale">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setRoute({ view: id })}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-bold transition-colors ${
                isNavActive(id)
                  ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              {label}
            </button>
          ))}
        </nav>

        {/* Bottom Status Card */}
        <div className="rounded-2xl bg-[var(--surface-muted)] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-1 text-orange-500">
              <Flame className="w-4 h-4" /> {state.profile.streakDays}j
            </span>
            <span className="text-[var(--primary)]">{state.profile.xp} XP</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--surface)] overflow-hidden">
            <div className="h-full bg-[var(--primary)] rounded-full" style={{ width: `${levelInfo.progressPct}%` }} />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              {isOnline ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-500" />
              )}
              {offlineReady || !isOnline ? 'Prêt hors-ligne' : 'Mode local'}
            </span>
            <button
              type="button"
              onClick={() => updateProfileSettings({ theme: state.profile.theme === 'dark' ? 'light' : 'dark' })}
              className="p-1 rounded-lg hover:bg-[var(--surface)]"
              aria-label="Basculer mode clair ou nuit"
            >
              {state.profile.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Header */}
        <header className="md:hidden sticky top-0 z-30 safe-pt bg-[var(--surface)]/92 backdrop-blur border-b border-[var(--border)] px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <img src="./icons/icon.svg" alt="MedQuest" className="w-7 h-7 rounded-lg" />
            <span className="font-extrabold text-base tracking-tight">MedQuest</span>
          </div>
          <div className="flex items-center gap-1.5">
            {canPromptInstall && (
              <button
                type="button"
                onClick={() => void triggerInstall()}
                className="inline-flex items-center gap-1 text-[11px] font-bold bg-[var(--primary)] text-white px-2.5 py-1.5 rounded-full min-h-[32px]"
              >
                <Download className="w-3.5 h-3.5" /> Installer
              </button>
            )}
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-orange-500 bg-[var(--surface-muted)] px-2.5 py-1 rounded-full">
              <Flame className="w-3.5 h-3.5" /> {state.profile.streakDays}
            </span>
            <span className="text-xs font-extrabold text-[var(--primary)] bg-[var(--primary-soft)] px-2.5 py-1 rounded-full">
              {state.profile.xp} XP
            </span>
            <button
              type="button"
              onClick={() => updateProfileSettings({ theme: state.profile.theme === 'dark' ? 'light' : 'dark' })}
              className="p-2 rounded-full bg-[var(--surface-muted)]"
              aria-label="Changer le thème"
            >
              {state.profile.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-28 md:pb-8">
          {!isStandalone && !dismissed && (canPromptInstall || isIos) && (
            <div className="max-w-4xl mx-auto mb-4 rounded-2xl border border-[var(--primary)]/30 bg-[var(--primary-soft)]/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img src="./icons/icon-192.png" alt="MedQuest" className="w-10 h-10 rounded-xl shadow-sm shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold leading-tight">Installer MedQuest en plein écran</div>
                  <div className="text-xs text-[var(--text-muted)] leading-snug mt-0.5">
                    {canPromptInstall
                      ? 'Ajoute l’icône sur ton écran d’accueil : plein écran sans navigateur, même hors-ligne.'
                      : 'Sur iPhone : touche Partager puis « Sur l’écran d’accueil » pour jouer hors-ligne.'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                {canPromptInstall && (
                  <button
                    type="button"
                    onClick={() => void triggerInstall()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-bold min-h-[38px]"
                  >
                    <Download className="w-3.5 h-3.5" /> Installer l’app
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismissBanner}
                  className="p-2 rounded-xl hover:bg-[var(--surface)]/70 text-[var(--text-muted)]"
                  aria-label="Fermer la bannière d’installation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {route.view === 'path' && (
            <LearningPathView
              onOpenChapter={(chapterId) => setRoute({ view: 'chapter', chapterId })}
              onOpenRegion={(regionId, activity) => setRoute({ view: 'region', regionId, activity })}
              onStartCarMode={() => setRoute({ view: 'car-mode' })}
              onStartReview={() => setRoute({ view: 'review' })}
            />
          )}

          {route.view === 'anatomy' && (
            <div className="max-w-5xl mx-auto space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold">Anatomie Interactive</h1>
                  <p className="text-sm text-[var(--text-muted)]">
                    Apprends chaque os et chaque organe isolément, par partie du corps et à ton rythme.
                  </p>
                </div>
                <div className="inline-flex bg-[var(--surface-muted)] p-1 rounded-2xl self-start">
                  <button
                    type="button"
                    onClick={() => setAnatomySubTab('regions')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold min-h-[38px] ${
                      anatomySubTab === 'regions'
                        ? 'bg-[var(--surface)] text-[var(--primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Par partie du corps
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnatomySubTab('atlas')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold min-h-[38px] ${
                      anatomySubTab === 'atlas'
                        ? 'bg-[var(--surface)] text-[var(--primary)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    Atlas 3D libre
                  </button>
                </div>
              </div>

              {anatomySubTab === 'regions' ? (
                <BodyRegionsHub
                  onOpenRegion={(regionId, activity) => setRoute({ view: 'region', regionId, activity })}
                />
              ) : (
                <AnatomyViewer3D onOpenChapter={(chapterId) => setRoute({ view: 'chapter', chapterId })} />
              )}
            </div>
          )}

          {route.view === 'region' && (
            <RegionQuizStudio
              key={route.regionId}
              regionId={route.regionId}
              initialActivity={route.activity ?? 'explore'}
              onBack={() => {
                setAnatomySubTab('regions');
                setRoute({ view: 'anatomy' });
              }}
              onOpenRegion={(nextId, activity) => setRoute({ view: 'region', regionId: nextId, activity })}
              onOpenChapter={(chapterId) => setRoute({ view: 'chapter', chapterId })}
            />
          )}

          {route.view === 'biochem' && (
            <div className="max-w-5xl mx-auto space-y-3">
              <div>
                <h1 className="text-2xl font-extrabold">Laboratoire de Biochimie</h1>
                <p className="text-sm text-[var(--text-muted)]">
                  Manipule les molécules 3D, anime les voies métaboliques et simule la cinétique enzymatique.
                </p>
              </div>
              <BiochemistryLab />
            </div>
          )}

          {route.view === 'profile' && <ProfileView />}

          {route.view === 'chapter' && activeChapter && (
            <div className="max-w-6xl mx-auto">
              <ChapterWorkspace
                chapter={activeChapter}
                onBack={() => setRoute({ view: 'path' })}
                onOpenChapter={(chapterId) => setRoute({ view: 'chapter', chapterId })}
              />
            </div>
          )}

          {route.view === 'car-mode' && (
            <QuizEngine
              title="Mode Trajet · 5 min"
              subtitle="Session express spéciale voiture"
              chapterId="mixed"
              subject="anatomy"
              mode="car-mode"
              questions={carQuestions}
              onClose={() => setRoute({ view: 'path' })}
            />
          )}

          {route.view === 'review' && (
            <QuizEngine
              title="Révision des erreurs"
              subtitle="Répétition espacée ciblée"
              chapterId="mixed"
              subject="anatomy"
              mode="review"
              questions={reviewQuestions}
              onClose={() => setRoute({ view: 'path' })}
            />
          )}
        </main>
      </div>

      {/* Floating XP Toast */}
      {recentToast && (
        <div
          role="status"
          className="fixed bottom-24 md:bottom-6 right-4 z-50 rounded-2xl bg-[var(--text)] text-[var(--bg)] px-4 py-3 shadow-xl flex items-center gap-2.5 text-xs sm:text-sm font-bold"
        >
          <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{recentToast.text}</span>
          {recentToast.xp && recentToast.xp > 0 && (
            <span className="rounded-full bg-[var(--primary)] text-white px-2 py-0.5 text-xs">
              +{recentToast.xp} XP
            </span>
          )}
        </div>
      )}

      {/* Mobile Bottom Thumb Navigation */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 safe-pb bg-[var(--surface)]/95 backdrop-blur border-t border-[var(--border)] px-2 pt-1.5 grid grid-cols-4 gap-1"
      >
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = isNavActive(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => setRoute({ view: id })}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl min-h-[48px] transition-colors ${
                active ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-bold">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
