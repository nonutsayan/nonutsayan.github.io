import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { JOURNEY_CHAPTERS } from '../data/portfolioData';

gsap.registerPlugin(ScrollTrigger);

export default function ExperienceSection() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const ghostRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 961px)', () => {
      const track = trackRef.current;
      const ghost = ghostRef.current;
      const section = sectionRef.current;
      if (!track || !section) return;

      const totalDistance = () => track.scrollWidth - window.innerWidth;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          pin: true,
          scrub: 0.35,
          invalidateOnRefresh: true,
          end: () => `+=${Math.max(1500, totalDistance() * 1.1)}`,
        },
      });

      tl.to(track, { x: () => -totalDistance(), ease: 'none' }, 0);
      if (ghost) {
        tl.to(ghost, { x: () => -totalDistance() * 0.45, ease: 'none' }, 0);
      }

      return () => {
        tl.kill();
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      id="journey"
      ref={sectionRef}
      className="journey-section"
      data-nav-theme="dark"
    >
      <div className="journey-track-viewport">
        {/* Background parallax ghost typography matching Clip 2 */}
        <div ref={ghostRef} className="journey-ghost-layer" aria-hidden="true">
          <span>2025–2029</span>
          <span>SYSTEMS</span>
          <span>LEADERSHIP</span>
          <span>AZURE AI</span>
        </div>

        <div ref={trackRef} className="journey-track">
          {JOURNEY_CHAPTERS.map((ch) => (
            <article key={ch.title} className="journey-slide">
              <div className="journey-watermark" aria-hidden="true">
                {ch.watermark}
              </div>

              <div className="journey-slide-inner">
                <div className="journey-left-col">
                  <div className="journey-kicker">{ch.eyebrow}</div>
                  <h2 className="journey-title">{ch.title}</h2>
                  <p className="journey-role">{ch.role}</p>
                  <p className="journey-org">{ch.org}</p>
                </div>

                <div className="journey-right-col">
                  <p className="journey-desc">{ch.description}</p>
                  <div className="journey-tags">
                    {ch.tags.map((tag) => (
                      <span key={tag} className="journey-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
