import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import './styles.css';
import { App } from './App';
import { applyTheme } from './ui/state';
import { loadApp } from './data/store';
import { setupPrinting } from './lib/print';

applyTheme();
setupPrinting();
void loadApp();
createRoot(document.getElementById('root')!).render(<HashRouter><App /></HashRouter>);
