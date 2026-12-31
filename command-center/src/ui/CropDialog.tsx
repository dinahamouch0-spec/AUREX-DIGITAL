import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Button, Modal } from './kit';

const RATIO = 16 / 9, OUT = 1920;
/** Frame a photo by dragging and zooming. The result is one ordinary image, kept with the workspace. */
export function CropDialog({ file, onClose, onDone }: { file: File; onClose: () => void; onDone: (dataUrl: string) => void }) {
  const frame = useRef<HTMLDivElement>(null), img = useRef<HTMLImageElement>(null), grab = useRef<{ x: number; y: number } | null>(null);
  const [src, setSrc] = useState(''), [size, setSize] = useState({ w: 0, h: 0 }), [zoom, setZoom] = useState(1), [bad, setBad] = useState(false);
  /** Where the middle of the frame sits on the photo, from 0 to 1. */
  const [at, setAt] = useState({ x: 0.5, y: 0.5 });
  useEffect(() => { const u = URL.createObjectURL(file); setSrc(u); return () => URL.revokeObjectURL(u); }, [file]);
  // The part of the photo inside the frame, in photo pixels.
  const w = size.w ? Math.min(size.w, size.h * RATIO) / zoom : 1, h = w / RATIO;
  const cx = Math.min(1 - w / 2 / (size.w || 1), Math.max(w / 2 / (size.w || 1), at.x)), cy = Math.min(1 - h / 2 / (size.h || 1), Math.max(h / 2 / (size.h || 1), at.y));
  const move = (dx: number, dy: number) => { const k = w / (frame.current?.clientWidth || 1); setAt({ x: cx - (dx * k) / size.w, y: cy - (dy * k) / size.h }); };
  const down = (e: PointerEvent) => { grab.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); };
  const drag = (e: PointerEvent) => { if (!grab.current) return; move(e.clientX - grab.current.x, e.clientY - grab.current.y); grab.current = { x: e.clientX, y: e.clientY }; };
  const save = () => {
    const c = document.createElement('canvas'); c.width = Math.min(OUT, Math.round(w)); c.height = Math.round(c.width / RATIO);
    c.getContext('2d')!.drawImage(img.current!, cx * size.w - w / 2, cy * size.h - h / 2, w, h, 0, 0, c.width, c.height);
    onDone(c.toDataURL('image/jpeg', 0.86));
  };
  return (
    <Modal wide open onClose={onClose} title="Frame your photo" sub="Drag to position it, and zoom to crop" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!size.w || bad} onClick={save}>Use photo</Button></>}>
      {bad ? <p role="alert">That image could not be read. Choose a PNG, JPEG or WebP photo.</p> : <>
        <div ref={frame} role="group" aria-label="Photo position. Use the arrow keys to move it." tabIndex={0} onPointerDown={down} onPointerMove={drag} onPointerUp={() => { grab.current = null; }} onPointerCancel={() => { grab.current = null; }}
          onKeyDown={(e) => { const s = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (s) { e.preventDefault(); move(s[0], s[1]); } }}
          className="relative aspect-video cursor-grab touch-none select-none overflow-hidden rounded-xl bg-black active:cursor-grabbing">
          {src && <img ref={img} src={src} alt="" draggable={false} onError={() => setBad(true)} onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} className="absolute left-0 top-0 max-w-none origin-top-left" style={size.w ? { width: `${(size.w / w) * 100}%`, transform: `translate(${-(cx - w / 2 / size.w) * 100}%, ${-(cy - h / 2 / size.h) * 100}%)` } : { opacity: 0 }} />}
        </div>
        <label className="mt-4 flex items-center gap-4 text-[14px]">Zoom<input type="range" min={1} max={4} step={0.05} value={zoom} onChange={(e) => setZoom(+e.target.value)} className="h-8 flex-1 accent-(--gold)" /></label>
        {size.w > 0 && w < 900 && <p className="mt-2 text-[13px] text-warn">This crop is small and may look soft on a large screen.</p>}
      </>}
    </Modal>
  );
}
