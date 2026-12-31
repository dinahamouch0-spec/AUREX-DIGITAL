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
const root = createRoot(document.getElementById('root')!);
if (isCloud) void import('./cloud/Gate').then(({ Gate }) => root.render(<HashRouter><Gate><App /></Gate></HashRouter>));
else {
  void loadApp();
  root.render(<HashRouter><App /></HashRouter>);
}
