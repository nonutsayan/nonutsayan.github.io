import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROFILE, SKILLS_MATRIX } from '../data/portfolioData';

gsap.registerPlugin(ScrollTrigger);

const MARQUEE_ITEMS = [
  'M.H. SABOO SIDDIK COLLEGE OF ENGINEERING',
  'SMART INDIA HACKATHON 2026 (SIH26261)',
  'GO SYSTEMS & RESP2 ENGINE',
  '5× MICROSOFT CERTIFIED',
  'CSI & EDC LEADERSHIP',
  'FULL-STACK WEB & AI',
];

const ORBIT_CONFIGS = [
  { radius: 2.85, tiltX: 0.55, tiltZ: 0.24, color: 0xf4f4f0, opacity: 0.16, spinDir: 1 },
  { radius: 3.75, tiltX: -0.48, tiltZ: -0.32, color: 0xe1361c, opacity: 0.36, spinDir: -1 },
  { radius: 4.55, tiltX: 0.22, tiltZ: 0.62, color: 0xf4f4f0, opacity: 0.14, spinDir: 1 },
];

const TECH_NODES = [
  { label: 'GO · RESP2', sub: 'ENGINE · 36K OPS/S', orbit: 0, angle: 1.15, speed: 0.28 },
  { label: 'FASTAPI · AI', sub: 'FORENSICS · SIH26', orbit: 0, angle: 4.3, speed: 0.28 },
  { label: 'REACT · 3D', sub: 'THREE.JS · WEBGL', orbit: 1, angle: 2.2, speed: -0.22 },
  { label: 'SPRING BOOT', sub: 'REST · MYSQL DB', orbit: 1, angle: 5.35, speed: -0.22 },
  { label: 'AOF · LRU', sub: 'O(1) CACHE ENGINE', orbit: 2, angle: 0.35, speed: 0.17 },
  { label: 'AZURE AI', sub: '5× MS CERTIFIED', orbit: 2, angle: 3.5, speed: 0.17 },
];

