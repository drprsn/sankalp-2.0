import { Hi, sec } from '../lib/texts';
import { motion } from 'framer-motion';
import { ArrowUp, Instagram, Mail, MapPin, Phone, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EVENT, LINKS, NAV } from '../config/event';
import { CONTACTS } from '../data/team';
import { FinishLine } from '../components/Pixel';
import { RegisterButton } from '../components/RegisterButton';
import { Reveal } from '../components/ui';
import { t } from '../lib/time';

export function Cta({ now }: { now: number }) {
  const closed = now > t(EVENT.registrationCloses);
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const data = { title: 'SANKALP 2.0 — 24-hour hackathon at MVGR', text: 'Free Round 1. ₹30,000* prize pool. Register your team!', url: window.location.origin };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* user cancelled */ }
  };
  return (
    <section className="section">
      <div className="container-x">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2.5rem] border-2 border-ink bg-brand-yellow shadow-[0_8px_0_#0B1D30] px-6 py-16 text-center sm:px-16 sm:py-24">
            <div className="grid-bg absolute inset-0 opacity-60" />
            <div className="glow-orb -left-20 -top-20 h-72 w-72 bg-brand-cyan/60" />
            <div className="glow-orb -bottom-20 -right-20 h-72 w-72 bg-brand-blue" />
            <div className="relative">
              <p className="eyebrow">{sec(closed ? 'footerClosed' : 'footer').eyebrow}</p>
              <h2 className="h2 mx-auto mt-5 max-w-3xl"><Hi text={sec(closed ? 'footerClosed' : 'footer').title} /></h2>
              <p className="lead mx-auto">{sec(closed ? 'footerClosed' : 'footer').lead}</p>
              <div className="mt-10 flex flex-wrap justify-center gap-3">
                <RegisterButton now={now} />
                <button onClick={share} className="btn-ghost"><Share2 size={16} /> {copied ? 'Link copied!' : 'Share with your team'}</button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 900);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <>
    <FinishLine />
    <footer className="relative border-t border-white/10 bg-navy-950 pt-16">
      <div className="container-x grid gap-12 pb-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="rounded-2xl bg-snow p-3 shadow-xl"><img src={EVENT.logo} alt="SANKALP 2.0 Hackathon 2027" className="h-20 w-auto sm:h-24" /></span>
            <span className="rounded-2xl bg-snow p-3 shadow-xl"><img src="/logos/mvgr-logo.png" alt="MVGR College of Engineering (Autonomous)" className="h-20 w-auto sm:h-24" /></span>
          </div>
          <p className="mt-6 max-w-sm text-sm text-slate-400">SANKALP 2.0 is organised by {EVENT.institution} — {EVENT.short}, {EVENT.city}.</p>
          <div className="mt-5 inline-flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2">
            <span className="text-xs text-slate-400">{EVENT.partner.label}</span>
            <img src={EVENT.partner.logo} alt="HackerRank" className="h-5 w-auto" />
          </div>
          <div className="mt-3 flex w-fit items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2">
            <span className="text-xs text-slate-400">{EVENT.associate.label}</span>
            <img src={EVENT.associate.logo} alt={EVENT.associate.name} className="h-11 w-auto rounded bg-white p-0.5" />
          </div>
        </div>
        <div>
          <p className="font-display font-semibold">Explore</p>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm text-slate-400">
            {NAV.map((n) => <li key={n.href}><a href={n.href} className="hover:text-white">{n.label}</a></li>)}
            <li><a href="#checklist" className="hover:text-white">Checklist</a></li>
            <li><a href={LINKS.previousEdition} target="_blank" rel="noopener noreferrer" className="hover:text-white">SANKALP 2025</a></li>
          </ul>
        </div>
        <div>
          <p className="font-display font-semibold">Contact &amp; queries</p>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li><a href={`mailto:${LINKS.email}`} className="flex items-center gap-2 hover:text-white"><Mail size={16} className="text-brand-cyan" />{LINKS.email}</a></li>
            <li><a href={LINKS.instagram} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-white"><Instagram size={16} className="text-brand-cyan" />@mvgr_sankalp</a></li>
            {CONTACTS.map((c) => (
              <li key={c.phone}><a href={`tel:${c.phone.replace(/\s/g, '')}`} className="flex items-start gap-2 hover:text-white"><Phone size={16} className="mt-0.5 shrink-0 text-brand-cyan" /><span><span className="text-white">{c.name}</span>{c.role && <span className="text-slate-500"> · {c.role}</span>}<br />{c.phone}</span></a></li>
            ))}
            <li><a href={LINKS.map} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 hover:text-white"><MapPin size={16} className="mt-0.5 shrink-0 text-brand-cyan" />MVGR College of Engineering, Vizianagaram, Andhra Pradesh</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-6">
        <div className="container-x flex flex-col items-center justify-between gap-2 text-center text-xs text-slate-500 lg:flex-row lg:text-left">
          <p>© 2026–2027 SANKALP · MVGR College of Engineering · Designed and developed by <a href="https://drprsnaidu.in/" target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-300 hover:text-brand-cyan">Dr.PRSN</a></p>
          <p className="font-display italic text-slate-300">“{EVENT.footerTagline}”</p>
        </div>
      </div>

      <motion.a
        href="#top" aria-label="Back to top"
        initial={false} animate={{ opacity: show ? 1 : 0, y: show ? 0 : 20, pointerEvents: show ? 'auto' : 'none' }}
        className="fixed bottom-6 right-6 z-40 grid h-12 w-12 place-items-center rounded-full bg-brand-yellow text-ink shadow-lg shadow-brand-cyan/30"
      >
        <ArrowUp size={20} />
      </motion.a>
    </footer>
    </>
  );
}
