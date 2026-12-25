import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROJECTS } from './data/portfolioData';
import Preloader from './components/Preloader';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import AboutSpotlightSection from './components/AboutSpotlightSection';
import ExperienceSection from './components/ExperienceSection';
import FeaturedWorksStage from './components/FeaturedWorksStage';
import ServicesSection from './components/ServicesSection';
import ContactFooter from './components/ContactFooter';
import ProjectModal from './components/ProjectModal';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const lenisRef = useRef(null);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [introDone, setIntroDone] = useState(false);

  const selectedProject = useMemo(
    () => PROJECTS.find((p) => p.id === selectedProjectId) || null,
    [selectedProjectId]
  );

  const handlePreloaderExitStart = useCallback(() => setIntroDone(true), []);
  const handlePreloaderComplete = useCallback(() => setIntroDone(true), []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      lerp: 0.135,
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.35,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const handleScrollTo = useCallback((selector) => {
    const target = document.querySelector(selector);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -64 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleScrollToPosition = useCallback((top) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(top);
    } else {
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }, []);

  return (
    <div className={introDone ? 'app-ready' : 'app-entering'}>
      <Preloader
        onExitStart={handlePreloaderExitStart}
        onComplete={handlePreloaderComplete}
      />
      <Navbar onScrollTo={handleScrollTo} />

      <main>
        <HeroSection onScrollTo={handleScrollTo} introDone={introDone} />
        <AboutSpotlightSection />
        <ExperienceSection />

        <FeaturedWorksStage
          onSelectProject={setSelectedProjectId}
          onScrollToPosition={handleScrollToPosition}
        />

        <ServicesSection />
      </main>

      <ContactFooter />

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProjectId(null)}
      />
    </div>
  );
}
