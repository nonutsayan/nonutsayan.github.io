import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

const LINKS = [
  { label: 'Home', href: '#hero' },
  { label: 'About', href: '#about' },
  { label: 'Journey', href: '#journey' },
  { label: 'Works', href: '#works' },
  { label: 'Services', href: '#services' },
  { label: 'Contact', href: '#contact' },
];

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function ScrambleLink({ label, href, onNavigate }) {
  const [text, setText] = useState(label);

  const triggerScramble = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const total = label.length * 2;
    const id = window.setInterval(() => {
      frame += 1;
      const resolved = Math.floor(frame / 2);
      const next = label
        .split('')
        .map((ch, idx) => {
          if (ch === ' ') return ' ';
          if (idx < resolved) return label[idx];
          return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        })
        .join('');
      setText(next);
      if (frame >= total) {
        window.clearInterval(id);
        setText(label);
      }
    }, 24);
  };

  return (
    <a
      href={href}
      className="nav-link"
      onMouseEnter={triggerScramble}
      onClick={(e) => onNavigate(e, href)}
    >
      {text}
    </a>
  );
}

export default function Navbar({ onScrollTo }) {
  const [theme, setTheme] = useState('light');
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('[data-nav-theme]'));
    if (!sections.length) return;

    let rafId = 0;
    const pickTheme = () => {
      rafId = 0;
      const markerY = 84;
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= markerY && rect.bottom > markerY) {
          const nextTheme = sec.getAttribute('data-nav-theme') || 'light';
          setTheme((prev) => (prev === nextTheme ? prev : nextTheme));
          break;
        }
      }
    };

    const schedulePick = () => {
      if (!rafId) rafId = requestAnimationFrame(pickTheme);
    };

    pickTheme();
    window.addEventListener('scroll', schedulePick, { passive: true });
    window.addEventListener('resize', schedulePick, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedulePick);
      window.removeEventListener('resize', schedulePick);
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleNavigate = (e, href) => {
    e.preventDefault();
    setDrawerOpen(false);
    onScrollTo?.(href);
  };

  return (
    <>
      <header className={`site-nav ${theme === 'dark' ? 'on-dark' : 'on-light'}`}>
        <div className="container nav-inner">
          <a
            href="#hero"
            className="nav-brand"
            onClick={(e) => handleNavigate(e, '#hero')}
          >
            <span className="brand-signal" aria-hidden="true" />
            <span>AYAN SHAIKH</span>
          </a>

          <nav className="nav-links" aria-label="Primary navigation">
            {LINKS.map((item) => (
              <ScrambleLink
                key={item.href}
                label={item.label}
                href={item.href}
                onNavigate={handleNavigate}
              />
            ))}
          </nav>

          <a
            href="#contact"
            className="nav-cta"
            onClick={(e) => handleNavigate(e, '#contact')}
          >
            Let&apos;s Talk
          </a>

          <button
            type="button"
            className="nav-mobile-toggle"
            aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((v) => !v)}
          >
            {drawerOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div className="mobile-drawer" role="dialog" aria-label="Mobile navigation">
          <div className="mobile-drawer-links">
            {LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleNavigate(e, item.href)}
              >
                {item.label}
              </a>
            ))}
          </div>
          <p style={{ color: 'var(--ink-light-muted)', fontSize: '0.9rem' }}>
            Mumbai, India · ayanshaikh4542@gmail.com
          </p>
        </div>
      )}
    </>
  );
}
