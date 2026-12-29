import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Topic } from '../types/knowledge';
import { seededUnit } from '../utils/knowledgeLogic';

interface GlobeCanvasProps {
  topics: Topic[];
  highlightedTopic: Topic | null;
  onSelectTopic: (slug: string) => void;
}

interface SpherePoint {
  x: number;
  y: number;
  z: number;
  intensity: number;
  isLand: boolean;
}

interface TopicAnchor {
  topic: Topic;
  lat: number;
  lon: number;
  x: number;
  y: number;
  z: number;
}

function createSphereDots(count: number): SpherePoint[] {
  const dots: SpherePoint[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * radiusAtY;
    const z = Math.sin(theta) * radiusAtY;

    // Organic continent-like density mask using smooth trigonometric harmonics
    const lon = Math.atan2(z, x);
    const lat = Math.asin(Math.max(-1, Math.min(1, y)));
    const wave =
      Math.sin(lon * 2.1 + 0.6) * Math.cos(lat * 2.4 - 0.3) * 0.55 +
      Math.sin(lon * 4.3 - lat * 3.1 + 1.2) * 0.3 +
      Math.cos(lon * 1.4 + lat * 3.8) * 0.25 +
      Math.sin(lat * 6.0 + lon * 2.7) * 0.14;

    const isLand = wave > 0.08;
    const intensity = isLand ? 0.55 + Math.min(0.45, (wave - 0.08) * 0.65) : 0.16;
    dots.push({ x, y, z, intensity, isLand });
  }

  return dots;
}

function createTopicAnchors(topics: Topic[]): TopicAnchor[] {
  return topics.map((topic, index) => {
    const u1 = seededUnit(`globe-lat:${topic.slug}`);
    const u2 = seededUnit(`globe-lon:${topic.slug}`);
    // Place key topics in comfortable visible latitudes above the search input when targeted
    const isMajor = (topic.weight ?? 1) >= 3;
    const lat = isMajor
      ? -0.62 + (index % 5) * 0.22 + (u1 - 0.5) * 0.12
      : -0.9 + u1 * 1.8;
    const lon = (index / Math.max(1, topics.length)) * Math.PI * 2 + (u2 - 0.5) * 0.4;
    const cosLat = Math.cos(lat);
    return {
      topic,
      lat,
      lon,
      x: Math.cos(lon) * cosLat,
      y: Math.sin(lat),
      z: Math.sin(lon) * cosLat,
    };
  });
}

function projectPoint(
  x: number,
  y: number,
  z: number,
  rotY: number,
  rotX: number,
  cx: number,
  cy: number,
  radius: number
) {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const rx = x * cosY - z * sinY;
  const rz1 = x * sinY + z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const ry = y * cosX - rz1 * sinX;
  const rz = y * sinX + rz1 * cosX;

  const persp = 3.2 / (3.2 - rz * 0.45);
  return {
    sx: cx + rx * radius * persp,
    sy: cy + ry * radius * persp,
    rz,
    scale: persp,
  };
}

