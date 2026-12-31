import { useEffect, useRef, useState, type ReactNode } from 'react';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, pointerWithin, rectIntersection } from '@dnd-kit/core';
import { ArrowRightLeft } from 'lucide-react';
import { Menu, cx, useIsMobile } from './kit';

interface Props<T> { columns: readonly string[]; items: T[]; columnOf: (t: T) => string; card: (t: T) => ReactNode; onMove: (t: T, col: string) => void; onOpen: (t: T) => void; meta?: (col: string) => ReactNode; nameOf: (t: T) => string }

/** Drag a card between columns, or use its Move menu, which works by keyboard and touch. */
export function Kanban<T extends { id: string }>(p: Props<T>) {
  const mobile = useIsMobile();
  const [active, setActive] = useState<T | null>(null);
  const busiest = p.columns.find((c) => p.items.some((i) => p.columnOf(i) === c)) ?? p.columns[0];
  const [chosen, setCol] = useState('');
  const col = chosen || busiest;
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }));
  const board = useRef<HTMLDivElement>(null);
  // Open on the first stage that holds something, not on a row of empty columns.
  useEffect(() => {
    const el = board.current?.querySelector<HTMLElement>(`[data-column="${busiest}"]`);
    document.querySelector('[data-stage][aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (el && board.current) board.current.scrollLeft = Math.max(0, el.offsetLeft - board.current.offsetLeft - 260);
    // Only on arrival; later moves should not shift the board under the pointer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const inCol = (c: string) => p.items.filter((i) => p.columnOf(i) === c);

  const Tile = ({ item, ghost }: { item: T; ghost?: boolean }) => (
    <div className={cx('group relative rounded-xl border bg-card p-3.5 pr-11 shadow-(--lift) text-left transition-colors hover:border-line-2', ghost && 'rotate-1 border-gold shadow-(--shadow)')}>
      <button type="button" onClick={() => p.onOpen(item)} className="block w-full text-left after:absolute after:inset-0" aria-label={`Open ${p.nameOf(item)}`}>{p.card(item)}</button>
      {!ghost && <div className="absolute right-1 top-1 z-10" onPointerDown={(e) => e.stopPropagation()}>
        <Menu label="Move to" items={p.columns.map((c) => ({ label: c, checked: c === p.columnOf(item), onSelect: () => { if (c !== p.columnOf(item)) p.onMove(item, c); } }))}
          trigger={<button type="button" aria-label={`Move ${p.nameOf(item)}`} title="Move" className="grid size-9 place-items-center rounded-lg text-mute transition hover:bg-raise hover:text-text max-md:size-11"><ArrowRightLeft size={14} aria-hidden /></button>} />
      </div>}
    </div>
  );

  if (mobile) return (
    <div>
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label="Stage">
        {p.columns.map((c) => <button key={c} type="button" data-stage={c} aria-pressed={c === col} onClick={(e) => { setCol(c); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }} className={cx('min-h-11 whitespace-nowrap rounded-full border px-4 text-[13px] font-medium', c === col ? 'border-gold/70 bg-gold-soft text-champagne' : inCol(c).length ? 'text-text' : 'text-mute')}>{c} <span className="num opacity-75">{inCol(c).length}</span></button>)}
      </div>
      {p.meta && <div className="mb-2 text-[13px] text-mute">{p.meta(col)}</div>}
      <div className="space-y-2">{inCol(col).map((i) => <Tile key={i.id} item={i} />)}{!inCol(col).length && <p className="rounded-2xl border border-dashed border-line-2 py-10 text-center text-[13px] text-mute">Nothing in {col}</p>}</div>
    </div>
  );
  return (
    <DndContext sensors={sensors} collisionDetection={(a) => { const x = pointerWithin(a); return x.length ? x : rectIntersection(a); }}
      onDragStart={(e) => setActive(p.items.find((i) => i.id === e.active.id) ?? null)} onDragCancel={() => setActive(null)}
      onDragEnd={(e) => { const c = e.over?.id as string | undefined; if (active && c && c !== p.columnOf(active)) p.onMove(active, c); setActive(null); }}>
      <div ref={board} className="flex gap-3 overflow-x-auto pb-3" tabIndex={0} role="group" aria-label="Board">
        {p.columns.map((c) => (
          <Column key={c} id={c} count={inCol(c).length} meta={p.meta?.(c)}>
            {inCol(c).map((i) => <Draggable key={i.id} id={i.id} hidden={active?.id === i.id}><Tile item={i} /></Draggable>)}
          </Column>
        ))}
      </div>
      <DragOverlay dropAnimation={null}>{active && <Tile item={active} ghost />}</DragOverlay>
    </DndContext>
  );
}
function Column({ id, count, meta, children }: { id: string; count: number; meta?: ReactNode; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section ref={setNodeRef} data-column={id} aria-label={id} className={cx('flex min-h-[55vh] w-66 shrink-0 flex-col rounded-2xl border bg-panel transition-colors', isOver && 'border-gold')}>
      <header className="border-b px-3.5 py-3"><h3 className="flex justify-between text-[14px]">{id}<span className="num font-normal text-mute">{count}</span></h3>{meta && <div className="num text-[13px] text-mute">{meta}</div>}</header>
      <div className="flex-1 space-y-2 p-2.5">{children}</div>
    </section>
  );
}
function Draggable({ id, hidden, children }: { id: string; hidden: boolean; children: ReactNode }) {
  const { setNodeRef, listeners } = useDraggable({ id });
  return <div ref={setNodeRef} {...listeners} data-card={id} className={cx('touch-manipulation', hidden && 'opacity-30')}>{children}</div>;
}
