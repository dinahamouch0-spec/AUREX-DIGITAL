import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, FlaskConical, LayoutGrid, NotebookPen, Sparkles, X } from 'lucide-react';
import { CHAPTERS, type Chapter } from '../content/chapters';
import { useStore } from '../state/store';
import { INITIAL_STATE } from '../physics/engine';
import { Btn, IconBtn, Segmented } from '../ui/primitives';
import { FullscreenButton, Wordmark } from '../ui/TopBar';
import { SettingsMenu, SoundToggle } from '../ui/SettingsMenu';
import { Timeline } from '../ui/Timeline';
import { ComponentsPanel } from '../ui/ComponentsPanel';
import { GuidedPanel } from '../ui/GuidedPanel';
import { InfoGrid } from '../ui/InfoGrid';
import { VisionToggle } from '../ui/VisionToggle';
import { ViewControls, useAutoReassemble } from '../ui/ViewControls';
import { chargeSign } from '../physics/engine';
import { NARROW_PRESENTATION, useWidth } from '../lib/useNarrow';

const ease = [0.22, 1, 0.36, 1] as const;

function PrincipleWidget() {
  const sim = useStore((s) => s.sim);
  const dispatch = useStore((s) => s.dispatch);
  const q = chargeSign(sim.netCharge);
  return (
    <div className="space-y-4">
      <VisionToggle size="lg" />
      <div>
        <div className="label-mono mb-2 !text-[10px]">Give both leaves the same charge</div>
        <Segmented
          label="Electroscope charge"
          value={q}
          onChange={(v) => dispatch({ type: 'preset', netCharge: v === 'neutral' ? 0 : v === 'negative' ? -8 : 8 })}
          options={[
            { value: 'neutral', label: 'Neutral' },
            { value: 'negative', label: '− Negative', tone: 'minus' },
            { value: 'positive', label: '+ Positive', tone: 'plus' },
          ]}
        />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-ink/85">
        <span className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-plus text-xs font-bold">+</span>Fixed positive charge (cannot move)</span>
        <span className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-minus text-xs font-bold">−</span>Electron (free to move)</span>
      </div>
      <p className="text-[13px] text-muted">Symbols are illustrations of where charge is, not individual particles or measured amounts.</p>
    </div>
  );
}

function ChapterBody({ ch }: { ch: Chapter }) {
  switch (ch.visual) {
    case 'timeline':
      return <Timeline />;
    case 'components':
      return <ComponentsPanel large />;
    case 'principle':
      return <PrincipleWidget />;
    case 'experiment':
      return <GuidedPanel ids={ch.experiments!} large />;
    case 'applications':
      return <InfoGrid kind="applications" />;
    case 'limitations':
      return <InfoGrid kind="limitations" />;
    default:
      return null;
  }
}

function ChapterMenu({ onClose }: { onClose: () => void }) {
  const goChapter = useStore((s) => s.goChapter);
  const current = useStore((s) => s.chapter);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pointer-events-auto fixed inset-0 z-[70] overflow-y-auto bg-abyss/85 p-8 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Chapters"
    >
      <div className="mx-auto max-w-6xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-8 flex items-center justify-between">
          <h2 className="font-serif text-5xl text-ink">Chapters</h2>
          <IconBtn label="Close menu (Esc)" onClick={onClose}>
            <X size={18} />
          </IconBtn>
        </div>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CHAPTERS.map((c, i) => (
            <motion.li key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <button
                type="button"
                onClick={() => {
                  goChapter(i);
                  onClose();
                }}
                className={`flex h-full w-full flex-col rounded-2xl border p-5 text-left transition-all ${
                  i === current ? 'border-gold bg-gold/12' : 'border-slate-900/10 bg-slate-900/[0.03] hover:border-slate-900/25 hover:bg-slate-900/[0.06]'
                }`}
              >
                <span className="font-serif text-4xl text-gold-bright">{c.number}</span>
                <span className="mt-3 text-lg font-semibold leading-tight text-ink">{c.title}</span>
                <span className="mt-1 text-sm text-muted">{c.kicker}</span>
              </button>
            </motion.li>
          ))}
        </ol>
      </div>
    </motion.div>
  );
}

