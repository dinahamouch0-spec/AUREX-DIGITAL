import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useStore } from './state/store';
import { CHAPTERS } from './content/chapters';
import { guidedSteps } from './state/store';
import { Electroscope2D } from './fallback/Electroscope2D';
import { Intro } from './modes/Intro';
import { Presentation } from './modes/Presentation';
import { Lab } from './modes/Lab';
import { Finale } from './modes/Finale';
import { HelpOverlay } from './ui/HelpOverlay';
import { toggleFullscreen } from './ui/TopBar';
import { labelLayer } from './scene/labelLayer';
import { NARROW_LAB, NARROW_PRESENTATION, useWidth } from './lib/useNarrow';

const LabCanvas = lazy(() => import('./scene/LabCanvas'));

/** The visual stage behind every mode: 3D when possible, a functional 2D diagram otherwise. */
function Stage() {
  const webgl = useStore((s) => s.webgl);
  const force2D = useStore((s) => s.settings.force2D);
  const mode = useStore((s) => s.mode);
  const chapter = useStore((s) => s.chapter);
  const sim = useStore((s) => s.sim);
  const vision = useStore((s) => s.vision);
  const hide = useStore((s) => s.hideRodIdentity);
  const rodLabel = useStore((s) => s.rodLabel);
  const simRev = useStore((s) => s.simRev);
  const earthRelevant = useStore((s) => s.mode === 'lab' || s.guided?.id === 'grounding' || s.guided?.id === 'discharge');
  const threeD = webgl && !force2D;
  const width = useWidth();
  const band = (mode === 'presentation' && width < NARROW_PRESENTATION) || (mode === 'lab' && width < NARROW_LAB);
  // In the lab the header wraps onto two rows on phones, so the 3D band starts below it.
  const bandClass = mode === 'lab' ? 'top-[116px] h-[40vh]' : 'top-0 h-[44vh]';

  if (threeD) {
    return (
      <div className={`fixed inset-x-0 z-0 ${band ? bandClass : 'top-0 h-full'}`}>
        <Suspense fallback={null}>
          <LabCanvas />
        </Suspense>
      </div>
    );
  }
  const visual = CHAPTERS[chapter].visual;
  const right = mode === 'presentation' && !band;
  const faded = right && (visual === 'timeline' || visual === 'applications' || visual === 'limitations');
  return (
    <div className={`fixed inset-x-0 z-0 flex items-center ${band ? `${bandClass} ${mode === 'lab' ? '' : 'pt-14'}` : 'top-0 h-full'} ${right ? 'justify-end pr-[3vw]' : 'justify-center'} transition-opacity ${faded ? 'opacity-30' : ''}`}>
      <Electroscope2D
        sim={sim}
        vision={vision}
        interactive={mode === 'lab' || (mode === 'presentation' && visual === 'experiment')}
        hideRodIdentity={hide}
        rodLabel={rodLabel}
        flowKey={simRev}
        showEarth={earthRelevant}
        className={`${band ? 'h-full w-full' : right ? 'h-[70vh] w-[52vw] md:h-[78vh]' : mode === 'lab' ? 'h-[70vh] w-full max-w-[min(56vw,820px)]' : 'h-[72vh] w-[90vw] max-w-[900px]'}`}
      />
    </div>
  );
}

function ScanOverlay() {
  const visionRev = useStore((s) => s.visionRev);
  const vision = useStore((s) => s.vision);
  const first = useRef(true);
  const [key, setKey] = useState(0);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (vision === 'charge') setKey((k) => k + 1);
  }, [visionRev, vision]);
  if (!key) return null;
  return (
    <div key={key} className="pointer-events-none fixed inset-x-0 top-0 z-[5]">
      <div className="scanline h-[2px] w-full bg-gradient-to-r from-transparent via-[#9cc3ff] to-transparent shadow-[0_0_24px_6px_rgba(59,130,246,.45)]" />
    </div>
  );
}

function isTyping(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  if (!t) return false;
  const tag = t.tagName;
  const type = t.getAttribute('type');
  if (tag === 'INPUT' && (type === 'range' || type === 'checkbox' || type === 'radio')) return false;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
}

