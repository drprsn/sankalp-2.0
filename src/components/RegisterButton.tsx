import { ArrowRight, ArrowUpRight, Lock } from 'lucide-react';
import { EVENT, LINKS } from '../config/event';
import { SHORTLISTED } from '../data/results';
import { apiReady, PUBLIC } from '../lib/api';
import { registrationForced, registrationOpen, resultsOut } from '../lib/phase';
import { t } from '../lib/time';

export function RegisterButton({ now, compact = false }: { now: number; compact?: boolean }) {
  const size = compact ? '!px-4 !py-2 text-xs' : '';
  if (now > t(EVENT.registrationCloses)) {
    if ((PUBLIC.resultsOut || resultsOut(now)) && SHORTLISTED.length > 0 && now < t(EVENT.start))
      return <a href="#results" className={`btn-primary ${size}`}>See shortlisted teams <ArrowRight size={16} /></a>;
    return <span className={`btn-disabled ${size}`}><Lock size={14} /> Registration closed</span>;
  }
  if (now < t(EVENT.registrationOpens) && !registrationForced()) return <span className={`btn-disabled ${size}`}>Opens 10 Dec</span>;
  const href = apiReady() ? '#register' : LINKS.registration;
  if (!href || !registrationOpen(now) || (EVENT as { registrationPaused?: boolean }).registrationPaused) return <span className={`btn-disabled ${size}`}>Form opening soon</span>;
  const external = href.startsWith('http');
  return (
    <a href={href} target={external ? '_blank' : undefined} rel="noopener noreferrer" className={`btn-primary group ${size}`}>
      Register your team
      <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </a>
  );
}
