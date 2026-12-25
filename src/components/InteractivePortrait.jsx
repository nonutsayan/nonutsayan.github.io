import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { assetUrl } from '../utils/assetUrl';

gsap.registerPlugin(ScrollTrigger);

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
  uniform float uMeshAlpha;

  float getLuma(vec2 uvCoord) {
    vec4 s = texture2D(uTexture, clamp(uvCoord, 0.0, 1.0));
    return dot(s.rgb, vec3(0.299, 0.587, 0.114)) * s.a;
  }

  float getAlpha(vec2 uvCoord) {
    return texture2D(uTexture, clamp(uvCoord, 0.0, 1.0)).a;
  }

  void main() {
    if (uMeshAlpha <= 0.005) discard;

    vec2 diff = vUv - uMouse;
    vec2 aspectDiff = vec2(diff.x * 0.793, diff.y);
    float d = length(aspectDiff);
    float spot = smoothstep(0.28, 0.0, d) * uHover;
    float rimRing = smoothstep(0.27, 0.18, d) * smoothstep(0.08, 0.18, d) * uHover;

    vec2 lensUv = vUv - diff * (spot * 0.055 + rimRing * 0.025);
    vec4 base = texture2D(uTexture, clamp(lensUv, 0.0, 1.0));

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
      float outerGlow = clamp(aSpread - base.a, 0.0, 1.0) * spot * 0.85 * uMeshAlpha;
      if (outerGlow < 0.01) discard;
      gl_FragColor = vec4(vec3(0.10, 0.10, 0.12), outerGlow);
      return;
    }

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

    float rawBw = dot(base.rgb, vec3(0.299, 0.587, 0.114));
    float moodyBw = pow(rawBw, 1.42) * 0.82;
    vec3 restMono = vec3(moodyBw);

    float keyLit = mix(moodyBw, pow(rawBw, 0.78), 0.82);
    float innerRim = (1.0 - smoothstep(0.32, 0.94, aSpread)) * 0.95;
    float darkMask = 1.0 - smoothstep(0.12, 0.54, rawBw);
    float pulse = 0.92 + 0.08 * sin(uTime * 4.2);

    float faceBox = (1.0 - smoothstep(0.14, 0.26, abs(vUv.x - 0.5))) *
                    smoothstep(0.42, 0.50, vUv.y) * (1.0 - smoothstep(0.68, 0.76, vUv.y));
    float edgeMask = mix(1.0, 0.22, faceBox);

    vec3 contourGlow = vec3(0.98, 0.98, 1.0) * (edge * 0.52 * edgeMask + innerRim * 0.72) * spot * pulse;
    vec3 darkSheen = vec3(0.55, 0.58, 0.64) * darkMask * (spot * 0.44 + rimRing * 0.35) * mix(1.0, 0.35, faceBox);

    vec3 litMono = clamp(vec3(keyLit) + contourGlow + darkSheen, 0.0, 1.0);
    vec3 finalRgb = mix(restMono, litMono, spot);

    gl_FragColor = vec4(finalRgb, base.a * uMeshAlpha);
  }
`;

const PARTICLE_VERT = `
  attribute vec3 aScatter;
  attribute float aLuma;
  attribute float aSeed;

  uniform float uAssemble;
  uniform float uDisperse;
  uniform float uTime;
  uniform float uPointSize;
  uniform vec2 uMouse;
  uniform float uHover;

  varying float vLuma;
  varying float vAlpha;

  void main() {
    vLuma = aLuma;

    // Full-screen organic swirl convergence from anywhere across Hero -> exact portrait pixels
    float localIn = clamp((uAssemble - aSeed * 0.42) / 0.58, 0.0, 1.0);
    float easeIn = localIn < 0.5 ? 4.0 * localIn * localIn * localIn : 1.0 - pow(-2.0 * localIn + 2.0, 3.0) / 2.0;
    float inScatter = 1.0 - easeIn;

    // Scroll-driven wind-swept dispersion (organic curved streams, zero box shape)
    float localOut = clamp((uDisperse - aSeed * 0.28) / 0.72, 0.0, 1.0);
    float outEase = localOut * localOut;

    vec3 pos = position;

    // Wide organic orbital swirl during initial assembly
    float swirlAngle = inScatter * (2.6 + aSeed * 2.2);
    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);
    vec2 rotScatter = vec2(
      aScatter.x * cs - aScatter.y * sn,
      aScatter.x * sn + aScatter.y * cs
    );
    pos.xy += rotScatter * inScatter;
    pos.z += aScatter.z * inScatter;

    // Organic rising curl dispersion on scroll down
    float windCurl = sin(uTime * 1.4 + aSeed * 9.42) * 0.45 * outEase;
    pos.x += aScatter.x * 0.65 * outEase + windCurl;
    pos.y += outEase * (1.85 + aSeed * 1.35) + aScatter.y * 0.42 * outEase;
    pos.z += aScatter.z * 0.7 * outEase;

    // Subtle pointer curl near cursor when assembled
    vec2 mWorld = vec2((uMouse.x - 0.5) * 1.6, (uMouse.y - 0.5) * 2.0);
    float dMouse = length(pos.xy - mWorld);
    float mForce = smoothstep(0.42, 0.0, dMouse) * uHover * easeIn * (1.0 - outEase);
    pos.z += mForce * 0.18 + sin(uTime * 3.0 + aSeed * 12.0) * 0.015 * mForce;

    // Opacity: crisp individual particles while streaming in, cross-fading to photo once converged, and fading cleanly on scroll out
    float assemblyPresence = 1.0 - smoothstep(0.80, 1.0, uAssemble);
    float dispersePresence = smoothstep(0.01, 0.14, uDisperse) * (1.0 - smoothstep(0.66, 0.98, uDisperse));
    vAlpha = clamp(assemblyPresence + dispersePresence, 0.0, 1.0);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = uPointSize * (0.85 + aSeed * 0.4 + inScatter * 0.35 + outEase * 0.3) * (6.84 / max(1.0, -mvPos.z));
  }
