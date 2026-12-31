import { Plus, X } from 'lucide-react';

/** One time slot: date (YYYY-MM-DD) and from / to times (HH:MM, 24-hour). "to" before "from" means it ends the next day. */
export type Slot = { date: string; from: string; to: string };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtTime = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); if (!m) return '';
  const h = Number(m[1]); return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
};
export const fmtDate = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}` : ''; };
export const fmtSlot = (s: Slot) => [fmtDate(s.date), [fmtTime(s.from), fmtTime(s.to)].filter(Boolean).join(' – ')].filter(Boolean).join(', ');
export const fmtSlots = (list?: Slot[]) => (list ?? []).map(fmtSlot).filter(Boolean).join('; ');
/** Keeps only slots that have at least a date or a time. */
export const cleanSlots = (list?: Slot[]) => (list ?? []).filter((s) => s.date || s.from || s.to);

const box = 'rounded-md border border-white/15 bg-white/5 px-1.5 py-1 text-xs text-white [color-scheme:dark] focus:border-brand-cyan/70 focus:outline-none';

/** Date picker + from / to time pickers, as many slots as needed. */
export function SlotEditor({ value, onChange, defDate = '2027-01-08', addLabel = 'Add shift' }: { value?: Slot[]; onChange: (v: Slot[]) => void; defDate?: string; addLabel?: string }) {
  const list = value ?? [];
  const put = (i: number, p: Partial<Slot>) => onChange(list.map((s, j) => (j === i ? { ...s, ...p } : s)));
  return (
    <div className="space-y-1">
      {list.map((s, i) => (
        <div key={i} className="flex flex-wrap items-center gap-1">
          <input type="date" className={box} value={s.date} onChange={(e) => put(i, { date: e.target.value })} aria-label="Date" />
          <input type="time" className={box} value={s.from} onChange={(e) => put(i, { from: e.target.value })} aria-label="From" />
          <span className="text-[11px] text-slate-400">to</span>
          <input type="time" className={box} value={s.to} onChange={(e) => put(i, { to: e.target.value })} aria-label="To" />
          <button type="button" onClick={() => onChange(list.filter((_, j) => j !== i))} className="rounded p-0.5 text-slate-400 hover:text-red-300" aria-label="Remove slot" title="Remove"><X size={12} /></button>
        </div>))}
      <button type="button" onClick={() => onChange([...list, { date: list[list.length - 1]?.date || defDate, from: '', to: '' }])} className="inline-flex items-center gap-1 rounded border border-dashed border-white/20 px-1.5 py-0.5 text-[11px] text-slate-300 hover:border-brand-cyan/60"><Plus size={11} /> {addLabel}</button>
    </div>
  );
}
