import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { assetUrl } from '../utils/assetUrl';

const PORTRAIT_VERT = `
  varying vec2 vUv;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uTime;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 diff = uv - uMouse;
    diff.x *= 0.793;
    float d = length(diff);
    float influence = smoothstep(0.32, 0.0, d) * uHover;

    // 3D depth relief + fluid ripple strictly inside cursor region
    float ripple = sin(d * 28.0 - uTime * 5.2) * 0.016 * influence;
    pos.z += influence * 0.22 + ripple;
    pos.x += (uv.x - uMouse.x) * influence * 0.025;
    pos.y += (uv.y - uMouse.y) * influence * 0.025;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const PORTRAIT_FRAG = `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform vec2 uMouse;
  uniform vec2 uTexel;
  uniform float uHover;
  uniform float uTime;

  float getLuma(vec2 uvCoord) {
    vec4 s = texture2D(uTexture, clamp(uvCoord, 0.0, 1.0));
    return dot(s.rgb, vec3(0.299, 0.587, 0.114)) * s.a;
  }

  float getAlpha(vec2 uvCoord) {
    return texture2D(uTexture, clamp(uvCoord, 0.0, 1.0)).a;
  }

  void main() {
    // Subtle optical magnification / fluid lens bend strictly where cursor passes
    vec2 diff = vUv - uMouse;
    vec2 aspectDiff = vec2(diff.x * 0.793, diff.y);
    float d = length(aspectDiff);
    float spot = smoothstep(0.28, 0.0, d) * uHover;
    float rimRing = smoothstep(0.27, 0.18, d) * smoothstep(0.08, 0.18, d) * uHover;

    vec2 lensUv = vUv - diff * (spot * 0.055 + rimRing * 0.025);
    vec4 base = texture2D(uTexture, clamp(lensUv, 0.0, 1.0));

    // Fast 8-tap outer halo silhouette ring strictly inside cursor beam (zero GPU stall)
    float aSpread =
      (getAlpha(lensUv + vec2( 3.8,  0.0) * uTexel) +
       getAlpha(lensUv + vec2(-3.8,  0.0) * uTexel) +
       getAlpha(lensUv + vec2( 0.0,  3.8) * uTexel) +
       getAlpha(lensUv + vec2( 0.0, -3.8) * uTexel) +
       getAlpha(lensUv + vec2( 5.5,  5.5) * uTexel) +
       getAlpha(lensUv + vec2(-5.5,  5.5) * uTexel) +
       getAlpha(lensUv + vec2( 5.5, -5.5) * uTexel) +
       getAlpha(lensUv + vec2(-5.5, -5.5) * uTexel)) * 0.125;

    if (base.a < 0.02) {
      float outerGlow = clamp(aSpread - base.a, 0.0, 1.0) * spot * 0.85;
      if (outerGlow < 0.01) discard;
      gl_FragColor = vec4(vec3(0.10, 0.10, 0.12), outerGlow);
      return;
    }

    // Smooth Sobel edge detection on monochrome luminance
    float tl = getLuma(lensUv + vec2(-uTexel.x,  uTexel.y));
    float t  = getLuma(lensUv + vec2( 0.0,       uTexel.y));
    float tr = getLuma(lensUv + vec2( uTexel.x,  uTexel.y));
    float l  = getLuma(lensUv + vec2(-uTexel.x,  0.0));
    float r  = getLuma(lensUv + vec2( uTexel.x,  0.0));
    float bl = getLuma(lensUv + vec2(-uTexel.x, -uTexel.y));
    float b  = getLuma(lensUv + vec2( 0.0,      -uTexel.y));
    float br = getLuma(lensUv + vec2( uTexel.x, -uTexel.y));

    float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
    float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;
    float edge = smoothstep(0.22, 0.88, sqrt(gx * gx + gy * gy));

    // Rest state: moody deep chiaroscuro B&W
    float rawBw = dot(base.rgb, vec3(0.299, 0.587, 0.114));
    float moodyBw = pow(rawBw, 1.42) * 0.82;
    vec3 restMono = vec3(moodyBw);

    // Cursor-illuminated state: lifted contrast + crisp silver-white volumetric glow on edges & suit
    float keyLit = mix(moodyBw, pow(rawBw, 0.78), 0.82);
    float innerRim = (1.0 - smoothstep(0.32, 0.94, aSpread)) * 0.95;
    float darkMask = 1.0 - smoothstep(0.12, 0.54, rawBw);
    float pulse = 0.92 + 0.08 * sin(uTime * 4.2);

    // Keep facial skin smooth; focus glowing contours on outer rim, collar, hair, and suit
    float faceBox = (1.0 - smoothstep(0.14, 0.26, abs(vUv.x - 0.5))) *
                    smoothstep(0.42, 0.50, vUv.y) * (1.0 - smoothstep(0.68, 0.76, vUv.y));
    float edgeMask = mix(1.0, 0.22, faceBox);

    // Volumetric glow concentrated along outer boundary, suit lapels, collar, and hair
    vec3 contourGlow = vec3(0.98, 0.98, 1.0) * (edge * 0.52 * edgeMask + innerRim * 0.72) * spot * pulse;
    vec3 darkSheen = vec3(0.55, 0.58, 0.64) * darkMask * (spot * 0.44 + rimRing * 0.35) * mix(1.0, 0.35, faceBox);

    vec3 litMono = clamp(vec3(keyLit) + contourGlow + darkSheen, 0.0, 1.0);
    vec3 finalRgb = mix(restMono, litMono, spot);

    gl_FragColor = vec4(finalRgb, base.a);
  }
