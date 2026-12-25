import { HelpDesk } from './sections/HelpDesk';
import { MotionConfig } from 'framer-motion';
import { useEffect } from 'react';
import { Intro } from './components/Intro';
import { PixelDivider, Runner } from './components/Pixel';
import { Mission } from './sections/Mission';
import { Navbar } from './components/Navbar';
import { useNow } from './hooks/useNow';
import { About } from './sections/About';
import { Checklist } from './sections/Checklist';
import { Faq } from './sections/Faq';
import { Gallery } from './sections/Gallery';
import { Workshops } from './sections/Workshops';
import { Mentors } from './sections/Mentors';
import { Problems } from './sections/Problems';
import { Register } from './sections/Register';
import { Results } from './sections/Results';
import { Payment } from './sections/Payment';
import { Cta, Footer } from './sections/Footer';
import { Hero } from './sections/Hero';
import { Prizes } from './sections/Prizes';
import { Rounds } from './sections/Rounds';
import { Facilities, Rules } from './sections/Rules';
import { Schedule } from './sections/Schedule';
import { Team } from './sections/Team';
import { Timeline } from './sections/Timeline';

export default function App() {
  const now = useNow();
  // Yellow highlighter sweeps under headline words when they scroll into view.
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.6 });
    const scan = () => document.querySelectorAll('.text-gradient:not(.in)').forEach((el) => io.observe(el));
    scan(); const mo = new MutationObserver(scan); mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <a href="#about" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-snow">Skip to content</a>
      <Intro />
      <Navbar now={now} />
      <main>
        <Hero now={now} />
        <Mission />
        <About />
        <Timeline now={now} />
        <PixelDivider id="d1" />
        <Problems now={now} />
        <Register now={now} />
        <Results now={now} />
        <Payment now={now} />
        <Rounds />
        <PixelDivider id="d2" />
        <Schedule now={now} />
        <Prizes />
        <Rules />
        <Facilities />
        <PixelDivider id="d3" />
        <Workshops />
        <Gallery />
        <Mentors />
        <Team />
        <Checklist />
        <PixelDivider id="d4" />
        <HelpDesk />
        <Faq />
        <Cta now={now} />
      </main>
      <Footer />
      <Runner />
    </MotionConfig>
  );
}
