import { motion, useInView, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export function Reveal({ children, delay = 0, className = '', y = 28 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHead({ eyebrow, title, lead, center = false }: { eyebrow: string; title: ReactNode; lead?: ReactNode; center?: boolean }) {
  return (
    <Reveal className={center ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="h2 mt-4">{title}</h2>
      {lead && <p className={`lead ${center ? 'mx-auto' : ''}`}>{lead}</p>}
    </Reveal>
  );
}

/** A link button that turns into a disabled "coming soon" pill when the URL is empty. */
export function LinkButton({ href, children, variant = 'primary', soon = 'Opening soon', download }: { href: string; children: ReactNode; variant?: 'primary' | 'ghost'; soon?: string; download?: boolean }) {
  if (!href) return <span className="btn-disabled" aria-disabled="true">{soon}</span>;
  const external = href.startsWith('http');
  return (
    <a className={variant === 'primary' ? 'btn-primary' : 'btn-ghost'} href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined} download={download}>
      {children}
      <ArrowUpRight size={16} aria-hidden />
    </a>
  );
}

/** Counts up to a number when scrolled into view. */
export function CountUp({ to, prefix = '', suffix = '', duration = 1.6 }: { to: number; prefix?: string; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { duration: duration * 1000, bounce: 0 });
  const [val, setVal] = useState(0);
  useEffect(() => { if (inView) mv.set(to); }, [inView, mv, to]);
  useEffect(() => spring.on('change', (v) => setVal(Math.round(v))), [spring]);
  return <span ref={ref}>{prefix}{val.toLocaleString('en-IN')}{suffix}</span>;
}

/** Card that tilts slightly toward the pointer. */
export function TiltCard({ children, className = '', style: base }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});
  return (
    <div
      ref={ref}
      className={className}
      style={{ ...base, ...style, transformStyle: 'preserve-3d', transition: 'transform .25s ease-out' }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        setStyle({ transform: `perspective(900px) rotateX(${-y * 8}deg) rotateY(${x * 10}deg)` });
      }}
      onPointerLeave={() => setStyle({ transform: 'perspective(900px) rotateX(0) rotateY(0)' })}
    >
      {children}
    </div>
  );
}
