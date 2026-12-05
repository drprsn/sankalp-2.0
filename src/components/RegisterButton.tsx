import { ArrowUpRight, Lock } from 'lucide-react';
import { EVENT, LINKS } from '../config/event';
import { registrationOpen } from '../lib/phase';
import { t } from '../lib/time';

export function RegisterButton({ now, compact = false }: { now: number; compact?: boolean }) {
  const size = compact ? '!px-4 !py-2 text-xs' : '';
  if (now > t(EVENT.registrationCloses)) return <span className={`btn-disabled ${size}`}><Lock size={14} /> Registration closed</span>;
  if (now < t(EVENT.registrationOpens)) return <span className={`btn-disabled ${size}`}>Opens 30 Nov</span>;
  if (!LINKS.registration || !registrationOpen(now)) return <span className={`btn-disabled ${size}`}>Form opening soon</span>;
  return (
    <a href={LINKS.registration} target="_blank" rel="noopener noreferrer" className={`btn-primary group ${size}`}>
      Register your team
      <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </a>
  );
}
