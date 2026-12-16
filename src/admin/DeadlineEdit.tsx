import { Loader2, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isoToLocal, localToIso } from '../lib/api';

/** A date + time with Save, to extend a deadline quickly (IST). */
export function DeadlineEdit({ label, value, onSave }: { label: string; value: string; onSave: (iso: string) => Promise<void> }) {
  const [v, setV] = useState(isoToLocal(value)); const [busy, setBusy] = useState(false); const [ok, setOk] = useState(false);
  useEffect(() => { setV(isoToLocal(value)); }, [value]);
  const changed = v && localToIso(v) !== value && isoToLocal(value) !== v;
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span>{label}:</span>
      <input type="datetime-local" className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-xs" value={v} onChange={(e) => { setV(e.target.value); setOk(false); }} />
      <button disabled={!changed || busy} onClick={async () => { setBusy(true); await onSave(localToIso(v)); setBusy(false); setOk(true); }} className="btn-ghost !px-3 !py-1 text-xs disabled:opacity-40">{busy ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />} Save date</button>
      {ok && <span className="text-xs text-brand-lime">Saved</span>}
    </span>
  );
}

