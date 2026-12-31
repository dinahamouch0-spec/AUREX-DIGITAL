import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useSettings } from '@/data/store';
import { patch } from '@/data/actions';
import { act } from '@/lib/files';
import { Button, Card, cx } from './kit';

/** The end time is remembered rather than counted, so the timer is right again after the phone was locked. */
const useTimer = create<{ ends: number; left: number }>(() => ({ ends: 0, left: 0 }));
export function FocusTimer() {
  const s = useSettings(), { ends, left } = useTimer(), full = s.timerMinutes * 60_000;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!ends) return; const tick = () => setNow(Date.now()); tick(); const t = setInterval(tick, 500); document.addEventListener('visibilitychange', tick); return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); }; }, [ends]);
  const rest = ends ? Math.max(0, ends - now) : left || full, done = ends > 0 && rest === 0, running = ends > 0 && !done, sec = Math.ceil(rest / 1000);
  const start = () => { setNow(Date.now()); useTimer.setState({ ends: Date.now() + (done ? full : rest), left: 0 }); };
  return <Card title="Focus timer" action={<select aria-label="Timer length" className="input !w-auto md:!min-h-9 md:!py-1 !text-[14px]" disabled={running} value={s.timerMinutes} onChange={(e) => { useTimer.setState({ ends: 0, left: 0 }); void act(() => patch('settings', s, { timerMinutes: +e.target.value })); }}>{[...new Set([5, 15, 25, 45, 60, 90, s.timerMinutes])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m} minutes</option>)}</select>}>
    <p className={cx('figure text-center text-[64px] leading-none', running && 'text-champagne')} role="timer">{String(Math.floor(sec / 60)).padStart(2, '0')}:{String(sec % 60).padStart(2, '0')}</p>
    <p className="mt-2 min-h-5 text-center text-[14px] text-mute" role="status">{done ? 'Time is up. Take a break.' : ''}</p>
    <div className="mt-3 flex justify-center gap-2"><Button variant={running ? 'secondary' : 'primary'} icon={running ? Pause : Play} onClick={running ? () => useTimer.setState({ ends: 0, left: rest }) : start}>{running ? 'Pause' : done ? 'Start again' : left ? 'Continue' : 'Start'}</Button>{(running || left > 0 || done) && <Button icon={RotateCcw} onClick={() => useTimer.setState({ ends: 0, left: 0 })}>Reset</Button>}</div>
    <p className="mt-4 text-center text-[13px] text-mute">It keeps the right time if you leave the app, but it cannot alert you while the app is closed or the phone is locked.</p>
  </Card>;
}
