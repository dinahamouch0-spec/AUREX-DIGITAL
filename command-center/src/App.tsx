import { Component, lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { Toaster } from 'sonner';
import { useApp } from '@/data/store';
import { Shell } from '@/layout/Shell';
import { Setup } from '@/pages/Setup';
import { ClashHost, ConfirmHost, FormHost } from '@/entities/dialogs';
import { Button, Mark, PageSkeleton } from '@/ui/kit';
import { useUi } from '@/ui/state';

const Overview = lazy(() => import('@/pages/Overview'));
const Founder = lazy(() => import('@/pages/Founder'));
const Clients = lazy(() => import('@/pages/Clients'));
const ClientPage = lazy(() => import('@/pages/ClientPage'));
const Pipeline = lazy(() => import('@/pages/Pipeline'));
const Projects = lazy(() => import('@/pages/Projects'));
const ProjectPage = lazy(() => import('@/pages/ProjectPage'));
const Tasks = lazy(() => import('@/pages/Tasks'));
const Calendar = lazy(() => import('@/pages/Calendar'));
const Finance = lazy(() => import('@/pages/Finance'));
const Invoices = lazy(() => import('@/pages/Invoices'));
const InvoicePage = lazy(() => import('@/pages/InvoicePage'));
const Documents = lazy(() => import('@/pages/Documents'));
const DocumentPage = lazy(() => import('@/pages/DocumentPage'));
const Upwork = lazy(() => import('@/pages/Upwork'));
const Portfolio = lazy(() => import('@/pages/Portfolio'));
const Analytics = lazy(() => import('@/pages/Analytics'));
const Goals = lazy(() => import('@/pages/Goals'));
const BlackBeast = lazy(() => import('@/pages/BlackBeast'));
const Settings = lazy(() => import('@/pages/Settings'));
const Personal = lazy(() => import('@/pages/Personal'));

class Boundary extends Component<{ children: ReactNode }, { error: string }> {
  state = { error: '' };
  static getDerivedStateFromError(e: Error) { return { error: e.message || 'Unknown error' }; }
  render() {
    return this.state.error ? <Trouble title="This page could not be shown" detail={this.state.error} /> : this.props.children;
  }
}
const Trouble = ({ title, detail }: { title: string; detail: string }) => (
  <div className="grid min-h-[60dvh] place-items-center p-6 text-center">
    <div className="max-w-md"><Mark className="mx-auto mb-5 h-7 text-gold" /><h1 className="text-xl">{title}</h1><p className="mt-2 text-mute">{detail}</p><p className="mt-2 text-mute">Your saved records have not been changed.</p><Button variant="primary" className="mt-5" onClick={() => location.reload()}>Reload</Button></div>
  </div>
);

export function App() {
  const { status, error } = useApp();
  const theme = useUi((s) => s.theme);
  useUi((s) => s.masked); // hiding or showing amounts redraws everything, without losing what is being typed
  const { pathname } = useLocation();
  return (
    <>
      {status === 'loading' && <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading"><Mark className="h-8 animate-pulse-soft text-gold" /></div>}
      {status === 'error' && <Trouble title="Your data could not be opened" detail={error} />}
      {status === 'setup' && <Setup />}
      {status === 'ready' && (
        <Shell>
          <Boundary key={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <div className="animate-page">
                <Routes>
                  <Route path="/" element={<Overview />} />
                  <Route path="/founder" element={<Founder />} />
                  <Route path="/clients" element={<Clients />} />
                  <Route path="/clients/:id" element={<ClientPage />} />
                  <Route path="/pipeline" element={<Pipeline />} />
                  <Route path="/projects" element={<Projects />} />
                  <Route path="/projects/:id" element={<ProjectPage />} />
                  <Route path="/tasks" element={<Tasks />} />
                  <Route path="/calendar" element={<Calendar />} />
                  <Route path="/finance" element={<Finance />} />
                  <Route path="/invoices" element={<Invoices />} />
                  <Route path="/invoices/:id" element={<InvoicePage />} />
                  <Route path="/documents" element={<Documents />} />
                  <Route path="/documents/:id" element={<DocumentPage />} />
                  <Route path="/upwork" element={<Upwork />} />
                  <Route path="/portfolio" element={<Portfolio />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/goals" element={<Goals />} />
                  <Route path="/black-beast" element={<BlackBeast />} />
                  <Route path="/personal" element={<Personal />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
            </Suspense>
          </Boundary>
        </Shell>
      )}
      <FormHost />
      <ConfirmHost />
      <ClashHost />
      <Toaster theme={theme} position="bottom-right" mobileOffset={{ bottom: 'calc(76px + env(safe-area-inset-bottom))' }} toastOptions={{ style: { background: 'var(--panel)', borderColor: 'var(--line-2)', color: 'var(--text)', fontFamily: 'inherit' } }} />
    </>
  );
}
