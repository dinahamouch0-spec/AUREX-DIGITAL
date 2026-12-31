import { useState } from 'react';
import { FileUp, Plus } from 'lucide-react';
import { Button, Mark, Notice, Wordmark } from '@/ui/kit';
import { restoreBackup, startWorkspace } from '@/data/store';
import { isCloud } from '@/cloud/config';
import { act, pickFile } from '@/lib/files';

export function Setup() {
  const [error, setError] = useState('');
  const load = async () => {
    const f = await pickFile('.json,application/json');
    if (!f) return;
    setError('');
    try { await restoreBackup(await f.text()); } catch (e) { setError((e as Error).message); }
  };
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-lg animate-page">
        <div className="flex items-center gap-4"><Mark className="h-9 text-gold" /><Wordmark className="h-4" /></div>
        <h1 className="mt-10 text-[28px] leading-tight tracking-tight">Command Center</h1>
        <p className="mt-2 text-[15px] text-mute">{isCloud ? 'You are signed in. Your records are saved to your private account and appear on every device where you sign in.' : 'Everything you record stays in this browser, on this device. Nothing is uploaded.'}</p>
        <div className="mt-8 divide-y rounded-2xl border bg-card shadow-(--lift)">
          <div className="p-5"><h2 className="text-[15px]">I have a private file</h2><p className="mb-3 mt-0.5 text-mute">Your starter records, or a backup from another device.</p><Button variant="primary" icon={FileUp} onClick={load}>Load a private file</Button></div>
          <div className="p-5"><h2 className="text-[15px]">Start without one</h2><p className="mb-3 mt-0.5 text-mute">Begins with your portfolio links and document templates. You can load a file later.</p><Button icon={Plus} onClick={() => act(() => startWorkspace())}>Start a new workspace</Button></div>
        </div>
        {error && <p role="alert" className="mt-4 text-bad">{error}</p>}
        <div className="mt-6"><Notice>{isCloud ? 'Export a backup from Settings every week. Your account has no automatic backups.' : 'Clearing this browser’s site data deletes these records, and they do not sync between devices. Export a backup regularly from Settings.'}</Notice></div>
      </div>
    </main>
  );
}