export function GlobeCanvas({ topics, highlightedTopic, onSelectTopic }: GlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotRef = useRef({ y: 0.4, x: 0.22, targetY: 0.4, targetX: 0.22, dragging: false, lastX: 0, lastY: 0, velY: 0.0018 });
  const hoveredSlugRef = useRef<string | null>(null);
  const highlightedRef = useRef<Topic | null>(highlightedTopic);
  const onSelectRef = useRef(onSelectTopic);

  const [pinState, setPinState] = useState<{ topic: Topic; x: number; y: number } | null>(null);
  const [keyboardIndex, setKeyboardIndex] = useState(0);

  const sphereDots = useMemo(() => createSphereDots(1350), []);
  const anchors = useMemo(() => createTopicAnchors(topics), [topics]);

  useEffect(() => {
    onSelectRef.current = onSelectTopic;
  }, [onSelectTopic]);

  useEffect(() => {
    highlightedRef.current = highlightedTopic;
    if (highlightedTopic) {
      const anchor = anchors.find((a) => a.topic.slug === highlightedTopic.slug);
      if (anchor) {
        // Place the matched anchor facing front (rz ≈ 1) and tilted cleanly above center (ry ≈ -0.52)
        rotRef.current.targetY = -Math.atan2(anchor.x, anchor.z);
        const horiz = Math.hypot(anchor.x, anchor.z);
        rotRef.current.targetX = Math.max(-0.85, Math.min(0.85, Math.atan2(anchor.y, horiz) + 0.56));
      }
    }
  }, [highlightedTopic, anchors]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    let lastPinKey = '';
    let lastFrameTime = 0;
    let cachedHalo: CanvasGradient | null = null;
    let cachedW = 0;
    let cachedH = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cachedHalo = null;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const bucketColors = [
      'rgba(148, 163, 184, 0.14)',
      'rgba(176, 190, 210, 0.24)',
      'rgba(204, 216, 232, 0.42)',
      'rgba(222, 230, 244, 0.64)',
      'rgba(238, 244, 255, 0.86)',
    ];
    const bucketCoords: Array<Array<[number, number, number]>> = [[], [], [], [], []];

    const render = (now: number) => {
      if (document.hidden) {
        animId = window.requestAnimationFrame(render);
        return;
      }
      // Gentle cap (~30fps) keeps software rendering responsive while staying silky
      if (now - lastFrameTime < 30) {
        animId = window.requestAnimationFrame(render);
        return;
      }
      lastFrameTime = now;

      const state = rotRef.current;
      const activeTopic = highlightedRef.current;

      if (!state.dragging) {
        if (activeTopic) {
          let dy = state.targetY - state.y;
          while (dy > Math.PI) dy -= Math.PI * 2;
          while (dy < -Math.PI) dy += Math.PI * 2;
          state.y += dy * 0.22;
          state.x += (state.targetX - state.x) * 0.22;
        } else {
          state.y += prefersReduced ? 0 : state.velY * 1.4;
          state.velY += (0.0018 - state.velY) * 0.04;
          state.x += (0.18 - state.x) * 0.03;
        }
      }

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.49;
      const radius = Math.min(width, height) * (width < 640 ? 0.44 : 0.415);

      if (!cachedHalo || cachedW !== width || cachedH !== height) {
        cachedHalo = ctx.createRadialGradient(cx, cy, radius * 0.25, cx, cy, radius * 1.18);
        cachedHalo.addColorStop(0, 'rgba(30, 44, 68, 0.24)');
        cachedHalo.addColorStop(0.68, 'rgba(20, 29, 44, 0.14)');
        cachedHalo.addColorStop(1, 'rgba(11, 13, 18, 0)');
        cachedW = width;
        cachedH = height;
      }
      ctx.fillStyle = cachedHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      for (let b = 0; b < bucketCoords.length; b += 1) {
        bucketCoords[b].length = 0;
      }

      const hasSearchHighlight = Boolean(activeTopic);
      const dimFactor = hasSearchHighlight ? 0.56 : 1;

      for (let i = 0; i < sphereDots.length; i += 1) {
        const dot = sphereDots[i];
        const p = projectPoint(dot.x, dot.y, dot.z, state.y, state.x, cx, cy, radius);
        if (p.rz < -0.12) continue;

        const depthAlpha = Math.max(0, (p.rz + 0.12) / 1.12);
        const alpha = depthAlpha * dot.intensity * dimFactor;
        if (alpha < 0.05) continue;

        const bucket = Math.min(4, Math.floor(alpha * 5.2));
        const size = dot.isLand ? 2.5 : 1.7;
        bucketCoords[bucket].push([p.sx - size * 0.5, p.sy - size * 0.5, size]);
      }

      for (let b = 0; b < bucketCoords.length; b += 1) {
        const list = bucketCoords[b];
        if (list.length === 0) continue;
        ctx.fillStyle = bucketColors[b];
        for (let k = 0; k < list.length; k += 1) {
          const [sx, sy, sz] = list[k];
          ctx.fillRect(sx, sy, sz, sz);
        }
      }

      // Draw clickable topic constellation nodes
      let activePin: { topic: Topic; x: number; y: number } | null = null;
      for (let i = 0; i < anchors.length; i += 1) {
        const anchor = anchors[i];
        const p = projectPoint(anchor.x, anchor.y, anchor.z, state.y, state.x, cx, cy, radius);
        if (p.rz < -0.05) continue;

        const isActive = activeTopic?.slug === anchor.topic.slug;
        const isHovered = hoveredSlugRef.current === anchor.topic.slug;
        const depthAlpha = Math.max(0.15, (p.rz + 0.05) / 1.05);

        if (isActive || isHovered) {
          ctx.fillStyle = 'rgba(110, 231, 183, 0.16)';
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 14, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 7.5, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#fafafa';
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 3, 0, Math.PI * 2);
          ctx.fill();

          activePin = { topic: anchor.topic, x: p.sx, y: p.sy };
        } else if (hasSearchHighlight || (anchor.topic.weight ?? 1) >= 2) {
          const glow = hasSearchHighlight ? 0.65 * depthAlpha : 0.34 * depthAlpha;
          ctx.fillStyle = hasSearchHighlight
            ? `rgba(110, 231, 183, ${glow.toFixed(2)})`
            : `rgba(165, 200, 230, ${glow.toFixed(2)})`;
          ctx.fillRect(p.sx - 1.8, p.sy - 1.8, 3.6, 3.6);
        }
      }

      if (activePin) {
        const qx = Math.round(activePin.x / 3) * 3;
        const qy = Math.round(activePin.y / 3) * 3;
        const key = `${activePin.topic.slug}:${qx}:${qy}`;
        if (key !== lastPinKey) {
          lastPinKey = key;
          setPinState({ topic: activePin.topic, x: qx, y: qy });
        }
      } else if (lastPinKey !== '') {
        lastPinKey = '';
        setPinState(null);
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [sphereDots, anchors]);

  const findNearestTopic = (clientX: number, clientY: number): Topic | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.49;
    const radius = Math.min(rect.width, rect.height) * (rect.width < 640 ? 0.44 : 0.415);

    let best: { topic: Topic; dist: number } | null = null;
    for (const anchor of anchors) {
      const p = projectPoint(anchor.x, anchor.y, anchor.z, rotRef.current.y, rotRef.current.x, cx, cy, radius);
      if (p.rz < 0.1) continue;
      const dist = Math.hypot(p.sx - mx, p.sy - my);
      if (dist < 28 && (!best || dist < best.dist)) {
        best = { topic: anchor.topic, dist };
      }
    }
    return best?.topic ?? null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    rotRef.current.dragging = true;
    rotRef.current.lastX = e.clientX;
    rotRef.current.lastY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (rotRef.current.dragging) {
      const dx = e.clientX - rotRef.current.lastX;
      const dy = e.clientY - rotRef.current.lastY;
      rotRef.current.lastX = e.clientX;
      rotRef.current.lastY = e.clientY;
      rotRef.current.y += dx * 0.0055;
      rotRef.current.x = Math.max(-0.85, Math.min(0.85, rotRef.current.x - dy * 0.0045));
      rotRef.current.velY = dx * 0.0005;
      return;
    }
    const near = findNearestTopic(e.clientX, e.clientY);
    hoveredSlugRef.current = near?.slug ?? null;
    e.currentTarget.style.cursor = near ? 'pointer' : 'grab';
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasDragging = rotRef.current.dragging;
    rotRef.current.dragging = false;
    if (wasDragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (hoveredSlugRef.current && Math.abs(rotRef.current.velY) < 0.004) {
      onSelectRef.current(hoveredSlugRef.current);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (topics.length === 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (keyboardIndex + 1) % topics.length;
      setKeyboardIndex(next);
      highlightedRef.current = topics[next];
      const anchor = anchors[next];
      if (anchor) {
        rotRef.current.targetY = Math.atan2(anchor.x, anchor.z);
        rotRef.current.targetX = Math.max(-0.85, Math.min(0.85, Math.atan2(anchor.y, Math.hypot(anchor.x, anchor.z)) + 0.56));
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = (keyboardIndex - 1 + topics.length) % topics.length;
      setKeyboardIndex(next);
      highlightedRef.current = topics[next];
      const anchor = anchors[next];
      if (anchor) {
        rotRef.current.targetY = Math.atan2(anchor.x, anchor.z);
        rotRef.current.targetX = Math.max(-0.85, Math.min(0.85, Math.atan2(anchor.y, Math.hypot(anchor.x, anchor.z)) + 0.56));
      }
    } else if (e.key === 'Enter' && highlightedRef.current) {
      e.preventDefault();
      onSelectRef.current(highlightedRef.current.slug);
    }
  };

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        data-testid="hero-globe-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          rotRef.current.dragging = false;
          hoveredSlugRef.current = null;
        }}
        className="pointer-events-auto h-full w-full touch-none"
      />

      {/* Keyboard-accessible handle matching Learn Anything accessibility model */}
      <button
        type="button"
        aria-label="Explore topics on the globe. Use arrow keys to choose a topic and Enter to open it."
        onKeyDown={handleKeyDown}
        onClick={() => {
          if (highlightedRef.current) onSelectRef.current(highlightedRef.current.slug);
        }}
        className="sr-only focus:not-sr-only focus:pointer-events-auto focus:absolute focus:left-6 focus:top-20 focus:z-30 focus:rounded-lg focus:bg-[#18191c] focus:px-3 focus:py-2 focus:text-xs focus:text-[#fafafa]"
      >
        Cycle globe topics
      </button>

      {/* Floating active topic pin above the illuminated node on the globe */}
      {pinState && (
        <button
          type="button"
          onClick={() => onSelectRef.current(pinState.topic.slug)}
          style={{
            transform: `translate(${Math.round(pinState.x)}px, ${Math.round(pinState.y - 34)}px) translate(-50%, -50%)`,
          }}
          className="pointer-events-auto absolute left-0 top-0 z-30 flex items-center gap-1.5 rounded-[10px] border border-emerald-200/20 bg-[#101816]/92 px-3.5 py-1.5 text-[13.5px] font-medium text-[#e9f5ef] shadow-[0_10px_28px_rgba(0,0,0,0.55)] backdrop-blur-md transition-colors hover:border-emerald-200/40 hover:bg-[#172420]"
        >
          <span className="whitespace-nowrap">{pinState.topic.title}</span>
          <ArrowUpRight size={13} strokeWidth={1.8} className="text-emerald-200/80" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
