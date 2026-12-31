import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import './styles.css';
import { App } from './App';
import { applyTheme } from './ui/state';
import { isCloud } from './cloud/config';
import { loadApp } from './data/store';
import { setupPrinting } from './lib/print';

applyTheme();
setupPrinting();
// How much of the page the on-screen keyboard covers, for sheets and the bottom bar.
const vv = window.visualViewport;
if (vv) { const fit = () => document.documentElement.style.setProperty('--kb', `${vv.scale > 1.01 ? 0 : Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop))}px`); vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
const root = createRoot(document.getElementById('root')!);
if (isCloud) void import('./cloud/Gate').then(({ Gate }) => root.render(<HashRouter><Gate><App /></Gate></HashRouter>));
else {
  void loadApp();
  root.render(<HashRouter><App /></HashRouter>);
}
