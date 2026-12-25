import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROFILE, SKILLS_MATRIX } from '../data/portfolioData';
import { assetUrl } from '../utils/assetUrl';

gsap.registerPlugin(ScrollTrigger);

const MARQUEE_ITEMS = [
  'M.H. SABOO SIDDIK COLLEGE OF ENGINEERING',
  'SMART INDIA HACKATHON 2026 (SIH26261)',
  'GO SYSTEMS & RESP2 ENGINE',
  '5× MICROSOFT CERTIFIED',
  'CSI & EDC LEADERSHIP',
  'FULL-STACK WEB & AI',
];

export default function AboutSpotlightSection() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const skyRef = useRef(null);
  const titleRef = useRef(null);
  const portalRef = useRef(null);
  const portalTiltRef = useRef(null);
  const silImgRef = useRef(null);
  const badgeRef = useRef(null);
  const footerRef = useRef(null);
  const hudTiltRef = useRef(null);
  const dossierRef = useRef(null);
  const metaCardRef = useRef(null);

  useEffect(() => {
    const stageEl = stageRef.current;
    const portalEl = portalRef.current;
    const tiltEl = portalTiltRef.current;
    if (!stageEl || !portalEl || !tiltEl) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth <= 768;

    const ctx = gsap.context(() => {
      if (!prefersReduced) {
        const targetW = isMobile ? '90vw' : 'min(74vw, 960px)';
        const targetH = isMobile ? '36vh' : 'min(52vh, 470px)';
        const startSize = isMobile ? 112 : 148;

        gsap.set(portalEl, {
          width: startSize,
          height: startSize,
          borderRadius: 12,
          y: 0,
        });

        gsap.set(silImgRef.current, { scale: 1.38, filter: 'brightness(1.22) contrast(1.08)' });
        gsap.set(badgeRef.current, { opacity: 0, y: -6 });
        gsap.set(footerRef.current, { opacity: 0, y: 26 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stageEl,
            start: 'top top',
            end: isMobile ? '+=90%' : '+=135%',
            pin: true,
            scrub: 0.65,
            anticipatePin: 1,
          },
        });

        tl.to(
          portalEl,
          {
            width: targetW,
            height: targetH,
            borderRadius: 18,
            y: isMobile ? -26 : -34,
            boxShadow: '0 28px 90px rgba(0, 0, 0, 0.84), 0 0 70px rgba(255, 255, 255, 0.12)',
            duration: 1,
            ease: 'power2.inOut',
          },
          0
        )
          .to(
            silImgRef.current,
            {
              scale: 1.03,
              filter: 'brightness(1.04) contrast(1.05)',
              duration: 1,
              ease: 'power2.out',
            },
            0
          )
          .to(
            titleRef.current,
            {
              scale: 1.24,
              opacity: 0,
              duration: 0.55,
              ease: 'power2.in',
            },
            0.05
          )
          .to(
            skyRef.current,
            {
              scale: 1.12,
              opacity: 0.55,
              duration: 1,
              ease: 'none',
            },
            0
          )
          .to(
            badgeRef.current,
            {
              opacity: 1,
              y: 0,
              duration: 0.35,
              ease: 'power2.out',
            },
            0.55
          )
          .to(
            footerRef.current,
            {
              opacity: 1,
              y: 0,
              duration: 0.42,
              ease: 'power3.out',
            },
            0.56
          );
      }

      if (dossierRef.current) {
        const items = dossierRef.current.querySelectorAll('.about-reveal-item');
        if (items.length) {
          gsap.fromTo(
            items,
            { y: 26, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.72,
              stagger: 0.08,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: dossierRef.current,
                start: 'top 82%',
                once: true,
              },
            }
          );
        }
      }
    }, sectionRef);

    const rxTo = gsap.quickTo(tiltEl, 'rotationX', { duration: 0.45, ease: 'power3.out' });
    const ryTo = gsap.quickTo(tiltEl, 'rotationY', { duration: 0.45, ease: 'power3.out' });
    const skyXTo = skyRef.current
      ? gsap.quickTo(skyRef.current, 'x', { duration: 0.8, ease: 'power2.out' })
      : null;
    const skyYTo = skyRef.current
      ? gsap.quickTo(skyRef.current, 'y', { duration: 0.8, ease: 'power2.out' })
      : null;

    const onPointerMove = (e) => {
      if (prefersReduced) return;
      const rect = stageEl.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;

      const rotY = nx * 7.5;
      const rotX = -ny * 6.0;
      rxTo(rotX);
      ryTo(rotY);
      skyXTo?.(-nx * 14);
      skyYTo?.(-ny * 10);

      tiltEl.style.setProperty('--glare-x', `${((nx + 1) * 50).toFixed(1)}%`);
      tiltEl.style.setProperty('--glare-y', `${((ny + 1) * 50).toFixed(1)}%`);

      if (hudTiltRef.current) {
        const sx = rotX >= 0 ? `+${rotX.toFixed(1)}` : rotX.toFixed(1);
        const sy = rotY >= 0 ? `+${rotY.toFixed(1)}` : rotY.toFixed(1);
        hudTiltRef.current.textContent = `TILT ${sx}° / ${sy}°`;
      }
    };

    const onPointerLeave = () => {
      rxTo(0);
      ryTo(0);
      skyXTo?.(0);
      skyYTo?.(0);
      tiltEl.style.setProperty('--glare-x', '50%');
      tiltEl.style.setProperty('--glare-y', '35%');
      if (hudTiltRef.current) hudTiltRef.current.textContent = 'TILT +0.0° / +0.0°';
    };

    stageEl.addEventListener('pointermove', onPointerMove, { passive: true });
    stageEl.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const cardEl = metaCardRef.current;
    const onCardMove = (e) => {
      if (!cardEl) return;
      const r = cardEl.getBoundingClientRect();
      cardEl.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      cardEl.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    };
    cardEl?.addEventListener('pointermove', onCardMove, { passive: true });

    return () => {
      ctx.revert();
      stageEl.removeEventListener('pointermove', onPointerMove);
      stageEl.removeEventListener('pointerleave', onPointerLeave);
      cardEl?.removeEventListener('pointermove', onCardMove);
    };
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="about-spotlight-section"
      data-nav-theme="dark"
    >
      <div ref={stageRef} className="spotlight-stage">
        <img
          ref={skyRef}
          src={assetUrl('/images/about-sky.jpg')}
          alt=""
          aria-hidden="true"
          className="spotlight-sky-bg"
        />
        <div className="spotlight-vignette" aria-hidden="true" />

        <div className="spotlight-hud-corner is-left" aria-hidden="true">
          <span>19.0760° N · 72.8777° E</span>
          <span>MUMBAI · IN</span>
        </div>
        <div className="spotlight-hud-corner is-right" aria-hidden="true">
          <span ref={hudTiltRef}>TILT +0.0° / +0.0°</span>
          <span>SCROLL PORTAL</span>
        </div>

        <div ref={titleRef} className="spotlight-center-type">
          <h2 className="spotlight-heading spotlight-split-heading">
            <span>ABOUT</span>
            <span className="spotlight-heading-gap" aria-hidden="true" />
            <span>ME</span>
          </h2>
        </div>

        <div className="spotlight-portal-perspective">
          <div ref={portalTiltRef} className="spotlight-portal-tilt">
            <div ref={portalRef} className="spotlight-portal-card">
              <img
                ref={silImgRef}
                src={assetUrl('/images/about-silhouette.jpg')}
                alt="Atmospheric monochrome spotlight silhouette"
                className="spotlight-portal-img"
              />
              <div className="spotlight-portal-glare" aria-hidden="true" />
              <div ref={badgeRef} className="spotlight-portal-badge" aria-hidden="true">
                <span className="spotlight-badge-dot" />
                <span>AYAN SHAIKH · B.E. COMPUTER ENG.</span>
              </div>
            </div>
          </div>
        </div>

        <div ref={footerRef} className="spotlight-footer-bar">
          <div className="spotlight-footer-copy">
            <div className="spotlight-footer-kicker">
              CURIOSITY DRIVES EVERYTHING · SYSTEMS, AI &amp; FULL-STACK
            </div>
            <p className="spotlight-footer-text">{PROFILE.tagline}</p>
          </div>
          <div className="spotlight-footer-actions">
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="spotlight-cta-pill is-ghost"
            >
              GITHUB ↗
            </a>
            <a href="#contact" className="spotlight-cta-pill">
              LET&apos;S TALK ↘
            </a>
          </div>
        </div>
      </div>

      <div ref={dossierRef} className="container about-dossier-grid">
        <div>
          <p className="about-statement about-reveal-item">
            Turn visionary engineering ideas into tactile, high-reliability digital systems—from raw TCP byte streams in Go to forensic AI document platforms.
          </p>
          <p className="about-objective about-reveal-item">{PROFILE.objective}</p>

          <div className="journey-tags about-reveal-item" style={{ marginTop: 28 }}>
            {SKILLS_MATRIX.flatMap((g) => g.items).slice(0, 12).map((skill) => (
              <span key={skill} className="journey-tag">
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div ref={metaCardRef} className="about-meta-card about-reveal-item">
          <div className="about-meta-block">
            <div className="about-meta-label">Education</div>
            <h3 className="about-meta-title">{PROFILE.education.degree}</h3>
            <p className="about-meta-sub">{PROFILE.education.institution}</p>
            <p className="about-meta-sub">
              {PROFILE.education.duration} · {PROFILE.education.year} · CGPA {PROFILE.education.cgpa}
            </p>
          </div>

          <div className="about-meta-block">
            <div className="about-meta-label">Leadership Roles</div>
            <h3 className="about-meta-title">Joint Social Media Manager — CSI MHSSCE</h3>
            <p className="about-meta-sub">Computer Society of India Chapter · July 2026 – Present</p>
            <h3 className="about-meta-title" style={{ marginTop: 12 }}>
              Social Media Manager — EDC MHSSCE
            </h3>
            <p className="about-meta-sub">Entrepreneurship Development Cell · 2026 – Present</p>
          </div>

          <div className="about-meta-block">
            <div className="about-meta-label">Direct Contact</div>
            <p className="about-meta-sub" style={{ color: 'var(--ink-light)' }}>
              {PROFILE.email} · {PROFILE.phone}
            </p>
          </div>
        </div>
      </div>

      <div className="editorial-marquee" aria-hidden="true">
        <div className="editorial-marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx} className="editorial-marquee-item">
              {item} <span className="marquee-sep">/</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
