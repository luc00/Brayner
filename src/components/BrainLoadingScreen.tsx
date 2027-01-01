import { useEffect, useMemo, useRef, useState } from 'react';
import brainMonoImg from '../assets/images/human_brain_mono_1798632009048.jpg';
import {
  LOADING_DURATION_MS,
  LOADING_FADE_MS,
  LOOP_CYCLE_MS,
  computeGrowthStats,
  generateNeuralNetwork,
  getElectricPulse,
  getSegmentDrawFraction,
  type BrainPoint,
} from '../utils/neuralLightning';

interface BrainLoadingScreenProps {
  loop?: boolean;
  onFinish: () => void;
}

const BRAIN_IMAGE_SRC = brainMonoImg;

/** Draws a partial polyline up to normalized fraction `t` in [0, 1] onto `ctx`. */
function tracePartialPolyline(
  ctx: CanvasRenderingContext2D,
  points: BrainPoint[],
  width: number,
  height: number,
  fraction: number
): BrainPoint | null {
  if (points.length < 2 || fraction <= 0) return null;

  if (fraction >= 0.999) {
    ctx.moveTo(points[0].x * width, points[0].y * height);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x * width, points[i].y * height);
    }
    return points[points.length - 1];
  }

  const totalEdges = points.length - 1;
  const scaled = fraction * totalEdges;
  const fullIndex = Math.floor(scaled);
  const edgeT = scaled - fullIndex;

  ctx.moveTo(points[0].x * width, points[0].y * height);
  for (let i = 1; i <= fullIndex; i++) {
    ctx.lineTo(points[i].x * width, points[i].y * height);
  }
  const a = points[Math.min(fullIndex, totalEdges - 1)];
  const b = points[Math.min(fullIndex + 1, totalEdges)];
  const tipX = a.x + (b.x - a.x) * edgeT;
  const tipY = a.y + (b.y - a.y) * edgeT;
  ctx.lineTo(tipX * width, tipY * height);
  return { x: tipX, y: tipY };
}

/** Monochrome anatomical fallback silhouette if the raster plate fails to load. */
function AnatomicalFallbackSvg() {
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden="true"
      className="h-full w-full text-white/25"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    >
      <path d="M98 16C74 16 52 30 40 54C28 78 26 108 35 134C44 162 64 182 88 184C94 184 98 178 98 170V16Z" />
      <path d="M102 16C126 16 148 30 160 54C172 78 174 108 165 134C156 162 136 182 112 184C106 184 102 178 102 170V16Z" />
      <path d="M88 38C74 44 64 56 60 72M78 76C60 80 48 92 46 108M86 112C68 118 56 130 56 148M88 148C76 154 68 162 66 172" />
      <path d="M112 38C126 44 136 56 140 72M122 76C140 80 152 92 154 108M114 112C132 118 144 130 144 148M112 148C124 154 132 162 134 172" />
    </svg>
  );
}

