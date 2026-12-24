import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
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

const SPOT_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const SPOT_FRAG = `
  varying vec2 vUv;
  uniform sampler2D uSkyTex;
  uniform sampler2D uSilTex;
  uniform vec2 uSpot;
  uniform float uStageAspect;
  uniform float uTexAspect;

  void main() {
    vec2 coverUv = vUv - 0.5;
    if (uStageAspect > uTexAspect) {
      coverUv.y *= uTexAspect / uStageAspect;
    } else {
      coverUv.x *= uStageAspect / uTexAspect;
    }
    coverUv += 0.5;

    vec3 sky = texture2D(uSkyTex, clamp(coverUv, 0.0, 1.0)).rgb * 0.24;
    vec3 sil = texture2D(uSilTex, clamp(coverUv, 0.0, 1.0)).rgb * 1.04;

    vec2 diff = vec2((vUv.x - uSpot.x) * uStageAspect, vUv.y - uSpot.y);
    float d = length(diff);
    float spot = smoothstep(0.38, 0.04, d);
    float glow = smoothstep(0.40, 0.22, d) * smoothstep(0.06, 0.22, d) * 0.06;

    vec3 col = mix(sky, sil, spot) + vec3(glow);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function AboutSpotlightSection() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const pointerRef = useRef({ tx: 0.5, ty: 0.52, cx: 0.5, cy: 0.52, active: false });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setFallbackMode(true);
      return;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const w0 = Math.max(1, el.clientWidth);
    const h0 = Math.max(1, el.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(w0, h0);
    renderer.domElement.className = 'spotlight-webgl';
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    const geo = new THREE.PlaneGeometry(2, 2);

    let rafId = 0;
    let isVisible = false;
    let isLooping = false;
    let lastNow = performance.now();
    const start = lastNow;
    let cachedRect = el.getBoundingClientRect();
    let rectDirty = false;

    const wake = () => {
      if (!isLooping && isVisible) {
        isLooping = true;
        lastNow = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };

    const loader = new THREE.TextureLoader();
    const skyTex = loader.load(assetUrl('images/about-sky.jpg'), () => {
      if (isVisible) renderer.render(scene, camera);
    });
    const silTex = loader.load(assetUrl('images/about-silhouette.jpg'), () => {
      if (isVisible) renderer.render(scene, camera);
    });
    skyTex.colorSpace = THREE.SRGBColorSpace;
    silTex.colorSpace = THREE.SRGBColorSpace;
    skyTex.minFilter = THREE.LinearFilter;
    silTex.minFilter = THREE.LinearFilter;

    const mat = new THREE.ShaderMaterial({
      vertexShader: SPOT_VERT,
      fragmentShader: SPOT_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uSkyTex: { value: skyTex },
        uSilTex: { value: silTex },
        uSpot: { value: new THREE.Vector2(0.5, 0.52) },
        uStageAspect: { value: w0 / h0 },
        uTexAspect: { value: 1344 / 756 },
      },
    });

    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    renderer.compile(scene, camera);

    const onResize = () => {
      if (!el) return;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      mat.uniforms.uStageAspect.value = w / h;
      renderer.setSize(w, h);
      cachedRect = el.getBoundingClientRect();
      rectDirty = false;
      if (isVisible) renderer.render(scene, camera);
    };

    const markDirty = () => {
      rectDirty = true;
    };

    function loop(now) {
      if (!isVisible) {
        isLooping = false;
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      const p = pointerRef.current;

      if (!p.active) {
        const t = (now - start) * 0.00068;
        p.tx = 0.5 + Math.cos(t) * 0.17;
        p.ty = 0.52 + Math.sin(t * 1.25) * 0.14;
      }

      const k = 1 - Math.exp(-9 * dt);
      p.cx += (p.tx - p.cx) * k;
      p.cy += (p.ty - p.cy) * k;

      mat.uniforms.uSpot.value.set(p.cx, p.cy);
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(loop);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? false;
        if (isVisible) {
          rectDirty = true;
          wake();
        } else {
          isLooping = false;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }
      },
      { rootMargin: '120px 0px' }
    );
    observer.observe(el);

    const updateSpotFromClient = (clientX, clientY) => {
      if (rectDirty) {
        cachedRect = el.getBoundingClientRect();
        rectDirty = false;
      }
      pointerRef.current.active = true;
      pointerRef.current.tx = Math.max(0, Math.min(1, (clientX - cachedRect.left) / Math.max(1, cachedRect.width)));
      pointerRef.current.ty = 1.0 - Math.max(0, Math.min(1, (clientY - cachedRect.top) / Math.max(1, cachedRect.height)));
      wake();
    };

    const onMove = (e) => updateSpotFromClient(e.clientX, e.clientY);
    const onTouch = (e) => {
      if (e.touches[0]) updateSpotFromClient(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('touchmove', onTouch, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', markDirty, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    const ctx = gsap.context(() => {
      gsap.fromTo(
        titleRef.current,
        { y: 40, letterSpacing: '0.06em' },
        {
          y: -24,
          letterSpacing: '-0.04em',
          ease: 'none',
          scrollTrigger: {
            trigger: stageRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, sectionRef);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      ctx.revert();
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('touchmove', onTouch);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', markDirty);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      skyTex.dispose();
      silTex.dispose();
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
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
          src={assetUrl('images/about-sky.jpg')}
          alt="Monochrome swirling nocturnal engraving sky"
          className="spotlight-bg-sky"
        />

        <div className="spotlight-vignette" aria-hidden="true" />

        <div ref={titleRef} className="spotlight-center-type">
          <h2 className="spotlight-heading">ABOUT ME</h2>
          <div className="spotlight-hint">Move cursor to illuminate the scene</div>
        </div>
      </div>

      <div className="container about-dossier-grid">
        <div>
          <p className="about-statement">
            Turn visionary engineering ideas into tactile, high-reliability digital systems—from raw TCP byte streams in Go to forensic AI document platforms.
          </p>
          <p className="about-objective">{PROFILE.objective}</p>

          <div className="journey-tags" style={{ marginTop: 28 }}>
            {SKILLS_MATRIX.flatMap((g) => g.items).slice(0, 12).map((skill) => (
              <span key={skill} className="journey-tag">
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div className="about-meta-card">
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
