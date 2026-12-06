import { MotionConfig } from 'framer-motion';
import { Intro } from './components/Intro';
import { Navbar } from './components/Navbar';
import { useNow } from './hooks/useNow';
import { About } from './sections/About';
import { Checklist } from './sections/Checklist';
import { Faq } from './sections/Faq';
import { Gallery } from './sections/Gallery';
import { Mentors } from './sections/Mentors';
import { Problems } from './sections/Problems';
import { Register } from './sections/Register';
import { Results } from './sections/Results';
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
  return (
    <MotionConfig reducedMotion="user">
      <a href="#about" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-ink">Skip to content</a>
      <Intro />
      <Navbar now={now} />
      <main>
        <Hero now={now} />
        <About />
        <Timeline now={now} />
        <Problems now={now} />
        <Register now={now} />
        <Results now={now} />
        <Rounds />
        <Schedule now={now} />
        <Prizes />
        <Rules />
        <Facilities />
        <Gallery />
        <Mentors />
        <Team />
        <Checklist />
        <Faq />
        <Cta now={now} />
      </main>
      <Footer />
    </MotionConfig>
  );
}