const HORIZON_VERT = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uPulseAge;
  varying float vElev;
  varying float vSpot;

  void main() {
    vec3 p = position;
    float w1 = sin(p.x * 0.55 + uTime * 0.75) * cos(p.y * 0.5 - uTime * 0.55) * 0.32;
    float dMouse = length(p.xy - uMouse * vec2(7.0, 4.2));
    float dome = smoothstep(3.2, 0.0, dMouse) * 0.75;
    float pulse = exp(-abs(length(p.xy) - uPulseAge * 8.0) * 1.8) * exp(-uPulseAge * 1.5) * 0.85;
    p.z += w1 + dome + pulse;
    vElev = p.z;
    vSpot = smoothstep(3.0, 0.2, dMouse);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const HORIZON_FRAG = `
  varying float vElev;
  varying float vSpot;

  void main() {
    vec3 base = vec3(0.32, 0.32, 0.36);
    vec3 crest = vec3(0.957, 0.957, 0.941);
    vec3 hot = vec3(0.882, 0.212, 0.110);
    float h = clamp((vElev + 0.3) * 0.65, 0.0, 1.0);
    vec3 col = mix(base, crest, h);
    col = mix(col, hot, vSpot * 0.78);
    float alpha = mix(0.08, 0.42, clamp(h * 0.5 + vSpot * 0.75, 0.0, 1.0));
    gl_FragColor = vec4(col, alpha);
  }
`;

/** Draw an anodized obsidian slab texture with editorial mono kicker and bold label. */
function createTechSlabTexture(label, sub) {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#111115';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(244, 244, 240, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = '#e1361c';
  ctx.fillRect(18, 22, 12, 12);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(sub, 42, 34);

  ctx.fillStyle = '#f4f4f0';
  ctx.font = '900 34px "Archivo", sans-serif';
  ctx.fillText(label, 18, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export default function AboutSpotlightSection() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const titleRef = useRef(null);
  const hudTiltRef = useRef(null);
  const dossierRef = useRef(null);
  const metaCardRef = useRef(null);
  const [fallbackMode, setFallbackMode] = useState(false);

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
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const w0 = Math.max(1, el.clientWidth);
    const h0 = Math.max(1, el.clientHeight);
    const aspect0 = w0 / h0;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w0, h0);
    renderer.setClearColor(0x09090b, 1);
    renderer.domElement.className = 'spotlight-webgl';
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x09090b, 0.055);

    const camera = new THREE.PerspectiveCamera(42, aspect0, 0.1, 100);
    let baseCamZ = aspect0 < 0.85 ? 13.8 : aspect0 < 1.1 ? 11.4 : 8.6;
    camera.position.set(0, 0.28, baseCamZ);

    const ambLight = new THREE.AmbientLight(0xf4f4f0, 0.45);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(5, 6, 7);
    const rimLight = new THREE.PointLight(0xe1361c, 9.0, 22);
    rimLight.position.set(-4.2, -1.8, 3.5);
    const coolRim = new THREE.PointLight(0xd4d4d8, 5.5, 20);
    coolRim.position.set(4.8, 2.8, -3.5);
    scene.add(ambLight, keyLight, rimLight, coolRim);

    const disposables = [];
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Subtle 3D Kinetic Horizon Contour Grid underneath the Orbital Core
    const horizonUniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uPulseAge: { value: 10.0 },
    };
    const horizonGeo = new THREE.PlaneGeometry(19, 11, 56, 36);
    const horizonMat = new THREE.ShaderMaterial({
      uniforms: horizonUniforms,
      vertexShader: HORIZON_VERT,
      fragmentShader: HORIZON_FRAG,
      wireframe: true,
      transparent: true,
      depthWrite: false,
    });
    const horizonMesh = new THREE.Mesh(horizonGeo, horizonMat);
    horizonMesh.rotation.x = -1.14;
    horizonMesh.position.set(0, -2.55, -1.2);
    scene.add(horizonMesh);
    disposables.push(horizonGeo, horizonMat);

    // Deterministic spatial dust motes
    const dustCount = 240;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const golden = i * 2.3999632;
      const radial = 2.0 + (i / dustCount) * 8.5;
      dustPos[i * 3] = Math.cos(golden) * radial;
      dustPos[i * 3 + 1] = Math.sin(i * 1.37) * 5.2;
      dustPos[i * 3 + 2] = -1.5 + Math.cos(i * 0.91) * 4.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xf4f4f0,
      size: 0.04,
      transparent: true,
      opacity: 0.42,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);
    disposables.push(dustGeo, dustMat);

    // Central faceted obsidian core + crimson inner wireframe
    const coreGeo = new THREE.IcosahedronGeometry(1.05, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x16161b,
      metalness: 0.78,
      roughness: 0.24,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);

    const coreWireGeo = new THREE.IcosahedronGeometry(1.09, 1);
    const coreWireMat = new THREE.MeshBasicMaterial({
      color: 0xf4f4f0,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    const coreWire = new THREE.Mesh(coreWireGeo, coreWireMat);

    const pulseCoreGeo = new THREE.OctahedronGeometry(0.56, 0);
    const pulseCoreMat = new THREE.MeshBasicMaterial({
      color: 0xe1361c,
      wireframe: true,
      transparent: true,
      opacity: 0.78,
    });
    const pulseCore = new THREE.Mesh(pulseCoreGeo, pulseCoreMat);

    rootGroup.add(coreMesh, coreWire, pulseCore);
    disposables.push(coreGeo, coreMat, coreWireGeo, coreWireMat, pulseCoreGeo, pulseCoreMat);

    const slabGeo = new THREE.BoxGeometry(1.42, 0.48, 0.06);
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x222229, metalness: 0.6, roughness: 0.3 });
    const pktGeo = new THREE.SphereGeometry(0.055, 10, 10);
    const pktMat = new THREE.MeshBasicMaterial({ color: 0xe1361c });
    disposables.push(slabGeo, sideMat, pktGeo, pktMat);

    const orbitRings = ORBIT_CONFIGS.map((cfg) => {
      const rGeo = new THREE.TorusGeometry(cfg.radius, 0.011, 12, 120);
      const rMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
      });
      const ring = new THREE.Mesh(rGeo, rMat);
      ring.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
      rootGroup.add(ring);
      disposables.push(rGeo, rMat);
      return ring;
    });

    const nodeMeshes = [];
    const linkLines = [];
    const packetMeshes = [];

    TECH_NODES.forEach((node, idx) => {
      const tex = createTechSlabTexture(node.label, node.sub);
      const faceMat = new THREE.MeshBasicMaterial({ map: tex });
      const slab = new THREE.Mesh(slabGeo, [
        sideMat,
        sideMat,
        sideMat,
        sideMat,
        faceMat,
        faceMat,
      ]);
      slab.userData = { ...node };
      rootGroup.add(slab);
      nodeMeshes.push(slab);
      disposables.push(tex, faceMat);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(1, 0, 0),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: idx % 2 === 0 ? 0xe1361c : 0xf4f4f0,
        transparent: true,
        opacity: 0.32,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      rootGroup.add(line);
      linkLines.push(line);
      disposables.push(lineGeo, lineMat);

      const pkt = new THREE.Mesh(pktGeo, pktMat);
      pkt.userData = { speed: 0.52 + (idx % 3) * 0.22, u: idx * 0.17 };
      rootGroup.add(pkt);
      packetMeshes.push(pkt);
    });

    const burstGeo = new THREE.TorusGeometry(1.0, 0.025, 12, 96);
    const burstMat = new THREE.MeshBasicMaterial({
      color: 0xe1361c,
      transparent: true,
      opacity: 0,
    });
    const burstRing = new THREE.Mesh(burstGeo, burstMat);
    rootGroup.add(burstRing);
    disposables.push(burstGeo, burstMat);

    renderer.compile(scene, camera);

    const state = {
      mouseX: 0,
      mouseY: 0,
      smoothX: 0,
      smoothY: 0,
      active: false,
      burstAge: 10.0,
      elapsed: 0,
      scrollProgress: 0.5,
    };
    const tmpVec = new THREE.Vector3();

    let rafId = 0;
    let isVisible = false;
    let isLooping = false;
    let lastNow = performance.now();
    let cachedRect = el.getBoundingClientRect();
    let rectDirty = false;
    let hudFrameSkip = 0;

    const wake = () => {
      if (!isLooping && isVisible) {
        isLooping = true;
        lastNow = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onResize = () => {
      if (!el) return;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      const aspect = w / h;
      baseCamZ = aspect < 0.85 ? 13.8 : aspect < 1.1 ? 11.4 : 8.6;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      cachedRect = el.getBoundingClientRect();
      rectDirty = false;
      if (isVisible) renderer.render(scene, camera);
    };

    const markDirty = () => {
      rectDirty = true;
    };

    function tick(now) {
      if (!isVisible) {
        isLooping = false;
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      state.elapsed += dt;
      const t = state.elapsed;

      let targetX = state.mouseX;
      let targetY = state.mouseY;
      if (!state.active) {
        targetX = Math.sin(t * 0.42) * 0.28;
        targetY = Math.cos(t * 0.56) * 0.2;
      }

      const k = 1 - Math.exp(-8 * dt);
      state.smoothX += (targetX - state.smoothX) * k;
      state.smoothY += (targetY - state.smoothY) * k;

      // Update kinetic horizon shader
      horizonUniforms.uTime.value = t;
      horizonUniforms.uMouse.value.set(state.smoothX, state.smoothY);
      horizonUniforms.uPulseAge.value = state.burstAge;

      dustPoints.rotation.y = t * 0.03 + state.smoothX * 0.12;
      dustPoints.rotation.x = state.smoothY * 0.08;

      // Scroll-driven depth & orbital rotation synced with Lenis + GSAP ScrollTrigger
      const sp = state.scrollProgress;
      const scrollZoomDelta = Math.sin(sp * Math.PI) * -1.15;
      const scrollScale = 0.86 + Math.sin(sp * Math.PI) * 0.16;
      rootGroup.scale.setScalar(scrollScale);

      coreMesh.rotation.y = t * 0.35 + state.smoothX * 0.6 + sp * 1.1;
      coreMesh.rotation.x = t * 0.22 - state.smoothY * 0.4;
      coreWire.rotation.copy(coreMesh.rotation);
      pulseCore.rotation.y = -t * 0.65;
      pulseCore.rotation.z = t * 0.45;

      const burstFactor =
        state.burstAge < 1.2 ? Math.sin((state.burstAge / 1.2) * Math.PI) : 0;
      rootGroup.rotation.y = state.smoothX * 0.42 + (sp - 0.5) * 0.48;
      rootGroup.rotation.x = -state.smoothY * 0.28 + (sp - 0.5) * 0.18;

      for (let ri = 0; ri < orbitRings.length; ri++) {
        orbitRings[ri].rotation.z += dt * ORBIT_CONFIGS[ri].spinDir * 0.09;
      }

      for (let idx = 0; idx < nodeMeshes.length; idx++) {
        const slab = nodeMeshes[idx];
        const cfg = ORBIT_CONFIGS[slab.userData.orbit];
        const ring = orbitRings[slab.userData.orbit];
        const angle = slab.userData.angle + t * slab.userData.speed;

        tmpVec.set(Math.cos(angle) * cfg.radius, Math.sin(angle) * cfg.radius, 0);
        tmpVec.applyEuler(ring.rotation);
        slab.position.copy(tmpVec);
        slab.lookAt(camera.position);

        const posArr = linkLines[idx].geometry.attributes.position.array;
        posArr[3] = tmpVec.x;
        posArr[4] = tmpVec.y;
        posArr[5] = tmpVec.z;
        linkLines[idx].geometry.attributes.position.needsUpdate = true;

        const pkt = packetMeshes[idx];
        pkt.userData.u = (pkt.userData.u + dt * (pkt.userData.speed + burstFactor * 1.4)) % 1;
        pkt.position.copy(tmpVec).multiplyScalar(pkt.userData.u);
        pkt.scale.setScalar(1 + burstFactor * 0.9);
      }

      state.burstAge += dt;
      if (state.burstAge < 1.0) {
        burstRing.scale.setScalar(1 + state.burstAge * 4.2);
        burstMat.opacity = (1 - state.burstAge) * 0.9;
        burstRing.lookAt(camera.position);
      } else {
        burstMat.opacity = 0;
      }

      camera.position.x += (state.smoothX * 0.48 - camera.position.x) * k;
      camera.position.y += (0.28 + state.smoothY * 0.35 - camera.position.y) * k;
      camera.position.z += (baseCamZ + scrollZoomDelta - camera.position.z) * k;
      camera.lookAt(0, 0, 0);

      // Update live telemetry HUD at ~15 Hz directly via DOM ref
      if (++hudFrameSkip >= 4 && hudTiltRef.current) {
        hudFrameSkip = 0;
        const rx = (state.smoothX >= 0 ? '+' : '') + state.smoothX.toFixed(2);
        const ry = (state.smoothY >= 0 ? '+' : '') + state.smoothY.toFixed(2);
        hudTiltRef.current.textContent = `VEC ${rx} / ${ry}`;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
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

    const updatePointer = (clientX, clientY) => {
      if (rectDirty) {
        cachedRect = el.getBoundingClientRect();
        rectDirty = false;
      }
      state.active = true;
      state.mouseX = Math.max(-1, Math.min(1, ((clientX - cachedRect.left) / Math.max(1, cachedRect.width)) * 2 - 1));
      state.mouseY = Math.max(-1, Math.min(1, -(((clientY - cachedRect.top) / Math.max(1, cachedRect.height)) * 2 - 1)));
      wake();
    };

    const onMove = (e) => updatePointer(e.clientX, e.clientY);
    const onTouch = (e) => {
      if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onLeave = () => {
      state.active = false;
    };
    const onClick = () => {
      state.burstAge = 0;
      wake();
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('touchmove', onTouch, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('click', onClick);
    window.addEventListener('scroll', markDirty, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    // Subtle cursor-tracking sheen on dossier metadata card
    const cardEl = metaCardRef.current;
    const onCardMove = (e) => {
      if (!cardEl) return;
      const r = cardEl.getBoundingClientRect();
      cardEl.style.setProperty('--card-mx', `${e.clientX - r.left}px`);
      cardEl.style.setProperty('--card-my', `${e.clientY - r.top}px`);
    };
    cardEl?.addEventListener('pointermove', onCardMove, { passive: true });

    const ctx = gsap.context(() => {
      gsap.fromTo(
        titleRef.current,
        { y: 34, scale: 0.96 },
        {
          y: -22,
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: stageRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
            onUpdate: (self) => {
              state.scrollProgress = self.progress;
              wake();
            },
          },
        }
      );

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

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      ctx.revert();
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('touchmove', onTouch);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('click', onClick);
      cardEl?.removeEventListener('pointermove', onCardMove);
      window.removeEventListener('scroll', markDirty);
      window.removeEventListener('resize', onResize);

      disposables.forEach((item) => item.dispose?.());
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
        {fallbackMode && <div className="spotlight-reduced-backdrop" aria-hidden="true" />}

        <div className="spotlight-vignette" aria-hidden="true" />

        <div className="spotlight-hud-corner is-left" aria-hidden="true">
          <span>19.0760° N · 72.8777° E</span>
          <span>MUMBAI · IN</span>
        </div>
        <div className="spotlight-hud-corner is-right" aria-hidden="true">
          <span ref={hudTiltRef}>VEC +0.00 / +0.00</span>
          <span>60FPS WEBGL</span>
        </div>

        <div ref={titleRef} className="spotlight-center-type">
          <div className="spotlight-kicker">SYSTEMS ARCHITECTURE · LIVE 3D</div>
          <h2 className="spotlight-heading">ABOUT ME</h2>
          <div className="spotlight-hint">Move cursor to tilt · Click to send packet burst</div>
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
