import { useEffect, useMemo, useRef, useState } from 'react';
import type { DomainGroup, GraphEdge, GraphNode, Topic } from '../types/knowledge';
import { buildTopicGraph } from '../utils/knowledgeLogic';

interface GraphCanvasProps {
  topics: Topic[];
  domains: DomainGroup[];
  focusedSlug: string | null;
  searchQuery: string;
  onSelectTopic: (slug: string) => void;
  onCameraChange?: (zoom: number) => void;
  controlsRef?: React.MutableRefObject<{
    zoomIn: () => void;
    zoomOut: () => void;
    resetView: () => void;
  } | null>;
}

export function GraphCanvas({
  topics,
  domains,
  focusedSlug,
  searchQuery,
  onSelectTopic,
  onCameraChange,
  controlsRef,
}: GraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { nodes, edges } = useMemo(() => buildTopicGraph(topics, domains), [topics, domains]);

  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const node of nodes) {
      map.set(node.slug, new Set());
    }
    for (const edge of edges) {
      map.get(edge.source)?.add(edge.target);
      map.get(edge.target)?.add(edge.source);
    }
    return map;
  }, [nodes, edges]);

  const nodeBySlug = useMemo(() => new Map<string, GraphNode>(nodes.map((n) => [n.slug, n])), [nodes]);

  const camRef = useRef({
    x: 0,
    y: 0,
    zoom: 0.78,
    targetX: 0,
    targetY: 0,
    targetZoom: 0.78,
    dragging: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  });

  const hoveredRef = useRef<string | null>(null);
  const focusedRef = useRef<string | null>(focusedSlug);
  const queryRef = useRef(searchQuery);
  const onSelectRef = useRef(onSelectTopic);
  const [tooltip, setTooltip] = useState<{ node: GraphNode; x: number; y: number } | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelectTopic;
  }, [onSelectTopic]);

  useEffect(() => {
    queryRef.current = searchQuery.trim().toLowerCase();
  }, [searchQuery]);

  useEffect(() => {
    focusedRef.current = focusedSlug;
    if (focusedSlug) {
      const node = nodeBySlug.get(focusedSlug);
      if (node) {
        camRef.current.targetX = node.x;
        camRef.current.targetY = node.y;
        camRef.current.targetZoom = Math.max(camRef.current.targetZoom, 1.05);
      }
    }
  }, [focusedSlug, nodeBySlug]);

  useEffect(() => {
    if (!controlsRef) return;
    controlsRef.current = {
      zoomIn: () => {
        camRef.current.targetZoom = Math.min(2.2, camRef.current.targetZoom * 1.25);
        onCameraChange?.(camRef.current.targetZoom);
      },
      zoomOut: () => {
        camRef.current.targetZoom = Math.max(0.42, camRef.current.targetZoom / 1.25);
        onCameraChange?.(camRef.current.targetZoom);
      },
      resetView: () => {
        camRef.current.targetX = 0;
        camRef.current.targetY = 0;
        camRef.current.targetZoom = 0.78;
        onCameraChange?.(0.78);
      },
    };
  }, [controlsRef, onCameraChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;
    let lastFrameTime = 0;
    let cachedBg: CanvasGradient | null = null;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cachedBg = null;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const draw = (now: number) => {
      if (document.hidden || now - lastFrameTime < 30) {
        animId = window.requestAnimationFrame(draw);
        return;
      }
      lastFrameTime = now;

      const cam = camRef.current;
      if (!cam.dragging) {
        cam.x += (cam.targetX - cam.x) * 0.16;
        cam.y += (cam.targetY - cam.y) * 0.16;
        cam.zoom += (cam.targetZoom - cam.zoom) * 0.16;
      }

      if (!cachedBg) {
        cachedBg = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          40,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72
        );
        cachedBg.addColorStop(0, '#14161b');
        cachedBg.addColorStop(1, '#0b0d11');
      }
      ctx.fillStyle = cachedBg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const activeSlug = hoveredRef.current ?? focusedRef.current;
      const activeNeighbors = activeSlug ? adjacency.get(activeSlug) : null;
      const q = queryRef.current;

      const worldToScreen = (wx: number, wy: number) => ({
        sx: cx + (wx - cam.x) * cam.zoom,
        sy: cy + (wy - cam.y) * cam.zoom,
      });

      // Batch normal edges into one single path for speed
      ctx.beginPath();
      ctx.strokeStyle = activeSlug || q ? 'rgba(255, 255, 255, 0.032)' : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 0.9;

      const highlightedEdges: Array<[number, number, number, number]> = [];
      for (let i = 0; i < edges.length; i += 1) {
        const edge: GraphEdge = edges[i];
        const a = nodeBySlug.get(edge.source);
        const b = nodeBySlug.get(edge.target);
        if (!a || !b) continue;

        const pa = worldToScreen(a.x, a.y);
        const pb = worldToScreen(b.x, b.y);
        if (
          (pa.sx < -120 && pb.sx < -120) ||
          (pa.sx > width + 120 && pb.sx > width + 120) ||
          (pa.sy < -120 && pb.sy < -120) ||
          (pa.sy > height + 120 && pb.sy > height + 120)
        ) {
          continue;
        }

        if (activeSlug !== null && (edge.source === activeSlug || edge.target === activeSlug)) {
          highlightedEdges.push([pa.sx, pa.sy, pb.sx, pb.sy]);
        } else {
          ctx.moveTo(pa.sx, pa.sy);
          ctx.lineTo(pb.sx, pb.sy);
        }
      }
      ctx.stroke();

      if (highlightedEdges.length > 0) {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(232, 118, 138, 0.62)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < highlightedEdges.length; i += 1) {
          const [x1, y1, x2, y2] = highlightedEdges[i];
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
      }

      // Draw node labels in warm coral/amber editorial palette
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i];
        const p = worldToScreen(node.x, node.y);
        if (p.sx < -180 || p.sx > width + 180 || p.sy < -60 || p.sy > height + 60) continue;

        const isSelf = activeSlug === node.slug;
        const isNeighbor = activeNeighbors?.has(node.slug) ?? false;
        const matchesQuery =
          q.length > 0 &&
          (node.title.toLowerCase().includes(q) || node.parentSlug.toLowerCase().includes(q));

        let alpha = 0.9;
        if (q.length > 0) {
          alpha = matchesQuery || isSelf ? 1 : 0.16;
        } else if (activeSlug) {
          alpha = isSelf ? 1 : isNeighbor ? 0.96 : 0.22;
        }

        const scaledFont = Math.max(10.5, Math.min(28, node.fontSize * Math.pow(cam.zoom, 0.55)));
        const weight = isSelf || matchesQuery || node.weight >= 3 ? '600' : '500';
        ctx.font = `${weight} ${scaledFont.toFixed(1)}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = isSelf || matchesQuery ? '#fff1f2' : node.color;
        ctx.fillText(node.title, p.sx, p.sy);
      }
      ctx.globalAlpha = 1;

      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [nodes, edges, nodeBySlug, adjacency]);

  const hitTestNode = (clientX: number, clientY: number): { node: GraphNode; sx: number; sy: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.5;
    const cam = camRef.current;

    let best: { node: GraphNode; sx: number; sy: number; dist: number } | null = null;
    for (const node of nodes) {
      const sx = cx + (node.x - cam.x) * cam.zoom;
      const sy = cy + (node.y - cam.y) * cam.zoom;
      const halfW = Math.max(36, node.title.length * node.fontSize * 0.3 * Math.pow(cam.zoom, 0.55));
      const halfH = Math.max(14, node.fontSize * 0.75 * Math.pow(cam.zoom, 0.55));
      if (Math.abs(mx - sx) <= halfW && Math.abs(my - sy) <= halfH) {
        const dist = Math.hypot(mx - sx, my - sy);
        if (!best || dist < best.dist) {
          best = { node, sx, sy, dist };
        }
      }
    }
    return best ? { node: best.node, sx: best.sx, sy: best.sy } : null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    camRef.current.dragging = true;
    camRef.current.moved = false;
    camRef.current.lastX = e.clientX;
    camRef.current.lastY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (camRef.current.dragging) {
      const dx = e.clientX - camRef.current.lastX;
      const dy = e.clientY - camRef.current.lastY;
      if (Math.hypot(dx, dy) > 3) camRef.current.moved = true;
      camRef.current.lastX = e.clientX;
      camRef.current.lastY = e.clientY;
      camRef.current.x -= dx / camRef.current.zoom;
      camRef.current.y -= dy / camRef.current.zoom;
      camRef.current.targetX = camRef.current.x;
      camRef.current.targetY = camRef.current.y;
      setTooltip(null);
      e.currentTarget.style.cursor = 'grabbing';
      return;
    }

    const hit = hitTestNode(e.clientX, e.clientY);
    hoveredRef.current = hit?.node.slug ?? null;
    e.currentTarget.style.cursor = hit ? 'pointer' : 'grab';
    if (hit) {
      setTooltip({ node: hit.node, x: hit.sx, y: hit.sy });
    } else {
      setTooltip(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const moved = camRef.current.moved;
    camRef.current.dragging = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
    e.currentTarget.style.cursor = hoveredRef.current ? 'pointer' : 'grab';

    if (!moved) {
      const hit = hitTestNode(e.clientX, e.clientY);
      if (hit) {
        onSelectRef.current(hit.node.slug);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextZoom = Math.max(0.42, Math.min(2.2, camRef.current.targetZoom * factor));
    camRef.current.targetZoom = nextZoom;
    onCameraChange?.(nextZoom);
  };

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden bg-[#0b0d11]">
      <canvas
        ref={canvasRef}
        data-testid="explore-graph-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          camRef.current.dragging = false;
          hoveredRef.current = null;
          setTooltip(null);
        }}
        onWheel={handleWheel}
        className="h-full w-full touch-none"
      />

      {tooltip && (
        <div
          style={{
            transform: `translate(${Math.round(tooltip.x)}px, ${Math.round(tooltip.y - 34)}px) translate(-50%, -100%)`,
          }}
          className="pointer-events-none absolute left-0 top-0 z-20 rounded-lg border border-white/[0.14] bg-[#14171d]/95 px-3 py-1.5 text-center shadow-xl backdrop-blur-md"
        >
          <div className="whitespace-nowrap text-[13px] font-medium text-[#fafafa]">
            {tooltip.node.title}
          </div>
          <div className="whitespace-nowrap font-mono text-[11px] text-[#8f949d] tabular-nums">
            {tooltip.node.resourceCount} resources · {tooltip.node.parentSlug}
          </div>
        </div>
      )}
    </div>
  );
}
