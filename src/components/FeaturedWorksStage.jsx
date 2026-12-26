import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, ChevronLeft, ChevronRight, ExternalLink, Github, Layers } from 'lucide-react';
import { PROJECTS, RIBBON_SLIDES } from '../data/portfolioData';

gsap.registerPlugin(ScrollTrigger);

const VERT_SHADER = `
  varying vec2 vUv;
  uniform float uArcWorldX;
  uniform float uRadius;
  uniform float uArcFactor;
  uniform float uScale;
  uniform float uVelocity;
  uniform float uHover;
  uniform float uStackBend;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Bend continuously along a concave panoramic cylinder during Ribbon phase
    float localX = pos.x * uScale;
    float wx = uArcWorldX + localX;
    float theta = clamp(wx / uRadius, -1.22, 1.22);
    float cylX = sin(theta) * uRadius;
    float cylZ = uRadius * (1.0 - cos(theta));

    float deltaX = (cylX - wx) / max(uScale, 0.08);
    float deltaZ = cylZ / max(uScale, 0.08);
    float shear = sin(uv.y * 3.1415926) * uVelocity * 0.14 * uArcFactor;

    pos.x += deltaX * uArcFactor + shear;
    pos.z += deltaZ * uArcFactor + uHover * 0.22;

    // Subtle longitudinal arch during WORKS '26 3D Stack phase
    float yOff = uv.y - 0.5;
    pos.z -= (yOff * yOff) * 0.18 * uStackBend;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAG_SHADER = `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uHover;
  uniform float uDim;
  uniform float uOpacity;

  void main() {
    vec2 uv = vUv;
    vec4 tex = texture2D(uTexture, uv);

    // Smooth rounded corner mask in UV space (card aspect ~16:10)
    vec2 halfSize = vec2(0.495, 0.492);
    vec2 p = abs(uv - 0.5) - (halfSize - vec2(0.022));
    float distCorner = length(max(p, 0.0)) - 0.022;
    float cornerAlpha = 1.0 - smoothstep(-0.004, 0.004, distCorner);
    if (cornerAlpha < 0.01 || uOpacity < 0.01) discard;

    // Crisp dark architectural card frame border
    float innerEdgeX = min(uv.x, 1.0 - uv.x);
    float innerEdgeY = min(uv.y, 1.0 - uv.y);
    float borderMask = smoothstep(0.007, 0.012, innerEdgeX) * smoothstep(0.011, 0.017, innerEdgeY);

    vec3 frameColor = vec3(0.08, 0.08, 0.095);
    vec3 color = mix(frameColor, tex.rgb, borderMask);
    color *= mix(0.92, 1.05, uHover);
    color *= uDim;

    gl_FragColor = vec4(color, uOpacity * cornerAlpha);
  }