export default function App() {
  const mode = useStore((s) => s.mode);
  const [menuOpen, setMenuOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const reduce = useStore((s) => s.settings.reducedMotion);
  const setOverlay = useStore((s) => s.setOverlay);
  useEffect(() => setOverlay(menuOpen || help), [menuOpen, help, setOverlay]);

  // Global keyboard handling for presentation, laboratory and view controls.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const st = useStore.getState();
      const k = e.key;
      const slider = (e.target as HTMLElement | null)?.getAttribute?.('type') === 'range';
      if (isTyping(e) && !(slider && k === 'Escape')) return;
      const onButton = (e.target as HTMLElement | null)?.tagName === 'BUTTON';

      if (k === '?') return setHelp((h) => !h);
      if (k === 'Escape') {
        if (help) return setHelp(false);
        if (menuOpen) return setMenuOpen(false);
        if (st.selectedPart) return st.selectPart(null);
        if (st.mode === 'lab' || st.mode === 'finale') return st.setMode('presentation');
        if (st.mode === 'intro') return st.setMode('presentation');
        if (st.showNotes) return st.toggleNotes();
        return;
      }
      if (help || menuOpen) return;

      if (st.mode === 'intro') {
        if (k === 'Enter' || k === ' ') {
          e.preventDefault();
          st.setMode('presentation');
        }
        return;
      }

      // View controls (all modes)
      const lower = k.toLowerCase();
      if (lower === 'f') return toggleFullscreen();
      if (lower === 'v') return st.setVision(st.vision === 'charge' ? 'realistic' : 'charge');
      if (lower === 'e') return st.setExploded(!st.exploded);
      if (lower === 'i') return st.toggleLabels();
      if (lower === 'o') return st.resetCamera();

      if (st.mode === 'presentation') {
        const g = st.guided;
        const steps = g ? guidedSteps(g) : null;
        if (k === 'ArrowRight' || (k === ' ' && !onButton) || k === 'PageDown') {
          e.preventDefault();
          if (k !== 'PageDown' && g && steps && g.index < steps.length - 1) return st.guidedGo(g.index + 1, true);
          if (st.chapter === CHAPTERS.length - 1) return st.setMode('finale');
          return st.goChapter(st.chapter + 1);
        }
        if (k === 'ArrowLeft' || k === 'PageUp') {
          e.preventDefault();
          if (k !== 'PageUp' && g && g.index > 0) return st.guidedGo(g.index - 1, false);
          return st.goChapter(st.chapter - 1);
        }
        if (k === 'Home') return st.goChapter(0);
        if (k === 'End') return st.goChapter(CHAPTERS.length - 1);
        if (/^[0-9]$/.test(k)) return st.goChapter(k === '0' ? 9 : Number(k) - 1);
        if (lower === 'm') return setMenuOpen(true);
        if (lower === 'n') return st.toggleNotes();
        if (lower === 'l') return st.setMode('lab');
        if (lower === 'c') {
          st.setLabTab('challenge');
          return st.setMode('lab');
        }
        return;
      }

      if (st.mode === 'lab') {
        const restricted = st.labTab === 'challenge';
        const guidedTab = st.labTab === 'guided';
        if (guidedTab && st.guided && (k === 'ArrowRight' || k === 'ArrowLeft')) {
          e.preventDefault();
          const steps = guidedSteps(st.guided);
          if (k === 'ArrowRight' && st.guided.index < steps.length - 1) st.guidedGo(st.guided.index + 1, true);
          if (k === 'ArrowLeft' && st.guided.index > 0) st.guidedGo(st.guided.index - 1, false);
          return;
        }
        if ((k === 'ArrowRight' || k === 'ArrowLeft') && st.sim.rod && !slider) {
          e.preventDefault();
          const delta = k === 'ArrowRight' ? 0.05 : -0.05;
          st.dispatch({ type: 'setProximity', value: Math.round((st.sim.proximity + delta) * 100) / 100 });
          return;
        }
        if (lower === 'r') return void st.dispatch({ type: 'removeRod' });
        if (restricted) return;
        if (k === '1') return void st.dispatch({ type: 'selectRod', polarity: 'negative' });
        if (k === '2') return void st.dispatch({ type: 'selectRod', polarity: 'positive' });
        if (k === '0') return void st.dispatch({ type: 'reset' });
        if (lower === 't') return void st.dispatch(st.sim.touching ? { type: 'separate' } : { type: 'touch' });
        if (lower === 'g') return void st.dispatch({ type: st.sim.grounded ? 'disconnectGround' : 'connectGround' });
      }

      if (st.mode === 'finale' && (k === 'ArrowLeft' || k === 'PageUp')) st.setMode('presentation');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [help, menuOpen]);

  return (
    <div className={`relative h-full w-full ${reduce ? 'motion-reduce' : ''}`}>
      <Stage />
      <div ref={(el) => { labelLayer.current = el; }} className="pointer-events-none fixed inset-0 z-[3] overflow-hidden" aria-hidden={false} />
      <div className="tech-grid pointer-events-none fixed inset-0 z-[1] opacity-70" />
      <div className="vignette pointer-events-none fixed inset-0 z-[2]" />
      <ScanOverlay />
      <AnimatePresence mode="wait">
        {mode === 'intro' && <Intro key="intro" />}
        {mode === 'presentation' && <Presentation key="presentation" menuOpen={menuOpen} setMenuOpen={setMenuOpen} />}
        {mode === 'lab' && <Lab key="lab" />}
        {mode === 'finale' && <Finale key="finale" />}
      </AnimatePresence>
      <AnimatePresence>{help && <HelpOverlay onClose={() => setHelp(false)} />}</AnimatePresence>
    </div>
  );
}