export function Presentation({ menuOpen, setMenuOpen }: { menuOpen: boolean; setMenuOpen: (v: boolean) => void }) {
  const chapter = useStore((s) => s.chapter);
  const goChapter = useStore((s) => s.goChapter);
  const setMode = useStore((s) => s.setMode);
  const showNotes = useStore((s) => s.showNotes);
  const toggleNotes = useStore((s) => s.toggleNotes);
  const ch = CHAPTERS[chapter];
  useAutoReassemble();
  const narrow = useWidth() < NARROW_PRESENTATION;

  // Chapter entry: put the simulation and visualization into the state the chapter needs.
  useEffect(() => {
    const st = useStore.getState();
    if (ch.visual === 'principle') {
      st.setSim({ ...INITIAL_STATE, netCharge: -8 });
    } else if (ch.visual !== 'experiment') {
      st.setSim(INITIAL_STATE);
    }
    st.setVision(ch.vision);
  }, [chapter, ch.visual, ch.vision]);

  const wide = ch.visual === 'timeline' || ch.visual === 'applications' || ch.visual === 'limitations';
  const isLast = chapter === CHAPTERS.length - 1;
  const totalSec = CHAPTERS.reduce((a, c) => a + c.seconds, 0);
  const elapsed = CHAPTERS.slice(0, chapter).reduce((a, c) => a + c.seconds, 0);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col">
      {/* top bar */}
      <header className="pointer-events-auto flex items-center gap-2 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4 lg:px-10">
        <Wordmark onClick={() => goChapter(0)} />
        <div className="hidden flex-1 items-center justify-center gap-3 md:flex">
          <span className="label-mono">Chapter {ch.number} / 10</span>
          <span className="h-px w-8 bg-slate-900/15" />
          <span className="label-mono !text-ink/80">{ch.title}</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Btn tone="gold" icon={<FlaskConical size={16} />} onClick={() => setMode('lab')} kbd="L" title="3D Laboratory" aria-label="3D Laboratory" className="!px-3 sm:!px-4">
            <span className="hidden sm:inline">3D Laboratory</span>
          </Btn>
          <IconBtn label="Chapter menu (M)" onClick={() => setMenuOpen(true)}>
            <LayoutGrid size={17} />
          </IconBtn>
          <IconBtn label="Presenter notes (N)" active={showNotes} onClick={toggleNotes} className="max-sm:!hidden">
            <NotebookPen size={17} />
          </IconBtn>
          <span className="max-sm:hidden"><SoundToggle /></span>
          <SettingsMenu />
          <span className="max-sm:hidden"><FullscreenButton /></span>
        </div>
      </header>

      {/* chapter content */}
      <main className={`relative min-h-0 flex-1 ${narrow ? 'mt-[calc(44vh-64px)] border-t hairline bg-abyss/95 backdrop-blur' : ''}`}>
        <AnimatePresence mode="wait">
          <motion.section
            key={ch.id}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24, transition: { duration: 0.25 } }}
            transition={{ duration: 0.6, ease }}
            className={`scrollbar-thin pointer-events-auto absolute inset-y-0 left-0 overflow-y-auto px-5 pb-8 pt-4 sm:px-6 sm:pt-2 lg:px-12 ${wide ? 'w-full max-w-[1100px] xl:w-[64vw]' : 'w-full md:w-[50vw] xl:w-[44vw]'}`}
            aria-labelledby={`ch-${ch.id}`}
          >
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.5, ease }} className="flex items-center gap-4">
              <span className="font-serif text-[44px] leading-none text-gold-bright/90 sm:text-[64px] lg:text-[84px]">{ch.number}</span>
              <span className="mt-3 flex flex-col">
                <span className="label-mono !text-gold">{ch.kicker}</span>
                <span className="mt-2 block h-px w-24 bg-gradient-to-r from-gold to-transparent" />
              </span>
            </motion.div>
            <motion.h1
              id={`ch-${ch.id}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, duration: 0.6, ease }}
              className="mt-2 font-serif text-[38px] leading-[1.02] tracking-tight text-ink sm:mt-3 sm:text-[46px] lg:text-[64px] 2xl:text-[76px]"
            >
              {ch.title}
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22, duration: 0.6, ease }} className="mt-3 max-w-2xl text-lg leading-relaxed text-ink/90 sm:mt-4 sm:text-xl lg:text-[24px]">
              {ch.lead}
            </motion.p>
            {ch.points.length > 0 && (
              <ul className="mt-6 max-w-2xl space-y-3">
                {ch.points.map((p, i) => (
                  <motion.li
                    key={p}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.09, duration: 0.5, ease }}
                    className="flex gap-3 text-[16px] leading-relaxed text-ink/80 sm:gap-4 sm:text-[17px] lg:text-[19px]"
                  >
                    <span className="mt-[0.7em] block h-px w-5 shrink-0 bg-gold" />
                    {p}
                  </motion.li>
                ))}
              </ul>
            )}
            {ch.visual !== 'hero' && (
              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6, ease }} className="mt-8 max-w-3xl">
                <ChapterBody ch={ch} />
              </motion.div>
            )}
            {ch.visual === 'hero' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-10 flex flex-wrap gap-3">
                <VisionToggle size="lg" />
              </motion.div>
            )}
          </motion.section>
        </AnimatePresence>

        {(ch.visual === 'components' || ch.visual === 'hero' || ch.visual === 'principle') && (
          <div className="pointer-events-auto absolute bottom-6 right-6 hidden md:block">
            <ViewControls />
          </div>
        )}

        {/* presenter notes */}
        <AnimatePresence>
          {showNotes && (
            <motion.aside
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="glass pointer-events-auto absolute bottom-6 right-6 z-20 w-[min(420px,90vw)] rounded-2xl p-5 md:bottom-24"
              aria-label="Presenter notes"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="label-mono !text-gold">Presenter notes · ~{ch.seconds}s</span>
                <button type="button" onClick={toggleNotes} aria-label="Hide notes" className="text-muted hover:text-ink">
                  <X size={15} />
                </button>
              </div>
              <ul className="space-y-2 text-[15px] leading-relaxed text-ink/85">
                {ch.notes.map((n) => (
                  <li key={n} className="flex gap-2">
                    <span className="text-gold">›</span>
                    {n}
                  </li>
                ))}
              </ul>
              <div className="mt-3 font-mono text-[11px] text-muted">
                Elapsed plan: {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')} of {Math.floor(totalSec / 60)}:{String(totalSec % 60).padStart(2, '0')}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </main>

      {/* progress + navigation */}
      <footer className={`pointer-events-auto flex items-center gap-3 px-4 pb-4 pt-2 sm:gap-4 sm:px-6 sm:pb-5 lg:px-10 ${narrow ? 'bg-abyss/95' : ''}`}>
        <IconBtn label="Previous chapter" onClick={() => goChapter(chapter - 1)} disabled={chapter === 0} className="disabled:opacity-30">
          <ChevronLeft size={18} />
        </IconBtn>
        <nav className="flex flex-1 items-center gap-1.5" aria-label="Chapter progress">
          {CHAPTERS.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => goChapter(i)}
              aria-label={`Chapter ${c.number}: ${c.title}`}
              aria-current={i === chapter ? 'step' : undefined}
              className="group relative flex-1 py-2"
              style={{ flexGrow: c.seconds }}
            >
              <span className={`block h-[3px] rounded-full transition-all duration-500 ${i < chapter ? 'bg-gold/60' : i === chapter ? 'bg-gold-bright shadow-[0_0_10px_#F0D38A]' : 'bg-slate-900/12 group-hover:bg-slate-900/30'}`} />
              <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-surface px-2 py-1 font-mono text-[10px] text-ink group-hover:block">
                {c.number} · {c.title}
              </span>
            </button>
          ))}
        </nav>
        {isLast ? (
          <Btn tone="gold" icon={<Sparkles size={15} />} onClick={() => setMode('finale')}>
            Conclusion
          </Btn>
        ) : (
          <IconBtn label="Next chapter" onClick={() => goChapter(chapter + 1)}>
            <ChevronRight size={18} />
          </IconBtn>
        )}
      </footer>

      <AnimatePresence>{menuOpen && <ChapterMenu onClose={() => setMenuOpen(false)} />}</AnimatePresence>
    </div>
  );
}
