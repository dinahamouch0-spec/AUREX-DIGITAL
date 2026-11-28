import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Beaker, FlaskConical, MousePointerClick, Search } from 'lucide-react';
import { useStore, type LabTab } from '../state/store';
import { CHAPTERS } from '../content/chapters';
import { EXPERIMENTS, type ExperimentId } from '../content/experiments';
import { LabControls } from '../ui/LabControls';
import { StatusPanel } from '../ui/StatusPanel';
import { EventLog } from '../ui/EventLog';
import { ComparePanel } from '../ui/ComparePanel';
import { GuidedPanel } from '../ui/GuidedPanel';
import { ChallengePanel } from '../ui/ChallengePanel';
import { VisionToggle } from '../ui/VisionToggle';
import { ViewControls, useAutoReassemble } from '../ui/ViewControls';
import { Btn, Panel } from '../ui/primitives';
import { FullscreenButton } from '../ui/TopBar';
import { SettingsMenu, SoundToggle } from '../ui/SettingsMenu';

const TABS: { id: LabTab; label: string; icon: React.ReactNode }[] = [
  { id: 'free', label: 'Free Laboratory', icon: <Beaker size={15} /> },
  { id: 'guided', label: 'Guided Experiments', icon: <FlaskConical size={15} /> },
  { id: 'challenge', label: 'Mystery Charge', icon: <Search size={15} /> },
];

function GuidedChooser() {
  const guided = useStore((s) => s.guided);
  const start = useStore((s) => s.startGuided);
  const ids: ExperimentId[] = EXPERIMENTS.map((e) => e.id);
  return (
    <Panel title="Guided Experiments">
      <div className="space-y-4 p-4">
        <div className="grid gap-1.5">
          {EXPERIMENTS.map((e, i) => (
            <button
              key={e.id}
              type="button"
              onClick={() => start(e.id)}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-left transition-all ${
                guided?.id === e.id ? 'border-gold/70 bg-gold/12' : 'border-slate-900/10 bg-slate-900/[0.02] hover:border-slate-900/25'
              }`}
            >
              <span className="font-mono text-[11px] text-gold/80">{String(i + 1).padStart(2, '0')}</span>
              <span>
                <span className={`block text-sm font-medium ${guided?.id === e.id ? 'text-gold-bright' : 'text-ink'}`}>{e.title}</span>
                <span className="block text-[12px] text-muted">{e.subtitle}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="border-t hairline pt-4">
          <GuidedPanel picker={false} ids={guided ? [guided.id, ...ids.filter((x) => x !== guided.id)] : ids} />
        </div>
      </div>
    </Panel>
  );
}

export function Lab() {
  const tab = useStore((s) => s.labTab);
  const setTab = useStore((s) => s.setLabTab);
  const setMode = useStore((s) => s.setMode);
  const chapter = useStore((s) => s.chapter);
  const sim = useStore((s) => s.sim);
  const threeD = useStore((s) => s.webgl && !s.settings.force2D);
  useAutoReassemble();

  useEffect(() => {
    if (useStore.getState().guided && useStore.getState().labTab === 'free') setTab('guided');
  }, [setTab]);

  const ch = CHAPTERS[chapter];
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col">
      <header className="pointer-events-auto flex flex-wrap items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3.5">
        <Btn icon={<ArrowLeft size={16} />} onClick={() => setMode('presentation')} kbd="Esc" title="Return to the presentation">
          <span className="hidden sm:inline">Chapter {ch.number} · </span>
          {ch.title.length > 22 ? ch.title.slice(0, 22) + '…' : ch.title}
        </Btn>
        <nav className="flex rounded-2xl border border-slate-900/10 bg-slate-900/[0.04] p-1" role="tablist" aria-label="Laboratory modes">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${tab === t.id ? 'bg-gold/20 text-gold-bright shadow-[inset_0_0_0_1px_rgba(240,211,138,.4)]' : 'text-muted hover:text-ink'}`}
            >
              {t.icon}
              <span className="hidden md:inline">{t.label}</span>
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:ml-auto">
          <VisionToggle />
          <span className="max-sm:hidden"><SoundToggle /></span>
          <SettingsMenu />
          <span className="max-sm:hidden"><FullscreenButton /></span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 pb-5 sm:px-5 lg:flex-row lg:overflow-visible">
        <aside className="scrollbar-thin pointer-events-auto flex w-full shrink-0 flex-col gap-4 lg:w-[370px] lg:overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.3 }} className="flex flex-col gap-4">
              {tab === 'free' && (
                <>
                  <LabControls />
                  <ComparePanel />
                </>
              )}
              {tab === 'guided' && <GuidedChooser />}
              {tab === 'challenge' && (
                <>
                  <ChallengePanel />
                  <LabControls restricted />
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </aside>

        <div className="relative order-first h-[40vh] shrink-0 sm:h-[calc(40vh+116px-80px)] lg:order-none lg:h-auto lg:min-h-[45vh] lg:flex-1">
          {tab === 'free' && !sim.rod && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute left-1/2 top-2 hidden -translate-x-1/2 lg:flex items-center gap-2 rounded-full border border-slate-900/10 bg-abyss/60 px-4 py-2 text-sm text-muted backdrop-blur">
              <MousePointerClick size={15} className="text-gold" /> Choose a rod to begin, then {threeD ? 'drag it' : 'drag it in the diagram'} toward the knob.
            </motion.div>
          )}
          <div className="pointer-events-auto absolute bottom-0 left-1/2 hidden -translate-x-1/2 lg:block">
            <ViewControls />
          </div>
        </div>

        <aside className="scrollbar-thin pointer-events-auto flex w-full shrink-0 flex-col gap-4 lg:w-[350px] lg:overflow-y-auto">
          <StatusPanel />
          <EventLog className="min-h-[220px] lg:flex-1" />
        </aside>
      </div>
    </div>
  );
}
