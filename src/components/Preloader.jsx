import { useEffect, useRef, useState } from 'react';

const WORDMARK_CHARS = ['A', 'Y', 'A', 'N'];

export default function Preloader({ onComplete, onExitStart }) {
  const [phase, setPhase] = useState('loading');
  const pathRef = useRef(null);
  const orbOneRef = useRef(null);
  const orbTwoRef = useRef(null);
  const orbThreeRef = useRef(null);
  const progressFillRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setPhase('done');
      onExitStart?.();
      onComplete?.();
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const holdDuration = 2250; // ~2.25s dwell so AYAN. + wave ring breathe smoothly
    const exitDuration = 950;  // ~0.95s smooth curtain + Hero reveal

    const segments = 64;
    const cx = 160;
    const cy = 160;
    const baseR = 110;
    const pts = new Array(segments + 1);

    const animateRing = (now) => {
      const elapsed = now - start;
      const t = elapsed * 0.0028;
      const p = Math.min(1, elapsed / holdDuration);
      const smoothP = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${smoothP.toFixed(4)})`;
      }

      const ampEnv = Math.min(1, elapsed / 650);

      if (pathRef.current) {
        for (let i = 0; i <= segments; i++) {
          const angle = (i / segments) * Math.PI * 2;
          const wave =
            (Math.sin(angle * 6 + t * 2.1) * 4.5 +
              Math.cos(angle * 4 - t * 1.5) * 3.2) *
            ampEnv;
          const r = baseR + wave;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          pts[i] = `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        }
        pathRef.current.setAttribute('d', `${pts.join(' ')} Z`);
      }

      if (orbOneRef.current && orbTwoRef.current && orbThreeRef.current) {
        const a1 = t * 1.35 - 0.9;
        const a2 = t * 1.35 - 1.15;
        const a3 = t * 1.35 - 1.38;
        const rOrb = 116;
        orbOneRef.current.setAttribute('cx', (160 + Math.cos(a1) * rOrb).toFixed(2));
        orbOneRef.current.setAttribute('cy', (160 + Math.sin(a1) * rOrb).toFixed(2));
        orbTwoRef.current.setAttribute('cx', (160 + Math.cos(a2) * rOrb).toFixed(2));
        orbTwoRef.current.setAttribute('cy', (160 + Math.sin(a2) * rOrb).toFixed(2));
        orbThreeRef.current.setAttribute('cx', (160 + Math.cos(a3) * rOrb).toFixed(2));
        orbThreeRef.current.setAttribute('cy', (160 + Math.sin(a3) * rOrb).toFixed(2));
      }

      if (elapsed < holdDuration + exitDuration) {
        rafId = requestAnimationFrame(animateRing);
      }
    };

    rafId = requestAnimationFrame(animateRing);

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
      onExitStart?.();
    }, holdDuration);
    const doneTimer = window.setTimeout(() => {
      setPhase('done');
      onComplete?.();
    }, holdDuration + exitDuration);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete, onExitStart]);

  if (phase === 'done') return null;

  return (
    <div
      className={`preloader ${phase === 'exiting' ? 'is-exiting' : ''}`}
      aria-hidden={phase !== 'loading'}
      onClick={() => {
        if (phase !== 'loading') return;
        setPhase('exiting');
        onExitStart?.();
        window.setTimeout(() => {
          setPhase('done');
          onComplete?.();
        }, 700);
      }}
    >
      <div className="preloader-core">
        <svg className="preloader-ring" viewBox="0 0 320 320" fill="none">
          <path
            ref={pathRef}
            d="M 270 160 A 110 110 0 1 1 269.9 159 Z"
            stroke="rgba(244,244,240,0.34)"
            strokeWidth="1.2"
          />
          <circle ref={orbOneRef} cx="235" cy="75" r="3.6" fill="#ffffff" />
          <circle ref={orbTwoRef} cx="212" cy="58" r="2.3" fill="rgba(255,255,255,0.55)" />
          <circle ref={orbThreeRef} cx="195" cy="48" r="1.4" fill="rgba(255,255,255,0.28)" />
        </svg>

        <div className="preloader-wordmark" aria-label="Ayan">
          {WORDMARK_CHARS.map((ch, idx) => (
            <span
              key={idx}
              className="preloader-char"
              style={{ animationDelay: `${idx * 75}ms` }}
            >
              {ch}
            </span>
          ))}
          <span
            className="preloader-dot preloader-char"
            style={{ animationDelay: `${WORDMARK_CHARS.length * 75 + 40}ms` }}
          />
        </div>
      </div>

      <div className="preloader-footer-meta">
        <div className="preloader-sub">Mumbai · Full-Stack &amp; Systems</div>
        <div className="preloader-progress-track" aria-hidden="true">
          <div
            ref={progressFillRef}
            className="preloader-progress-fill"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </div>
    </div>
  );
}
