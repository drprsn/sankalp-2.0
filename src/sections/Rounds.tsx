import { FileText, Laptop, Presentation, Trophy, Wallet } from 'lucide-react';
import { EVENT, LINKS, PPT_STRUCTURE } from '../config/event';
import { LinkButton, Reveal, SectionHead, TiltCard } from '../components/ui';
import { inr } from '../lib/time';

const STEPS = [
  { icon: FileText, n: '01', title: 'Register', when: '10 – 15 Dec', text: 'Team leader fills the form, picks one screening problem statement from this website and uploads the PPT made in the official template.' },
  { icon: Presentation, n: '02', title: 'Screening', when: '16 – 18 Dec', text: 'Industry experts evaluate every PPT. Shortlisted teams are announced on 19 Dec by email.' },
  { icon: Wallet, n: '03', title: 'Confirm your place', when: '19 – 23 Dec', text: `Shortlisted teams pay ${inr(EVENT.feePerParticipant)} per member in one payment and join the official WhatsApp group.` },
  { icon: Laptop, n: '04', title: 'Hack for 24 hours', when: '8 – 9 Jan', text: 'Original problem statements revealed on the day — same count for every department. Build from scratch, with four reviews.' },
  { icon: Trophy, n: '05', title: 'Demo & win', when: '9 Jan', text: 'Code freeze at 2:00 PM, submit GitHub link, demonstrate to judges, celebrate at the valedictory.' },
];

const PASTEL = ['#F9FFA5', '#FEAAC0', '#C5EFFF', '#DCD0FE', '#C8F5D8'];

export function Rounds() {
  return (
    <section id="rounds" className="section bg-gradient-to-b from-transparent via-navy-900/50 to-transparent">
      <div className="container-x">
        <SectionHead center eyebrow="05 · How it works" title={<>Two rounds. <span className="text-gradient">Five steps.</span></>} lead="Round 1 is free and online. Round 2 is the 24-hour hackathon on campus." />

        <div className="relative mt-16 grid gap-5 md:grid-cols-5">
          <div className="absolute left-0 right-0 top-[52px] hidden h-px bg-gradient-to-r from-transparent via-brand-cyan/40 to-transparent md:block" aria-hidden />
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.1}>
              <TiltCard className="h-full rounded-3xl p-6 text-center text-ink shadow-[0_6px_0_rgba(0,0,0,0.35)] transition hover:-translate-y-1" style={{ background: PASTEL[i % PASTEL.length] }}>
                <span className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ink text-brand-cream"><s.icon size={24} /></span>
                <p className="mt-4 inline-block rounded-full bg-ink px-2.5 py-0.5 font-mono text-[11px] text-brand-cream">{s.n} · {s.when}</p>
                <h3 className="mt-2 font-display text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/75">{s.text}</p>
              </TiltCard>
            </Reveal>
          ))}
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-2">
          <Reveal className="card">
            <p className="eyebrow">Round 1 · PPT (7 slides, official template)</p>
            <h3 className="mt-3 font-display text-2xl font-semibold">What your PPT should cover</h3>
            <ol className="mt-5 grid gap-2 sm:grid-cols-2">
              {PPT_STRUCTURE.map((p, i) => (
                <li key={p} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                  <span className="font-mono text-xs text-brand-cyan">{String(i + 1).padStart(2, '0')}</span>{p}
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-slate-400">Each slide shows which judging criterion it is scored on. A working project is not needed for screening. Copied content is rejected.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <LinkButton href={LINKS.pptTemplate} download>Download PPT template</LinkButton>
              <a href="#problems" className="btn-ghost">Browse problem statements</a>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="card">
            <p className="eyebrow">Round 2 · On campus</p>
            <h3 className="mt-3 font-display text-2xl font-semibold">What happens on the day</h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-300">
              {[
                'Report at 11:00 AM on Friday with college ID and the signed consent letter.',
                'Original problem statements are revealed at the 1:40 PM briefing — same count for every department. Each team picks one; no changes after that.',
                'Hour 0 is 2:00 PM. All code must be written during the 24 hours.',
                'Three evaluation rounds: problem understanding (evening), midnight checkpoint, final jury (60 of 100 marks).',
                'Code freeze Saturday 2:00 PM. Submit source code + GitHub link + working prototype.',
                'Live demonstration to the judges, then results and valedictory.',
              ].map((x) => (
                <li key={x} className="flex gap-3"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-cyan" />{x}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
