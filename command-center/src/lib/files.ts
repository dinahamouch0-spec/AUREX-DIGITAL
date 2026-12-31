import { toast } from 'sonner';

export function download(name: string, content: string | Blob, type = 'application/json') {
  const url = URL.createObjectURL(typeof content === 'string' ? new Blob([content], { type: `${type};charset=utf-8` }) : content);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
export const downloadCsv = (name: string, csv: string) => { download(name, csv, 'text/csv'); toast.success(`${name} downloaded`); };

export function pickFile(accept: string): Promise<File | null> {
  return new Promise((done) => {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept });
    i.onchange = () => done(i.files?.[0] ?? null);
    i.oncancel = () => done(null);
    i.click();
  });
}
/** Shrinks a photo so it fits comfortably in the database and in backups. */
export async function readImage(file: File, max = 1600): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error('Choose a PNG, JPEG, WebP or GIF image.');
  if (file.size > 25e6) throw new Error('That image is larger than 25 MB.');
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('That image could not be read.'); });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.84);
}
/** Run an action, report failure in plain words, and offer Undo when there is one. */
export async function act(run: () => Promise<unknown>, done?: string) {
  try {
    const r = await run();
    const undo = typeof r === 'function' ? r : (r as { undo?: () => Promise<void> } | undefined)?.undo;
    if (done) toast.success(done, undo ? { action: { label: 'Undo', onClick: () => { void act(undo as () => Promise<void>, 'Undone'); } } } : undefined);
    return true;
  } catch (e) { toast.error((e as Error).message || 'That did not work.'); return false; }
}

declare const __IMAGES__: Record<string, string>;
/** Bundled pictures are files beside the app, or embedded data in the standalone file. */
export const imageSrc = (src: string) => __IMAGES__[src] ?? src;