`;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const wrapSym = (val, span) => ((((val + span / 2) % span) + span) % span) - span / 2;
const normalizeAngle = (rad) => {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
};
const lerpAngle = (a, b, t) => a + normalizeAngle(b - a) * t;

const SLIDE_COUNT = RIBBON_SLIDES.length;
const RIB_SPACING = 3.05;
const TOTAL_RIB_WIDTH = SLIDE_COUNT * RIB_SPACING;

export default function FeaturedWorksStage({ onSelectProject, onScrollToPosition }) {
  const trackRef = useRef(null);
  const canvasMountRef = useRef(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  // React UI state updated strictly on phase/index transitions (never every scroll frame)
  const [uiState, setUiState] = useState({
    phase: 'fan', // 'fan' | 'ribbon' | 'toHex' | 'hex' | 'toStack' | 'stack'
    ribbonIdx: 0,
    stackSlideIdx: 0,
    hexVisible: false,
    stackVisible: false,
    ribbonLabelOpacity: 1,
  });

  const animRef = useRef({
    targetProgress: 0,
    currProgress: 0,
    velocity: 0,
    dragTarget: 0,
    dragCurr: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartVal: 0,
    dragMoved: false,
  });

  const slideToProject = useMemo(() => {
    const map = {};
    PROJECTS.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setFallbackMode(true);
      return;
    }

    const track = trackRef.current;
    const mount = canvasMountRef.current;
    if (!track || !mount) return;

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

    const w0 = Math.max(1, mount.clientWidth);
    const h0 = Math.max(1, mount.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w0, h0);
    renderer.domElement.className = 'unified-works-canvas';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 60);
    const syncCamera = (w, h) => {
      const aspect = w / Math.max(1, h);
      camera.aspect = aspect;
      camera.fov = aspect < 1.1 ? 46 : 40;
      camera.position.set(0, 0.04, aspect < 1.35 ? 6.55 + (1.35 - aspect) * 2.2 : 6.55);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    syncCamera(w0, h0);

    let rafId = 0;
    let isInView = false;
    let isLooping = false;
    let needsRender = true;
    let pointerMoved = false;
    let settleFrames = 0;
    let lastNow = performance.now();

    const wake = (moved = false) => {
      needsRender = true;
      settleFrames = 0;
      if (moved) pointerMoved = true;
      if (!isLooping && isInView) {
        isLooping = true;
        lastNow = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const loader = new THREE.TextureLoader();
    const planeGeo = new THREE.PlaneGeometry(2.68, 1.66, 24, 10);
    const meshes = [];
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-9, -9);
    RIBBON_SLIDES.forEach((slide, idx) => {
      const tex = loader.load(slide.image, () => wake());
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;

      const mat = new THREE.ShaderMaterial({
        vertexShader: VERT_SHADER,
        fragmentShader: FRAG_SHADER,
        transparent: true,
        depthWrite: true,
        side: THREE.FrontSide,
        uniforms: {
          uTexture: { value: tex },
          uArcWorldX: { value: 0 },
          uRadius: { value: 4.85 },
          uArcFactor: { value: 1 },
          uScale: { value: 1 },
          uVelocity: { value: 0 },
          uHover: { value: 0 },
          uDim: { value: 1 },
          uOpacity: { value: 1 },
          uStackBend: { value: 0 },
        },
      });

      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.userData = { index: idx, projectId: slide.projectId };
      scene.add(mesh);
      meshes.push(mesh);
    });

    // Pre-compile WebGL shaders up front so scrolling into #works never stalls
    renderer.compile(scene, camera);

    let cachedMountRect = renderer.domElement.getBoundingClientRect();
    let mountRectDirty = false;
    const getMountRect = () => {
      if (mountRectDirty) {
        cachedMountRect = renderer.domElement.getBoundingClientRect();
        mountRectDirty = false;
      }
      return cachedMountRect;
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = entry?.isIntersecting ?? false;
        if (isInView) {
          mountRectDirty = true;
          wake();
        } else {
          isLooping = false;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(track);

    // ScrollTrigger pinned master timeline (Desktop >= 961px)
    const mm = gsap.matchMedia();
    mm.add('(min-width: 961px)', () => {
      const st = ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          animRef.current.targetProgress = self.progress;
          wake();
        },
      });
      return () => st.kill();
    });

    const onResize = () => {
      if (!mount) return;
      syncCamera(Math.max(1, mount.clientWidth), Math.max(1, mount.clientHeight));
      mountRectDirty = true;
      wake();
    };

    const onPointerDown = (e) => {
      if (e.target !== renderer.domElement) return;
      const st = animRef.current;
      // Interactive drag enabled during Ribbon phase
      if (st.currProgress < 0.42) {
        st.isDragging = true;
        st.dragMoved = false;
        st.dragStartX = e.clientX;
        st.dragStartVal = st.dragTarget;
        wake(true);
      }
    };

    const onPointerMove = (e) => {
      if (!isInView) return;
      const rect = getMountRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const st = animRef.current;
      if (st.isDragging) {
        const dx = e.clientX - st.dragStartX;
        if (Math.abs(dx) > 5) st.dragMoved = true;
        st.dragTarget = st.dragStartVal - dx * 0.011;
      }
      wake(true);
    };

    const onPointerUp = (e) => {
      const st = animRef.current;
      const wasMoved = st.dragMoved;
      st.isDragging = false;
      if (!wasMoved && isInView && e.target === renderer.domElement) {
        const rect = getMountRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(meshes).filter((h) => h.object.material.uniforms.uOpacity.value > 0.25);
        if (hits.length > 0) {
          onSelectProject?.(hits[0].object.userData.projectId);
        }
      }
      wake(true);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize, { passive: true });

    let lastUiKey = '';
    let cachedHoveredIdx = -1;

    function tick(now) {
      if (!isInView) {
        isLooping = false;
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
      lastNow = now;
      const st = animRef.current;

      const kProg = 1 - Math.exp(-8.5 * dt);
      const kDrag = 1 - Math.exp(-8.5 * dt);
      const kVel = 1 - Math.exp(-8.0 * dt);
      const kHover = 1 - Math.exp(-12 * dt);

      const prevP = st.currProgress;
      st.currProgress += (st.targetProgress - st.currProgress) * kProg;
      st.dragCurr += (st.dragTarget - st.dragCurr) * kDrag;
      const dp = st.currProgress - prevP;
      st.velocity += (dp * 80 - st.velocity) * kVel;

      const p = clamp01(st.currProgress);

      // Phase coordinates
      const fanT = smoothstep(0.0, 0.08, p);
      const ribT = clamp01((p - 0.08) / 0.32);
      const morphHexT = smoothstep(0.40, 0.50, p);
      const hexHoldT = clamp01((p - 0.50) / 0.12);
      const morphStackT = smoothstep(0.62, 0.72, p);
      const stackT = clamp01((p - 0.72) / 0.23);
      const exitT = smoothstep(0.95, 1.0, p);

      // Ribbon horizontal advance glides across all 6 cards, settling manual drag cleanly before Hexagon morph
      const dragDamped = st.dragCurr * (1.0 - smoothstep(0.36, 0.42, p));
      const ribbonScroll = ribT * 5.0 * RIB_SPACING + dragDamped;
      const currentSpacing = lerp(1.88, RIB_SPACING, fanT);
      const dynamicTotalW = SLIDE_COUNT * currentSpacing;

      // Subtle pointer parallax
      const lookX = pointer.x > -2 ? pointer.x * 0.04 : 0;
      const lookY = pointer.y > -2 ? pointer.y * 0.03 : 0;

      const movingFast = Math.abs(st.targetProgress - st.currProgress) > 0.0002 || Math.abs(st.dragTarget - st.dragCurr) > 0.0005;
      if (pointerMoved || movingFast) {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(meshes).filter((h) => h.object.material.uniforms.uOpacity.value > 0.25);
        cachedHoveredIdx = hits.length > 0 ? hits[0].object.userData.index : -1;
        renderer.domElement.style.cursor = cachedHoveredIdx >= 0 ? 'pointer' : st.isDragging ? 'grabbing' : p < 0.41 ? 'grab' : 'default';
        pointerMoved = false;
      }

      let closestRibbonIdx = 0;
      let closestRibbonDist = Infinity;
      let hoverAnimating = false;

      const hexSpin = hexHoldT * 0.88 + smoothstep(0.62, 0.68, p) * 0.16;
      const stackCursor = stackT * (SLIDE_COUNT - 1);

      meshes.forEach((mesh, i) => {
        // 1. RIBBON POSE
        const rawRibX = wrapSym(i * currentSpacing - ribbonScroll, dynamicTotalW);
        if (Math.abs(rawRibX) < closestRibbonDist) {
          closestRibbonDist = Math.abs(rawRibX);
          closestRibbonIdx = i;
        }
        const ribScale = lerp(0.58, 1.0, fanT);
        const ribPos = {
          x: rawRibX,
          y: lerp(-0.18, -0.02, fanT) + lookY * 0.5,
          z: lerp(-0.4, 0.0, fanT),
          rx: lookY * 0.4,
          ry: 0,
          rz: 0,
          scale: ribScale,
          opacity: 1.0,
        };

        // 2. HEXAGON PINWHEEL POSE (XY clock-face tangent ring surrounding WORKS '26)
        const hexAngle = Math.PI / 2 - i * (Math.PI / 3) - hexSpin;
        const hexRadius = 1.44;
        const hexPos = {
          x: Math.cos(hexAngle) * hexRadius + lookX * 1.4,
          y: Math.sin(hexAngle) * hexRadius - 0.12 + lookY * 1.4,
          z: -Math.sin(hexAngle) * 0.18 + Math.cos(hexAngle) * 0.06,
          rx: 0.16 + lookY * 0.8,
          ry: 0.06 - lookX * 0.8,
          rz: normalizeAngle(hexAngle - Math.PI / 2),
          scale: 0.46,
          opacity: 1.0,
        };

        // 3. WORKS '26 VERTICAL PERSPECTIVE STACK POSE
        const stackOffset = i - stackCursor;
        const absStackOff = Math.abs(stackOffset);
        const stackPos = {
          x: lookX * 0.65,
          y: -stackOffset * 2.02 - 0.04 + exitT * 2.55,
          z: -absStackOff * 1.15 + 0.52,
          rx: stackOffset * 0.34,
          ry: -lookX * 0.75,
          rz: 0,
          scale: Math.max(0.68, 0.96 - absStackOff * 0.13),
          opacity: clamp01(1.32 - absStackOff * 0.62) * (1.0 - exitT * 0.92),
        };

        // BLEND ACROSS STATES SEAMLESSLY
        let px, py, pz, rx, ry, rz, sc, op;
        if (p < 0.50) {
          const flyArc = Math.sin(morphHexT * Math.PI);
          px = lerp(ribPos.x, hexPos.x, morphHexT);
          py = lerp(ribPos.y, hexPos.y, morphHexT) + flyArc * ((i % 2 === 0 ? 1 : -1) * 0.18);
          pz = lerp(ribPos.z, hexPos.z, morphHexT) + flyArc * ((i - 2.5) * 0.14);
          rx = lerp(ribPos.rx, hexPos.rx, morphHexT);
          ry = lerp(ribPos.ry, hexPos.ry, morphHexT);
          rz = lerpAngle(ribPos.rz, hexPos.rz, morphHexT);
          sc = lerp(ribPos.scale, hexPos.scale, morphHexT);
          op = 1.0;
        } else if (p < 0.72) {
          const uncoilArc = Math.sin(morphStackT * Math.PI);
          px = lerp(hexPos.x, stackPos.x, morphStackT) * (1.0 + 0.08 * uncoilArc);
          py = lerp(hexPos.y, stackPos.y, morphStackT);
          pz = lerp(hexPos.z, stackPos.z, morphStackT) + uncoilArc * ((2.5 - i) * 0.15);
          rx = lerp(hexPos.rx, stackPos.rx, morphStackT);
          ry = lerp(hexPos.ry, stackPos.ry, morphStackT);
          rz = lerpAngle(hexPos.rz, stackPos.rz, morphStackT);
          sc = lerp(hexPos.scale, stackPos.scale, morphStackT);
          op = lerp(1.0, stackPos.opacity, smoothstep(0.66, 0.72, p));
        } else {
          px = stackPos.x;
          py = stackPos.y;
          pz = stackPos.z;
          rx = stackPos.rx;
          ry = stackPos.ry;
          rz = stackPos.rz;
          sc = stackPos.scale;
          op = stackPos.opacity;
        }

        mesh.position.set(px, py, pz);
        mesh.rotation.set(rx, ry, rz);
        mesh.scale.set(sc, sc, 1);

        mesh.renderOrder = Math.round(pz * 100 + op * 10);
        mesh.material.depthWrite = op > 0.94;

        const targetHover = i === cachedHoveredIdx && op > 0.35 ? 1.0 : 0.0;
        const currHover = mesh.material.uniforms.uHover.value;
        const nextHover = currHover + (targetHover - currHover) * kHover;
        if (Math.abs(targetHover - currHover) > 0.004) hoverAnimating = true;
        mesh.material.uniforms.uHover.value = nextHover;

        mesh.material.uniforms.uArcWorldX.value = rawRibX;
        mesh.material.uniforms.uArcFactor.value = 1.0 - smoothstep(0.39, 0.48, p);
        mesh.material.uniforms.uScale.value = sc;
        mesh.material.uniforms.uVelocity.value = st.velocity;
        mesh.material.uniforms.uStackBend.value = smoothstep(0.66, 0.72, p);
        mesh.material.uniforms.uOpacity.value = op;

        const dimRibbon = lerp(Math.max(0.76, 1.0 - Math.abs(rawRibX) * 0.04), 1.0, morphHexT);
        const dimStack = Math.max(0.78, 1.0 - absStackOff * 0.08);
        mesh.material.uniforms.uDim.value = p < 0.68 ? dimRibbon : dimStack;
      });

      renderer.render(scene, camera);

      const activeStackSlide = Math.max(0, Math.min(SLIDE_COUNT - 1, Math.round(stackCursor)));
      let phase = 'fan';
      if (p >= 0.08 && p < 0.40) phase = 'ribbon';
      else if (p >= 0.40 && p < 0.50) phase = 'toHex';
      else if (p >= 0.50 && p < 0.62) phase = 'hex';
      else if (p >= 0.62 && p < 0.72) phase = 'toStack';
      else if (p >= 0.72) phase = 'stack';

      const hexVisible = p >= 0.43 && p <= 0.68;
      const stackVisible = p >= 0.66;
      const uiKey = `${phase}|${closestRibbonIdx}|${activeStackSlide}|${hexVisible}|${stackVisible}`;
      if (uiKey !== lastUiKey) {
        lastUiKey = uiKey;
        setUiState({
          phase,
          ribbonIdx: closestRibbonIdx,
          stackSlideIdx: activeStackSlide,
          hexVisible,
          stackVisible,
          ribbonLabelOpacity: 1,
        });
      }

      const activeAnim =
        needsRender ||
        st.isDragging ||
        hoverAnimating ||
        Math.abs(st.targetProgress - st.currProgress) > 0.00015 ||
        Math.abs(st.dragTarget - st.dragCurr) > 0.0004 ||
        Math.abs(st.velocity) > 0.015;
      needsRender = false;

      if (activeAnim) {
        settleFrames = 0;
        rafId = requestAnimationFrame(tick);
      } else if (settleFrames < 2) {
        settleFrames += 1;
        rafId = requestAnimationFrame(tick);
      } else {
        isLooping = false;
        rafId = 0;
      }
    }

    // Store wake handle for button clicks (stepRibbon)
    animRef.current.wake = () => wake();
    wake();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      mm.revert();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      planeGeo.dispose();
      meshes.forEach((m) => {
        m.material.uniforms.uTexture.value.dispose();
        m.material.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [onSelectProject]);

  const jumpToProgress = (targetP) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const span = Math.max(1, track.offsetHeight - window.innerHeight);
    const targetY = top + clamp01(targetP) * span;
    if (onScrollToPosition) {
      onScrollToPosition(targetY);
    } else {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  const stepRibbon = (dir) => {
    animRef.current.dragTarget += dir * RIB_SPACING;
    animRef.current.wake?.();
  };

  const activeRibbonSlide = RIBBON_SLIDES[uiState.ribbonIdx] || RIBBON_SLIDES[0];
  const activeStackSlide = RIBBON_SLIDES[uiState.stackSlideIdx] || RIBBON_SLIDES[0];
  const activeProject = slideToProject[activeStackSlide.projectId] || PROJECTS[0];

  const isRibbonPhase = uiState.phase === 'fan' || uiState.phase === 'ribbon';
  const showHexBadge = uiState.hexVisible;
  const showStackHUD = uiState.stackVisible;

  return (
    <section id="works" className="works-light-section" data-nav-theme="light">
      {/* Desktop: Unified Clip 2 Scroll-Morph Stage (Curved Ribbon -> Hexagonal Ring -> WORKS '26 Stack) */}
      {!fallbackMode && (
        <div ref={trackRef} className="unified-works-track">
          <div className="unified-works-sticky">
            {/* Full-bleed WebGL Stage */}
            <div
              ref={canvasMountRef}
              className="unified-works-mount"
              role="region"
              aria-label="Interactive 3D Works showcase morphing from curved ribbon to hexagonal ring and perspective stack"
            />

            {/* Top Editorial Kicker (Matches Clip 2 'FEATURED PROJECT' top-left anchor) */}
            <div className="unified-top-hud">
              <div className="container unified-top-row">
                <div className="unified-kicker-group">
                  <span className="unified-kicker">FEATURED WORKS</span>
                  {showHexBadge && (
                    <span className="unified-sub-kicker">· 3D HEXAGONAL STAGE</span>
                  )}
                  {showStackHUD && (
                    <span className="unified-sub-kicker">· WORKS &apos;26 ARCHIVE</span>
                  )}
                </div>

                <div className="unified-phase-pills">
                  <button
                    type="button"
                    className={`works-pill-tab ${isRibbonPhase ? 'is-active' : ''}`}
                    onClick={() => jumpToProgress(0.14)}
                  >
                    Ribbon
                  </button>
                  <button
                    type="button"
                    className={`works-pill-tab ${showHexBadge ? 'is-active' : ''}`}
                    onClick={() => jumpToProgress(0.54)}
                  >
                    Hex Ring
                  </button>
                  <button
                    type="button"
                    className={`works-pill-tab ${showStackHUD ? 'is-active' : ''}`}
                    onClick={() => jumpToProgress(0.75)}
                  >
                    Works &apos;26
                  </button>
                </div>
              </div>
            </div>

            {/* Center Badge inside the 3D Hexagonal Pinwheel */}
            <div
              className={`unified-hex-center ${showHexBadge ? 'is-visible' : ''}`}
              aria-hidden={!showHexBadge}
            >
              WORKS &apos;26
            </div>

            {/* Ribbon Bottom Editorial Readout (Matches Clip 2 'LANDING PAGES' footer strip + clean slide info) */}
            <div
              className={`unified-ribbon-hud ${isRibbonPhase ? 'is-visible' : ''}`}
              aria-hidden={!isRibbonPhase}
            >
              <div className="container unified-ribbon-hud-row">
                <div className="unified-ribbon-cat">
                  <span className="unified-cat-label">LIVE SYSTEMS &amp; INTERFACES</span>
                  <div className="ribbon-active-readout">
                    <strong>{activeRibbonSlide.title}</strong>
                    <span>{activeRibbonSlide.category}</span>
                  </div>
                </div>

                <div className="ribbon-nav-btns">
                  <button
                    type="button"
                    className="icon-circle-btn"
                    aria-label="Previous project slide"
                    onClick={() => stepRibbon(-1)}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    className="icon-circle-btn"
                    aria-label="Next project slide"
                    onClick={() => stepRibbon(1)}
                  >
                    <ChevronRight size={18} />
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '9px 18px', fontSize: '0.84rem' }}
                    onClick={() => onSelectProject?.(activeRibbonSlide.projectId)}
                  >
                    Inspect Case Study
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </div>
            </div>

            {/* WORKS '26 Minimal Side HUD flanking centered 3D stacked cards (Matches Clip 2 airiness) */}
            <div
              className={`unified-stack-hud ${showStackHUD ? 'is-visible' : ''}`}
              aria-hidden={!showStackHUD}
            >
              <div className="container unified-stack-columns">
                <div className="stack-left-readout">
                  <span className="stack-slide-index">
                    0{uiState.stackSlideIdx + 1} / {activeProject.year} · {activeProject.badge}
                  </span>
                  <h3 className="stack-project-title">{activeRibbonSafeTitle(activeStackSlide, activeProject)}</h3>
                  <p className="stack-project-sub">{activeProject.shortSubtitle}</p>

                  <div className="stack-quick-dots">
                    {PROJECTS.map((proj) => {
                      const targetSlideIdx = RIBBON_SLIDES.findIndex((s) => s.projectId === proj.id);
                      const targetP = 0.72 + (targetSlideIdx / Math.max(1, SLIDE_COUNT - 1)) * 0.23;
                      const isCurr = activeProject.id === proj.id;
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          className={`works-pill-tab ${isCurr ? 'is-active' : ''}`}
                          onClick={() => jumpToProgress(targetP)}
                        >
                          <span>{proj.index}</span>
                          <span>{proj.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="stack-right-readout">
                  <div className="project-body-head">
                    <span className="project-status-pill">{activeProject.status}</span>
                  </div>
                  <p className="stack-summary">{activeProject.summary}</p>
                  <div className="stack-metrics-inline">
                    {activeProject.metrics.map((m) => (
                      <div key={m.label} className="metric-cell">
                        <small>{m.label}</small>
                        <strong>{m.value}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="project-actions" style={{ marginTop: 14 }}>
                    {activeProject.liveUrl && (
                      <a
                        href={activeProject.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-primary"
                        style={{ padding: '9px 16px', fontSize: '0.82rem' }}
                      >
                        Live Demo
                        <ExternalLink size={14} />
                      </a>
                    )}
                    <a
                      href={activeProject.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary"
                      style={{ padding: '9px 16px', fontSize: '0.82rem' }}
                    >
                      GitHub
                      <Github size={14} />
                    </a>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '9px 16px', fontSize: '0.82rem' }}
                      onClick={() => onSelectProject?.(activeProject.id)}
                    >
                      <Layers size={14} />
                      Case Study
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile & Reduced-Motion Clean Card List */}
      <div className={`container ${fallbackMode ? '' : 'mobile-only-stack'}`}>
        <div className="section-head-row" style={{ marginBottom: 32 }}>
          <div>
            <h2 className="editorial-h2">FEATURED WORKS</h2>
          </div>
          <p className="section-lead">
            AI compliance platforms, systems engineering in Go, cybersecurity workflows, and live web deployments.
          </p>
        </div>

        <div className="project-showcase-list">
          {PROJECTS.map((proj) => (
            <article key={proj.id} className="project-card">
              <div className="project-visual-frame">
                <img src={proj.image} alt={`${proj.title} user interface preview`} />
              </div>

              <div>
                <div className="project-body-head">
                  <span className="project-status-pill">{proj.status}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--ink-dark-muted)' }}>
                    {proj.badge}
                  </span>
                </div>

                <h3 className="project-title">{proj.title}</h3>
                <p className="project-subtitle">{proj.shortSubtitle}</p>
                <p className="project-desc">{proj.summary}</p>

                <div className="project-metrics-strip">
                  {proj.metrics.map((m) => (
                    <div key={m.label} className="metric-cell">
                      <small>{m.label}</small>
                      <strong>{m.value}</strong>
                    </div>
                  ))}
                </div>

                <div className="project-tech-row">
                  {proj.technologies.slice(0, 7).map((tech) => (
                    <span key={tech} className="tech-chip">
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="project-actions">
                  {proj.liveUrl && (
                    <a
                      href={proj.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary"
                      style={{ padding: '10px 18px', fontSize: '0.84rem' }}
                    >
                      Live Demo
                      <ExternalLink size={14} />
                    </a>
                  )}
                  <a
                    href={proj.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary"
                    style={{ padding: '10px 18px', fontSize: '0.84rem' }}
                  >
                    GitHub Repo
                    <Github size={14} />
                  </a>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '10px 18px', fontSize: '0.84rem' }}
                    onClick={() => onSelectProject?.(proj.id)}
                  >
                    <ArrowUpRight size={14} />
                    Full Breakdown
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function activeRibbonSafeTitle(slide, project) {
  if (!slide) return project.title;
  return slide.title.toUpperCase();
}
