import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check, Copy, ExternalLink, Github, Linkedin, Mail, Phone } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

gsap.registerPlugin(ScrollTrigger);

export default function ContactFooter() {
  const [copied, setCopied] = useState(false);
  const footerRef = useRef(null);
  const headlineRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        headlineRef.current,
        { y: 46, opacity: 0.2 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: footerRef.current,
            start: 'top 80%',
            once: true,
          },
        }
      );
    }, footerRef);

    return () => ctx.revert();
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${PROFILE.email}`;
    }
  };

  return (
    <footer id="contact" ref={footerRef} className="contact-footer" data-nav-theme="dark">
      <div className="container">
        <div className="footer-top-strip">
          <span>{PROFILE.location}</span>
          <span>{PROFILE.email}</span>
          <span>{PROFILE.phone}</span>
        </div>

        <div className="footer-display-wrap">
          <h2 ref={headlineRef} className="footer-display">LET&apos;S TALK</h2>
          <p className="footer-sub">
            Open to software development, technical support, and engineering internship opportunities. Reach out directly by email, phone, or GitHub.
          </p>

          <div className="footer-pills">
            <a href={`mailto:${PROFILE.email}`} className="footer-pill accent">
              <Mail size={15} />
              Email Me
            </a>
            <button type="button" onClick={copyEmail} className="footer-pill">
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Copied Email!' : 'Copy Email'}
            </button>
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="footer-pill"
            >
              <Github size={15} />
              GitHub
            </a>
            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noreferrer"
              className="footer-pill"
            >
              <Linkedin size={15} />
              LinkedIn
            </a>
            <a href={`tel:${PROFILE.phone.replace(/\s+/g, '')}`} className="footer-pill">
              <Phone size={15} />
              {PROFILE.phone}
            </a>
            <a
              href="https://nonutsayan.github.io/CipherCore-verify/"
              target="_blank"
              rel="noreferrer"
              className="footer-pill"
            >
              <ExternalLink size={15} />
              CipherCore Live
            </a>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <span>© 2026 {PROFILE.name}</span>
          <span>M.H. Saboo Siddik College of Engineering · University of Mumbai</span>
        </div>
      </div>
    </footer>
  );
}
