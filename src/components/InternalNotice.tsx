import { GraduationCap } from 'lucide-react';
import { sec } from '../lib/texts';

/** "MVGR students only" notice. Text is editable in Admin → Content → Section headings & texts → Internal hackathon notice. */
export function InternalNotice({ variant = 'box' }: { variant?: 'pill' | 'box' }) {
  const t = sec('notice');
  if (!t.title && !t.lead) return null;
  if (variant === 'pill') return (
    <p className="inline-flex max-w-xl items-start gap-2 rounded-2xl border-2 border-ink bg-brand-yellow px-4 py-2 text-sm font-semibold text-ink shadow-[3px_3px_0_#0B1D30]" role="note">
      <GraduationCap size={18} className="mt-0.5 shrink-0" />
      <span><b className="uppercase tracking-wide">Internal hackathon · {t.title}.</b> <span className="font-normal">{t.lead}</span></span>
    </p>
  );
  return (
    <div className="flex items-start gap-3 rounded-2xl border-2 border-ink bg-brand-yellow p-4 text-ink shadow-[4px_4px_0_#0B1D30]" role="note">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-ink bg-snow"><GraduationCap size={20} /></span>
      <div><p className="font-head font-bold uppercase tracking-wide">Internal hackathon · {t.title}</p><p className="mt-1 text-sm">{t.lead}</p></div>
    </div>
  );
}