`;

export default function InteractivePortrait({ heroRef }) {
  const containerRef = useRef(null);
  const particleCanvasRef = useRef(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  const stateRef = useRef({
    targetX: 0.5,
    targetY: 0.58,
    currX: 0.5,
    currY: 0.58,
    targetHover: 0,
    currHover: 0,
    prevX: 0.5,
    prevY: 0.58,
    pointerInside: false,
  });

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setFallbackMode(true);
      return;
    }

    const container = containerRef.current;
    const pCanvas = particleCanvasRef.current;
    if (!container || !pCanvas) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.domElement.className = 'hero-portrait-webgl';
    container.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 20);
    camera.position.set(0, 0, 3.8);

    const planeHeight = 2.036;
    const planeWidth = planeHeight * (812 / 1024);
    const geometry = new THREE.PlaneGeometry(planeWidth, planeHeight, 26, 34);

    let rafId = 0;
    let isVisible = true;
    let isRunning = false;
    let needsDraw = true;
    let lastNow = performance.now();
    const start = lastNow;

    const wake = () => {
      needsDraw = true;
      if (!isRunning && isVisible) {
        isRunning = true;
        lastNow = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    };

    const loader = new THREE.TextureLoader();
    const texture = loader.load(assetUrl('images/ayan-chiaroscuro.png'), wake);
    texture.colorSpace = THREE.LinearSRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    const material = new THREE.ShaderMaterial({
      vertexShader: PORTRAIT_VERT,
      fragmentShader: PORTRAIT_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTexture: { value: texture },
        uMouse: { value: new THREE.Vector2(0.5, 0.58) },
        uTexel: { value: new THREE.Vector2(1 / 812, 1 / 1024) },
        uHover: { value: 0 },
        uTime: { value: 0 },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    renderer.compile(scene, camera);

    // Pre-bake 2D glow sprites once to replace expensive per-particle shadowBlur
    const makeGlowSprite = (innerColor, glowColor) => {
      const s = document.createElement('canvas');
      s.width = 32;
      s.height = 32;
      const gctx = s.getContext('2d');
      const grad = gctx.createRadialGradient(16, 16, 2, 16, 16, 15);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(0.35, glowColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 32, 32);
      return s;
    };
    const darkMoteSprite = makeGlowSprite('rgba(17,17,19,0.95)', 'rgba(255,255,255,0.75)');
    const lightMoteSprite = makeGlowSprite('rgba(255,255,255,0.98)', 'rgba(255,255,255,0.55)');

    // Sample particles strictly from dark suit, dark hair, and outer silhouette edge (zero facial speckles)
    const ctx2d = pCanvas.getContext('2d');
    const particles = [];
    const sampleImg = new Image();
    sampleImg.src = assetUrl('images/ayan-chiaroscuro.png');
    sampleImg.onload = () => {
      const sw = 128;
      const sh = 160;
      const off = document.createElement('canvas');
      off.width = sw;
      off.height = sh;
      const octx = off.getContext('2d');
      octx.drawImage(sampleImg, 0, 0, sw, sh);
      const imgData = octx.getImageData(0, 0, sw, sh).data;

      for (let y = 3; y < sh - 3; y += 2) {
        for (let x = 3; x < sw - 3; x += 2) {
          const idx = (y * sw + x) * 4;
          const a = imgData[idx + 3];
          if (a < 130) continue;
          const c = imgData[idx];
          const aUp = imgData[((y - 2) * sw + x) * 4 + 3];
          const aLeft = imgData[(y * sw + (x - 2)) * 4 + 3];
          const aRight = imgData[(y * sw + (x + 2)) * 4 + 3];
          const isOuterRim = aUp < 90 || aLeft < 90 || aRight < 90;
          const isSuitOrTopHair = y < sh * 0.22 || y > sh * 0.56;
          const isDarkSuitOrHair = isSuitOrTopHair && c < 36 && Math.random() > 0.76;
          if (isOuterRim || isDarkSuitOrHair) {
            particles.push({
              nx: x / sw,
              ny: y / sh,
              isOuterRim,
              ox: 0,
              oy: 0,
              vx: 0,
              vy: 0,
              size: isOuterRim ? 1.85 : 1.5,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }
      }
      wake();
    };

    let cachedRect = container.getBoundingClientRect();
    let rectDirty = false;
    const markRectDirty = () => {
      rectDirty = true;
    };

    const syncSizes = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      pCanvas.width = Math.round(w * dpr);
      pCanvas.height = Math.round(h * dpr);
      pCanvas.style.width = `${w}px`;
      pCanvas.style.height = `${h}px`;
      cachedRect = container.getBoundingClientRect();
      rectDirty = false;
      wake();
    };
    syncSizes();

    const updateFromClient = (clientX, clientY) => {
      if (rectDirty) {
        cachedRect = container.getBoundingClientRect();
        rectDirty = false;
      }
      const rect = cachedRect;
      const nx = (clientX - rect.left) / Math.max(1, rect.width);
      const ny = (clientY - rect.top) / Math.max(1, rect.height);
      const clampedX = Math.max(-0.25, Math.min(1.25, nx));
      const clampedY = Math.max(-0.2, Math.min(1.2, ny));

      stateRef.current.targetX = clampedX;
      stateRef.current.targetY = 1.0 - clampedY;
      stateRef.current.pointerInside = nx >= -0.35 && nx <= 1.35 && ny >= -0.15 && ny <= 1.15;
      stateRef.current.targetHover = stateRef.current.pointerInside ? 1.0 : 0.0;
      wake();
    };

    const heroEl = heroRef?.current || window;
    const onMove = (e) => updateFromClient(e.clientX, e.clientY);
    const onTouch = (e) => {
      if (e.touches[0]) updateFromClient(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onLeave = () => {
      stateRef.current.pointerInside = false;
      stateRef.current.targetHover = 0;
      wake();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? true;
        if (isVisible) {
          rectDirty = true;
          wake();
        } else {
          isRunning = false;
          cancelAnimationFrame(rafId);
        }
      },
      { rootMargin: '120px 0px' }
    );
    observer.observe(container);

    heroEl.addEventListener('pointermove', onMove, { passive: true });
    heroEl.addEventListener('touchmove', onTouch, { passive: true });
    heroEl.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', markRectDirty, { passive: true });
    window.addEventListener('resize', syncSizes, { passive: true });

    function animate(now) {
      if (!isVisible) {
        isRunning = false;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      const elapsed = (now - start) * 0.001;
      const st = stateRef.current;

      const kPos = 1 - Math.exp(-12 * dt);
      const kHov = 1 - Math.exp(-9 * dt);

      st.prevX = st.currX;
      st.prevY = st.currY;
      st.currX += (st.targetX - st.currX) * kPos;
      st.currY += (st.targetY - st.currY) * kPos;
      st.currHover += (st.targetHover - st.currHover) * kHov;

      const velX = (st.currX - st.prevX) * 18;
      const velY = (st.currY - st.prevY) * 18;

      mesh.rotation.y = (st.currX - 0.5) * 0.09 * st.currHover;
      mesh.rotation.x = -(st.currY - 0.5) * 0.06 * st.currHover;

      material.uniforms.uMouse.value.set(st.currX, st.currY);
      material.uniforms.uHover.value = st.currHover;
      material.uniforms.uTime.value = elapsed;

      renderer.render(scene, camera);

      if (ctx2d) {
        const cw = pCanvas.width;
        const ch = pCanvas.height;
        ctx2d.clearRect(0, 0, cw, ch);

        if (st.currHover > 0.015 && particles.length > 0) {
          const cursorPxX = st.currX * cw;
          const cursorPxY = (1.0 - st.currY) * ch;
          const radius = cw * 0.30;
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const px = p.nx * cw;
            const py = p.ny * ch;
            const dx = px - cursorPxX;
            const dy = py - cursorPxY;
            const dist = Math.hypot(dx, dy);

            if (dist < radius) {
              const force = (1.0 - dist / radius) * st.currHover;
              const angle = p.phase + elapsed * 2.7;
              p.vx += (Math.cos(angle) * 0.85 + velX * 1.55 + (dx / (dist + 8)) * 1.25) * force;
              p.vy += (Math.sin(angle) * 0.85 - velY * 1.55 + (dy / (dist + 8)) * 1.25) * force;
            }

            p.vx = (p.vx - p.ox * 0.13) * 0.82;
            p.vy = (p.vy - p.oy * 0.13) * 0.82;
            p.ox += p.vx;
            p.oy += p.vy;

            if (dist < radius) {
              const alpha = Math.pow(1.0 - dist / radius, 1.2) * st.currHover;
              if (alpha > 0.05) {
                const drawRadius = p.size * dpr * 4.5;
                ctx2d.globalAlpha = Math.min(1, alpha * (p.isOuterRim ? 0.85 : 0.95));
                ctx2d.drawImage(
                  p.isOuterRim ? darkMoteSprite : lightMoteSprite,
                  px + p.ox - drawRadius,
                  py + p.oy - drawRadius,
                  drawRadius * 2,
                  drawRadius * 2
                );
              }
            }
          }
          ctx2d.globalAlpha = 1;
        }
      }

      const active =
        needsDraw ||
        st.currHover > 0.008 ||
        Math.abs(st.targetX - st.currX) > 0.001 ||
        Math.abs(st.targetY - st.currY) > 0.001 ||
        Math.abs(st.targetHover - st.currHover) > 0.002;
      needsDraw = false;

      if (active) {
        rafId = requestAnimationFrame(animate);
      } else {
        isRunning = false;
      }
    }

    wake();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      heroEl.removeEventListener('pointermove', onMove);
      heroEl.removeEventListener('touchmove', onTouch);
      heroEl.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', markRectDirty);
      window.removeEventListener('resize', syncSizes);
      geometry.dispose();
      texture.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [heroRef]);

  return (
    <div ref={containerRef} className="hero-portrait-frame">
      {fallbackMode && (
        <img
          src={assetUrl('images/ayan-chiaroscuro.png')}
          alt="Monochrome portrait of Ayan Salim Shaikh"
          className="hero-portrait-img"
        />
      )}
      <canvas
        ref={particleCanvasRef}
        className="hero-portrait-particles"
        aria-hidden="true"
      />
      <span className="sr-only">
        Interactive monochrome studio portrait of Ayan Salim Shaikh that illuminates and disperses luminous contour particles where your cursor moves.
      </span>
    </div>
  );
}