`;

const PARTICLE_FRAG = `
  varying float vLuma;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.12, r);
    vec3 col = mix(vec3(0.07, 0.07, 0.09), vec3(0.68, 0.70, 0.74), vLuma);
    gl_FragColor = vec4(col, soft * vAlpha * 0.96);
  }
`;

export default function InteractivePortrait({ heroRef, introDone = true }) {
  const containerRef = useRef(null);
  const particleCanvasRef = useRef(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  const animControlRef = useRef({
    assemble: 0,
    disperse: 0,
    wake: null,
  });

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

  // Trigger particle -> portrait assembly right as Preloader curtain clears
  useEffect(() => {
    if (!introDone) return;
    const ctrl = animControlRef.current;
    const tw = gsap.to(ctrl, {
      assemble: 1,
      delay: 0.85,
      duration: 2.15,
      ease: 'power2.inOut',
      onUpdate: () => ctrl.wake?.(),
    });
    return () => tw.kill();
  }, [introDone]);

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

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.domElement.className = 'hero-portrait-webgl';
    container.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 40);
    const planeHeight = 2.036;
    const planeWidth = planeHeight * (812 / 1024);
    const geometry = new THREE.PlaneGeometry(planeWidth, planeHeight, 26, 34);

    let camZRef = 8.0;
    const syncCameraAndOffset = () => {
      const box = container.getBoundingClientRect();
      const cBox = renderer.domElement.getBoundingClientRect();
      const cw = Math.max(1, Math.round(cBox.width));
      const ch = Math.max(1, Math.round(cBox.height));
      const bh = Math.max(1, box.height);
      const fovRad = (30 * Math.PI) / 180;
      camZRef = (planeHeight / (2 * Math.tan(fovRad / 2))) * (ch / bh);
      camera.aspect = cw / ch;
      camera.position.set(0, 0, camZRef);
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch, false);

      const worldPerPx = planeHeight / bh;
      const dxPx = box.left + box.width / 2 - (cBox.left + cBox.width / 2);
      const dyPx = -(box.top + box.height / 2 - (cBox.top + cBox.height / 2));
      const ox = dxPx * worldPerPx;
      const oy = dyPx * worldPerPx;
      return { ox, oy };
    };
    const initOffset = syncCameraAndOffset();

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
    animControlRef.current.wake = wake;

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
        uMeshAlpha: { value: 0 },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(initOffset.ox, initOffset.oy, 0);
    scene.add(mesh);

    // GPU Portrait Pixel Particle System (assemble on enter + disperse on scroll)
    let pointsGeo = null;
    let pointsMat = null;
    let pointsMesh = null;

    // 2D Hover glow sprites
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

    const ctx2d = pCanvas.getContext('2d');
    const hoverParticles = [];

    const sampleImg = new Image();
    sampleImg.src = assetUrl('images/ayan-chiaroscuro.png');
    sampleImg.onload = () => {
      const sw = 114;
      const sh = 144;
      const off = document.createElement('canvas');
      off.width = sw;
      off.height = sh;
      const octx = off.getContext('2d');
      octx.drawImage(sampleImg, 0, 0, sw, sh);
      const imgData = octx.getImageData(0, 0, sw, sh).data;

      const positions = [];
      const scatters = [];
      const lumas = [];
      const seeds = [];

      for (let y = 1; y < sh - 1; y++) {
        for (let x = 1; x < sw - 1; x++) {
          const idx = (y * sw + x) * 4;
          const a = imgData[idx + 3];
          if (a < 95) continue;

          const nx = x / sw;
          const ny = y / sh;
          const lum = (imgData[idx] * 0.299 + imgData[idx + 1] * 0.587 + imgData[idx + 2] * 0.114) / 255;

          const px = (nx - 0.5) * planeWidth;
          const py = (0.5 - ny) * planeHeight;
          positions.push(px, py, 0.01);

          // Deterministic wide organic scatter across the entire Hero canvas (non-rectangular radial/elliptical distribution)
          const h1 = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          const h2 = Math.sin(x * 39.346 + y * 11.135) * 24634.6345;
          const h3 = Math.sin(x * 71.131 + y * 43.917) * 19283.4712;
          const r1 = h1 - Math.floor(h1);
          const r2 = h2 - Math.floor(h2);
          const r3 = h3 - Math.floor(h3);
          const angle = r1 * Math.PI * 2;
          const rad = 0.8 + Math.pow(r2, 0.72) * 3.8;
          scatters.push(
            Math.cos(angle) * rad * 1.45,
            Math.sin(angle) * rad * 0.85,
            (r3 - 0.35) * 3.4
          );
          lumas.push(lum);
          seeds.push(r3);

          // Also retain crisp rim/suit 2D hover motes
          if (x % 2 === 0 && y % 2 === 0 && x >= 3 && x < sw - 3 && y >= 3 && y < sh - 3) {
            const aUp = imgData[((y - 2) * sw + x) * 4 + 3];
            const aLeft = imgData[(y * sw + (x - 2)) * 4 + 3];
            const aRight = imgData[(y * sw + (x + 2)) * 4 + 3];
            const isOuterRim = aUp < 90 || aLeft < 90 || aRight < 90;
            const isSuitOrTopHair = y < sh * 0.22 || y > sh * 0.56;
            const isDarkSuitOrHair = isSuitOrTopHair && imgData[idx] < 36 && r1 > 0.74;
            if (isOuterRim || isDarkSuitOrHair) {
              hoverParticles.push({
                nx,
                ny,
                isOuterRim,
                ox: 0,
                oy: 0,
                vx: 0,
                vy: 0,
                size: isOuterRim ? 1.85 : 1.5,
                phase: r1 * Math.PI * 2,
              });
            }
          }
        }
      }

      pointsGeo = new THREE.BufferGeometry();
      pointsGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      pointsGeo.setAttribute('aScatter', new THREE.Float32BufferAttribute(scatters, 3));
      pointsGeo.setAttribute('aLuma', new THREE.Float32BufferAttribute(lumas, 1));
      pointsGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));

      pointsMat = new THREE.ShaderMaterial({
        vertexShader: PARTICLE_VERT,
        fragmentShader: PARTICLE_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uAssemble: { value: animControlRef.current.assemble },
          uDisperse: { value: animControlRef.current.disperse },
          uTime: { value: 0 },
          uPointSize: { value: 4.1 * dpr },
          uMouse: { value: new THREE.Vector2(0.5, 0.58) },
          uHover: { value: 0 },
        },
      });

      pointsMesh = new THREE.Points(pointsGeo, pointsMat);
      const offNow = syncCameraAndOffset();
      pointsMesh.position.set(offNow.ox, offNow.oy, 0);
      mesh.position.set(offNow.ox, offNow.oy, 0);
      scene.add(pointsMesh);
      renderer.compile(scene, camera);
      wake();
    };

    renderer.compile(scene, camera);

    // Lenis + GSAP ScrollTrigger scrub: smoothly disperse portrait into drifting particles on scroll down
    const st = ScrollTrigger.create({
      trigger: heroRef?.current || container,
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      onUpdate: (self) => {
        animControlRef.current.disperse = Math.min(1, Math.max(0, self.progress * 1.65));
        wake();
      },
    });

    let cachedRect = container.getBoundingClientRect();
    let rectDirty = false;
    const markRectDirty = () => {
      rectDirty = true;
    };

    const syncSizes = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const curDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const offNow = syncCameraAndOffset();
      mesh.position.set(offNow.ox, offNow.oy, 0);
      if (pointsMesh) pointsMesh.position.set(offNow.ox, offNow.oy, 0);
      if (pointsMat) pointsMat.uniforms.uPointSize.value = 3.8 * curDpr * (camZRef / 6.84);
      pCanvas.width = Math.round(w * curDpr);
      pCanvas.height = Math.round(h * curDpr);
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
      const stVals = stateRef.current;
      const ctrl = animControlRef.current;

      const kPos = 1 - Math.exp(-12 * dt);
      const kHov = 1 - Math.exp(-9 * dt);

      stVals.prevX = stVals.currX;
      stVals.prevY = stVals.currY;
      stVals.currX += (stVals.targetX - stVals.currX) * kPos;
      stVals.currY += (stVals.targetY - stVals.currY) * kPos;
      stVals.currHover += (stVals.targetHover - stVals.currHover) * kHov;

      const velX = (stVals.currX - stVals.prevX) * 18;
      const velY = (stVals.currY - stVals.prevY) * 18;

      // Cross-fade solid chiaroscuro portrait mesh cleanly after particles converge & before scroll dispersion
      const asmFade = Math.max(0, Math.min(1, (ctrl.assemble - 0.72) / 0.26));
      const dispFade = 1.0 - Math.max(0, Math.min(1, (ctrl.disperse - 0.02) / 0.3));
      const meshAlpha = asmFade * dispFade;

      mesh.rotation.y = (stVals.currX - 0.5) * 0.09 * stVals.currHover;
      mesh.rotation.x = -(stVals.currY - 0.5) * 0.06 * stVals.currHover;

      material.uniforms.uMouse.value.set(stVals.currX, stVals.currY);
      material.uniforms.uHover.value = stVals.currHover;
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uMeshAlpha.value = meshAlpha;

      if (pointsMat) {
        pointsMat.uniforms.uAssemble.value = ctrl.assemble;
        pointsMat.uniforms.uDisperse.value = ctrl.disperse;
        pointsMat.uniforms.uTime.value = elapsed;
        pointsMat.uniforms.uMouse.value.set(stVals.currX, stVals.currY);
        pointsMat.uniforms.uHover.value = stVals.currHover;
      }

      renderer.render(scene, camera);

      if (ctx2d) {
        const cw = pCanvas.width;
        const ch = pCanvas.height;
        ctx2d.clearRect(0, 0, cw, ch);

        if (stVals.currHover > 0.015 && meshAlpha > 0.25 && hoverParticles.length > 0) {
          const cursorPxX = stVals.currX * cw;
          const cursorPxY = (1.0 - stVals.currY) * ch;
          const radius = cw * 0.3;
          const curDpr = Math.min(window.devicePixelRatio || 1, 1.5);

          for (let i = 0; i < hoverParticles.length; i++) {
            const p = hoverParticles[i];
            const px = p.nx * cw;
            const py = p.ny * ch;
            const dx = px - cursorPxX;
            const dy = py - cursorPxY;
            const dist = Math.hypot(dx, dy);

            if (dist < radius) {
              const force = (1.0 - dist / radius) * stVals.currHover;
              const angle = p.phase + elapsed * 2.7;
              p.vx += (Math.cos(angle) * 0.85 + velX * 1.55 + (dx / (dist + 8)) * 1.25) * force;
              p.vy += (Math.sin(angle) * 0.85 - velY * 1.55 + (dy / (dist + 8)) * 1.25) * force;
            }

            p.vx = (p.vx - p.ox * 0.13) * 0.82;
            p.vy = (p.vy - p.oy * 0.13) * 0.82;
            p.ox += p.vx;
            p.oy += p.vy;

            if (dist < radius) {
              const alpha = Math.pow(1.0 - dist / radius, 1.2) * stVals.currHover * meshAlpha;
              if (alpha > 0.05) {
                const drawRadius = p.size * curDpr * 4.5;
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
        ctrl.assemble < 0.999 ||
        (ctrl.disperse > 0.001 && ctrl.disperse < 0.999) ||
        stVals.currHover > 0.008 ||
        Math.abs(stVals.targetX - stVals.currX) > 0.001 ||
        Math.abs(stVals.targetY - stVals.currY) > 0.001 ||
        Math.abs(stVals.targetHover - stVals.currHover) > 0.002;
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
      st.kill();
      observer.disconnect();
      heroEl.removeEventListener('pointermove', onMove);
      heroEl.removeEventListener('touchmove', onTouch);
      heroEl.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', markRectDirty);
      window.removeEventListener('resize', syncSizes);
      geometry.dispose();
      texture.dispose();
      material.dispose();
      pointsGeo?.dispose();
      pointsMat?.dispose();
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
        Interactive monochrome studio portrait of Ayan Salim Shaikh that assembles from particles on reveal and disperses into luminous particles as you scroll.
      </span>
    </div>
  );
}