export function BrainLoadingScreen({ loop = false, onFinish }: BrainLoadingScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const [fading, setFading] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const network = useMemo(() => generateNeuralNetwork(20261230), []);

  const triggerDismiss = () => {
    if (loop || finishedRef.current) return;
    finishedRef.current = true;
    setFading(true);
    window.setTimeout(() => {
      onFinishRef.current();
    }, LOADING_FADE_MS);
  };

  useEffect(() => {
    if (loop) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerDismiss();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [loop]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let lastDrawTime = 0;
    const startMs = performance.now();

    // Pre-render one reusable monochrome radial glow sprite to avoid per-frame gradient allocations
    const glowSprite = document.createElement('canvas');
    glowSprite.width = 64;
    glowSprite.height = 64;
    const gctx = glowSprite.getContext('2d');
    if (gctx) {
      const grad = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.36)');
      grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.08)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 64, 64);
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const nextW = Math.max(1, Math.round(rect.width));
      const nextH = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas.width !== Math.round(nextW * dpr) || canvas.height !== Math.round(nextH * dpr)) {
        canvas.width = Math.round(nextW * dpr);
        canvas.height = Math.round(nextH * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      width = nextW;
      height = nextH;
    };

    const drawFrame = (progress: number, timeSec: number) => {
      if (width <= 1 || height <= 1) return;
      ctx.clearRect(0, 0, width, height);

      const stats = computeGrowthStats(network, progress);
      const scaleFactor = Math.max(0.62, Math.min(1.18, width / 620));

      // Modulate brain ridge illumination purely via compositor opacity (high-contrast chiaroscuro so white lightning pops)
      if (imgRef.current) {
        const imgOpacity = 0.24 + stats.intensity * 0.56;
        imgRef.current.style.opacity = imgOpacity.toFixed(3);
      }

      if (haloRef.current) {
        const haloOpacity = 0.05 + stats.intensity * 0.22;
        haloRef.current.style.opacity = haloOpacity.toFixed(3);
      }

      // 1. Subtle soft monochrome discharge blooms beneath active synaptic hubs
      for (const hub of network.hubs) {
        if (progress < hub.birth) continue;
        const age = Math.min(1, (progress - hub.birth) / 0.14);
        const pulse = 0.8 + 0.2 * Math.sin(timeSec * 8 + hub.id * 1.9);
        const hx = hub.x * width;
        const hy = hub.y * height;
        const radius = (22 + hub.size * 24) * scaleFactor * (0.65 + 0.35 * age);
        ctx.globalAlpha = Math.min(0.54, (0.24 + 0.22 * progress) * age * pulse);
        ctx.drawImage(glowSprite, hx - radius, hy - radius, radius * 2, radius * 2);
      }
      ctx.globalAlpha = 1;

      // 2. Bucket active lightning segments into 5 fast batched stroke passes (~80x faster than per-segment strokes)
      interface ActiveSeg {
        points: BrainPoint[];
        frac: number;
      }
      const auraTrunks: ActiveSeg[] = [];
      const dendriteBucket: ActiveSeg[] = [];
      const secondaryBucket: ActiveSeg[] = [];
      const primaryCoreBucket: ActiveSeg[] = [];
      const surgeFlashBucket: ActiveSeg[] = [];
      const activeTips: Array<{ x: number; y: number; alpha: number; radius: number }> = [];

      for (const seg of network.segments) {
        const frac = getSegmentDrawFraction(seg, progress);
        if (frac <= 0) continue;
        const pulse = getElectricPulse(seg, progress, timeSec);
        if (pulse <= 0.02) continue;

        const entry: ActiveSeg = { points: seg.points, frac };
        if (seg.depth === 0 || seg.depth === 3) {
          auraTrunks.push(entry);
          if (pulse > 1.08) {
            surgeFlashBucket.push(entry);
          } else {
            primaryCoreBucket.push(entry);
          }
        } else if (seg.depth === 1) {
          secondaryBucket.push(entry);
          if (pulse > 1.16) {
            surgeFlashBucket.push(entry);
          }
        } else {
          dendriteBucket.push(entry);
        }

        if (frac < 0.995) {
          const totalEdges = seg.points.length - 1;
          const scaled = frac * totalEdges;
          const fullIndex = Math.floor(scaled);
          const edgeT = scaled - fullIndex;
          const a = seg.points[Math.min(fullIndex, totalEdges - 1)];
          const b = seg.points[Math.min(fullIndex + 1, totalEdges)];
          activeTips.push({
            x: (a.x + (b.x - a.x) * edgeT) * width,
            y: (a.y + (b.y - a.y) * edgeT) * height,
            alpha: Math.min(1, 0.8 + pulse * 0.2),
            radius: (seg.depth === 0 || seg.depth === 3 ? 13 : 7.5) * scaleFactor,
          });
        }
      }

      const strokeBatch = (batch: ActiveSeg[], color: string, lineWidth: number) => {
        if (batch.length === 0) return;
        ctx.beginPath();
        for (const item of batch) {
          tracePartialPolyline(ctx, item.points, width, height, item.frac);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      };

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft outer electric sheath
      strokeBatch(
        auraTrunks,
        `rgba(255, 255, 255, ${(0.14 + 0.16 * stats.intensity).toFixed(3)})`,
        5.8 * scaleFactor
      );
      // Hairline tertiary dendrites
      strokeBatch(dendriteBucket, 'rgba(235, 235, 235, 0.56)', Math.max(0.55, 0.72 * scaleFactor));
      // Sharp forked secondary branches
      strokeBatch(secondaryBucket, 'rgba(248, 248, 248, 0.80)', Math.max(0.8, 1.12 * scaleFactor));
      // Crisp primary trunks and commissural bridges
      strokeBatch(primaryCoreBucket, 'rgba(255, 255, 255, 0.92)', Math.max(1.2, 1.75 * scaleFactor));
      // Blazing white-hot crackling re-strike flashes
      strokeBatch(surgeFlashBucket, 'rgba(255, 255, 255, 1)', Math.max(1.5, 2.3 * scaleFactor));

      // 3. Draw blazing white synaptic core nodes (batched single path)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.beginPath();
      for (const hub of network.hubs) {
        if (progress < hub.birth) continue;
        const hx = hub.x * width;
        const hy = hub.y * height;
        const age = Math.min(1, (progress - hub.birth) / 0.12);
        const r = (2.1 + hub.size * 1.45) * scaleFactor * (0.7 + 0.3 * age);
        ctx.moveTo(hx + r, hy);
        ctx.arc(hx, hy, r, 0, Math.PI * 2);
      }
      ctx.fill();

      // Draw expanding lightning tip sparks via pre-rendered sprite
      for (const spark of activeTips) {
        ctx.globalAlpha = spark.alpha;
        ctx.drawImage(
          glowSprite,
          spark.x - spark.radius,
          spark.y - spark.radius,
          spark.radius * 2,
          spark.radius * 2
        );
      }
      ctx.globalAlpha = 1;

      // 4. Crisp full-brain white climax flash right as the neural network saturates
      if (progress > 0.88 && progress < 0.99) {
        const flashPhase = (progress - 0.88) / 0.11;
        const flash = Math.sin(flashPhase * Math.PI) * 0.22;
        ctx.globalAlpha = flash;
        ctx.drawImage(glowSprite, width * 0.04, height * 0.04, width * 0.92, height * 0.92);
        ctx.globalAlpha = 1;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    if (prefersReducedMotion) {
      drawFrame(0.92, 0);
      const timer = loop
        ? 0
        : window.setTimeout(() => {
            if (finishedRef.current) return;
            finishedRef.current = true;
            setFading(true);
            window.setTimeout(() => onFinishRef.current(), LOADING_FADE_MS);
          }, 1100);
      return () => {
        ro.disconnect();
        if (timer) window.clearTimeout(timer);
      };
    }

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      // Smoothly cap to ~28fps for razor-crisp animation with low CPU overhead
      if (now - lastDrawTime >= 35) {
        lastDrawTime = now;
        const elapsed = now - startMs;

        if (loop) {
          const cycle = elapsed % LOOP_CYCLE_MS;
          const growthProgress = Math.min(1, cycle / LOADING_DURATION_MS);
          drawFrame(growthProgress, elapsed * 0.001);
        } else {
          const progress = Math.min(1, elapsed / LOADING_DURATION_MS);
          drawFrame(progress, elapsed * 0.001);

          if (elapsed >= LOADING_DURATION_MS && !finishedRef.current) {
            finishedRef.current = true;
            setFading(true);
            window.setTimeout(() => onFinishRef.current(), LOADING_FADE_MS);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    drawFrame(0.03, 0);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [loop, network]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!fading}
      data-testid="brain-loading-screen"
      data-loading-state={fading ? 'fading' : 'loading'}
      onClick={loop ? undefined : triggerDismiss}
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black select-none transition-opacity duration-[550ms] ease-out ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <span className="sr-only">Caricamento di Brayner</span>

      {/* Subtle pure-white chiaroscuro halo spanning the full viewport so no box edge can ever appear */}
      <div
        ref={haloRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-10"
        style={{
          background:
            'radial-gradient(ellipse 46vmin 48vmin at 50% 50%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 48%, rgba(0,0,0,0) 78%)',
        }}
      />

      {/* Centered large human brain stage — strictly monochrome black & white, zero clutter */}
      <div className="relative h-[min(90vw,90vh)] w-[min(90vw,90vh)] max-h-[820px] max-w-[820px] shrink-0">
        {!imgFailed ? (
          <img
            ref={imgRef}
            src={BRAIN_IMAGE_SRC}
            alt="Cervello umano con reti neurali in attivazione"
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgFailed(true)}
            className="pointer-events-none h-full w-full select-none object-contain mix-blend-screen"
            style={{
              opacity: 0.24,
              // Higher contrast + slight negative brightness crushes near-black JPEG noise (rgb 1–10) to pure #000
              filter: 'grayscale(1) contrast(1.42) brightness(0.86)',
              // Elliptical feather mask erases all four outer square borders completely
              maskImage:
                'radial-gradient(ellipse 44.5% 49.5% at 50% 50%, #000 88%, rgba(0,0,0,0.45) 95%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 44.5% 49.5% at 50% 50%, #000 88%, rgba(0,0,0,0.45) 95%, transparent 100%)',
            }}
          />
        ) : (
          <AnatomicalFallbackSvg />
        )}

        <canvas
          ref={canvasRef}
          data-testid="brain-lightning-canvas"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  );
}
