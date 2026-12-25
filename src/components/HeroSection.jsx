import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import InteractivePortrait from './InteractivePortrait';

gsap.registerPlugin(ScrollTrigger);

export default function HeroSection({ onScrollTo, introDone }) {
  const heroRef = useRef(null);
  const displayWrapRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.to(displayWrapRef.current, {
        y: -56,
        scale: 0.96,
        opacity: 0.25,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="hero"
      ref={heroRef}
      className="hero-section"
      data-nav-theme="light"
    >
      <div className="container hero-stage">
        <div className="hero-top-meta">
          <span className="hero-status">
            <span className="hero-status-dot" aria-hidden="true" />
            Available for Internships &amp; Entry-Level Roles
          </span>
          <span>{PROFILE.location} · B.E. Computer Engineering (S.E.)</span>
        </div>

        <div ref={displayWrapRef} className="hero-display-wrap">
          <h1 className="hero-headline">
            <span className="line-top">AYAN SHAIKH</span>
            <span className="line-bottom">PORTFOLIO</span>
          </h1>

          <div className="hero-portrait-layer">
            <InteractivePortrait heroRef={heroRef} introDone={introDone} />
          </div>
        </div>

        <div className="hero-bottom-grid">
          <div>
            <p className="hero-summary">{PROFILE.tagline}</p>
            <div className="hero-actions">
              <a
                href="#works"
                className="btn-primary"
                onClick={(e) => {
                  e.preventDefault();
                  onScrollTo?.('#works');
                }}
              >
                Explore 3D Works
                <ArrowDownRight size={16} />
              </a>
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                GitHub (@{PROFILE.handle})
                <ArrowUpRight size={16} />
              </a>
            </div>
          </div>

          <div />

          <div className="hero-right-meta">
            <strong>M.H. Saboo Siddik College of Engineering</strong>
            <span>University of Mumbai · CGPA 7.0 / 10 · 5× Microsoft Certified</span>
            <span className="hero-hint-caption">Move cursor across portrait</span>
          </div>
        </div>
      </div>
    </section>
  );
}
