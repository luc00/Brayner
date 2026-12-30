export type LoadingMode = 'once' | 'skip' | 'loop';

export interface BrainPoint {
  /** Normalized horizontal coordinate in [0, 1] matching the brain image frame. */
  x: number;
  /** Normalized vertical coordinate in [0, 1] matching the brain image frame. */
  y: number;
}

export interface NeuralHub {
  id: number;
  x: number;
  y: number;
  hemisphere: 'left' | 'right';
  birth: number;
  size: number;
}

export interface LightningSegment {
  id: number;
  hubId: number;
  /** 0 = primary trunk, 1 = secondary fork, 2 = tertiary dendrite, 3 = inter-hub/commissural surge */
  depth: 0 | 1 | 2 | 3;
  hemisphere: 'left' | 'right' | 'bridge';
  points: BrainPoint[];
  /** Normalized growth progress [0, 1] when this bolt starts shooting out. */
  birth: number;
  /** Normalized progress span over which the bolt completes its extension. */
  duration: number;
  /** Phase offset used for electrical flicker and traveling surge pulses. */
  phase: number;
  /** Base stroke width multiplier in CSS pixels at reference scale. */
  thickness: number;
  /** Base peak brightness [0..1]. */
  energy: number;
}

export interface NeuralNetwork {
  hubs: NeuralHub[];
  segments: LightningSegment[];
}

export interface GrowthStats {
  activeHubs: number;
  activeSegments: number;
  totalSegments: number;
  /** Overall normalized lightning charge [0..1] for illuminating the brain ridges. */
  intensity: number;
}

export const LOADING_DURATION_MS = 3800;
export const LOADING_FADE_MS = 550;
export const LOOP_CYCLE_MS = 4800;

/**
 * Parses URL search parameters to decide how the loading screen behaves:
 * - `?autostart=1` skips the splash immediately into the app.
 * - `?loading=1` keeps the splash screen active and loops the growth cycle.
 */
export function parseLoadingMode(search: string): LoadingMode {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  if (params.get('autostart') === '1') {
    return 'skip';
  }
  if (params.get('loading') === '1') {
    return 'loop';
  }
  return 'once';
}

/** Deterministic PRNG (Mulberry32) so neural branching stays balanced and reproducible. */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Computes the outer half-width of the dorsal human brain image silhouette
 * in centered normalized coords `ny` in [-1, 1] (top = -1, bottom = +1).
 * Tuned directly to `human_brain_mono_*.jpg` (frontal pole top, parietal bulge slightly below center,
 * occipital taper bottom).
 */
export function computeBrainEnvelopeHalfWidth(ny: number): number {
  const v = ny - 0.02;
  if (v < -0.89 || v > 0.89) {
    return 0;
  }
  const t = v / 0.89; // [-1, 1]
  // Slight pear/ovoid shape: slightly fuller parietal width just below the midline, gentle frontal taper
  const baseEllipse = Math.sqrt(Math.max(0, 1 - t * t));
  const widthSculpt = 0.725 + 0.055 * Math.sin((t + 0.15) * Math.PI * 0.75) - 0.045 * Math.max(0, -t);
  return baseEllipse * widthSculpt;
}

/**
 * Returns true if centered normalized coordinate `(nx, ny)` in [-1, 1] lies within
 * either cerebral hemisphere (excluding the central longitudinal fissure unless bridged).
 */
export function isInsideBrainMask(nx: number, ny: number, allowFissureBridge = false): boolean {
  const halfWidth = computeBrainEnvelopeHalfWidth(ny);
  if (halfWidth <= 0) {
    return false;
  }
  const absX = Math.abs(nx);
  if (absX > halfWidth) {
    return false;
  }
  if (!allowFissureBridge) {
    // Narrow longitudinal fissure separating the left and right hemispheres
    const poleFactor = Math.abs(ny) > 0.76 ? 0.036 : 0.026;
    if (absX < poleFactor) {
      return false;
    }
  }
  return true;
}

/** Converts centered brain coords `[-1, 1]` to image-frame normalized coords `[0, 1]`. */
function toFramePoint(nx: number, ny: number): BrainPoint {
  return {
    x: 0.5 + nx * 0.5,
    y: 0.5 + ny * 0.5,
  };
}

/** Clamps a centered point safely inside its hemisphere or bridge margin. */
function clampInsideHemisphere(
  nx: number,
  ny: number,
  side: 'left' | 'right' | 'bridge',
  padding = 0.055
): { nx: number; ny: number } {
  const clampedY = Math.max(-0.82, Math.min(0.82, ny));
  const halfWidth = Math.max(0.11, computeBrainEnvelopeHalfWidth(clampedY) - padding);
  if (side === 'bridge') {
    return {
      nx: Math.max(-halfWidth, Math.min(halfWidth, nx)),
      ny: clampedY,
    };
  }
  const minAbsX = 0.052;
  const rawAbsX = Math.max(minAbsX, Math.min(halfWidth, Math.abs(nx)));
  return {
    nx: side === 'left' ? -rawAbsX : rawAbsX,
    ny: clampedY,
  };
}

/** Generates a jagged lightning polyline between two points using midpoint displacement. */
function buildLightningPolyline(
  start: { nx: number; ny: number },
  end: { nx: number; ny: number },
  rng: () => number,
  side: 'left' | 'right' | 'bridge',
  subdivisions = 4,
  jitterScale = 0.34
): BrainPoint[] {
  let pts: Array<{ nx: number; ny: number }> = [start, end];

  for (let level = 0; level < subdivisions; level++) {
    const next: Array<{ nx: number; ny: number }> = [pts[0]];
    const damping = Math.pow(0.56, level);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.nx - a.nx;
      const dy = b.ny - a.ny;
      const len = Math.hypot(dx, dy);
      if (len < 0.008) {
        next.push(b);
        continue;
      }
      const perpX = -dy / len;
      const perpY = dx / len;
      // Sharp bimodal offset gives genuine forked lightning kinks instead of soft sine curves
      const signed = (rng() - 0.5) * 2;
      const sharp = Math.sign(signed) * Math.pow(Math.abs(signed), 0.72);
      const offset = sharp * len * jitterScale * damping;
      const mx = (a.nx + b.nx) * 0.5 + perpX * offset;
      const my = (a.ny + b.ny) * 0.5 + perpY * offset;
      next.push(clampInsideHemisphere(mx, my, side, 0.032));
      next.push(b);
    }
    pts = next;
  }

  return pts.map((p) => toFramePoint(p.nx, p.ny));
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/**
 * Generates a complete monochrome human-brain neural lightning network
 * composed of core hubs, primary trunks, secondary forks, tertiary dendrites,
 * and inter-hemispheric commissural surge arcs.
 */
export function generateNeuralNetwork(seed = 20261230): NeuralNetwork {
  const rng = createRng(seed);
  const hubs: NeuralHub[] = [];
  const segments: LightningSegment[] = [];
  let segId = 0;

  // 6 paired anatomical hubs per hemisphere (prefrontal, dorsolateral frontal, central, parietal, lateral, occipital)
  const hubTemplates: Array<{ ax: number; y: number; birth: number; size: number }> = [
    { ax: 0.24, y: -0.60, birth: 0.08, size: 1.08 }, // frontal pole
    { ax: 0.44, y: -0.28, birth: 0.14, size: 0.96 }, // dorsolateral frontal
    { ax: 0.21, y: -0.05, birth: 0.0, size: 1.24 },  // core medial origin
    { ax: 0.50, y: 0.14, birth: 0.12, size: 1.0 },   // central/parietal lateral
    { ax: 0.25, y: 0.34, birth: 0.09, size: 1.1 },   // deep parietal hub
    { ax: 0.22, y: 0.64, birth: 0.18, size: 0.96 },  // occipital pole
  ];

  const leftHubs: NeuralHub[] = [];
  const rightHubs: NeuralHub[] = [];

  for (const side of ['left', 'right'] as const) {
    hubTemplates.forEach((tpl, idx) => {
      const jitterX = (rng() - 0.5) * 0.048;
      const jitterY = (rng() - 0.5) * 0.048;
      const rawX = side === 'left' ? -(tpl.ax + jitterX) : tpl.ax + jitterX;
      const safe = clampInsideHemisphere(rawX, tpl.y + jitterY, side, 0.105);
      const pt = toFramePoint(safe.nx, safe.ny);
      const hub: NeuralHub = {
        id: hubs.length,
        x: pt.x,
        y: pt.y,
        hemisphere: side,
        birth: clamp01(tpl.birth + (side === 'right' ? 0.015 : 0) + idx * 0.008),
        size: tpl.size,
      };
      hubs.push(hub);
      if (side === 'left') {
        leftHubs.push(hub);
      } else {
        rightHubs.push(hub);
      }
    });
  }

  // Recursive helper to shoot jagged lightning branches outward from each hub
  const addBranch = (
    hubId: number,
    side: 'left' | 'right',
    start: { nx: number; ny: number },
    angle: number,
    length: number,
    depth: 0 | 1 | 2,
    birth: number
  ) => {
    const rawEndX = start.nx + Math.cos(angle) * length;
    const rawEndY = start.ny + Math.sin(angle) * length;
    const end = clampInsideHemisphere(rawEndX, rawEndY, side, depth === 0 ? 0.072 : 0.056);
    const actualLen = Math.hypot(end.nx - start.nx, end.ny - start.ny);
    if (actualLen < 0.045) {
      return;
    }

    const subdivisions = depth === 0 ? 4 : depth === 1 ? 3 : 2;
    const jitter = depth === 0 ? 0.36 : depth === 1 ? 0.32 : 0.28;
    const duration = depth === 0 ? 0.14 + rng() * 0.06 : depth === 1 ? 0.10 + rng() * 0.05 : 0.08 + rng() * 0.04;
    const clampedBirth = clamp01(Math.min(0.86, birth));

    const points = buildLightningPolyline(start, end, rng, side, subdivisions, jitter);

    segments.push({
      id: segId++,
      hubId,
      depth,
      hemisphere: side,
      points,
      birth: clampedBirth,
      duration,
      phase: rng() * Math.PI * 2,
      thickness: depth === 0 ? 2.1 + rng() * 0.7 : depth === 1 ? 1.15 + rng() * 0.45 : 0.62 + rng() * 0.25,
      energy: depth === 0 ? 0.95 : depth === 1 ? 0.80 : 0.58,
    });

    if (depth === 0) {
      const forkCount = 2 + (rng() > 0.42 ? 1 : 0);
      for (let f = 0; f < forkCount; f++) {
        const anchorIdx = Math.max(
          2,
          Math.min(points.length - 3, Math.floor(points.length * (0.34 + f * 0.24 + rng() * 0.12)))
        );
        const anchorPt = points[anchorIdx];
        const anchorCentered = { nx: (anchorPt.x - 0.5) * 2, ny: (anchorPt.y - 0.5) * 2 };
        const dirSign = f % 2 === 0 ? 1 : -1;
        const forkAngle = angle + dirSign * (0.42 + rng() * 0.58);
        const forkLen = actualLen * (0.50 + rng() * 0.34);
        addBranch(
          hubId,
          side,
          anchorCentered,
          forkAngle,
          forkLen,
          1,
          clampedBirth + duration * (0.38 + f * 0.14)
        );
      }
    } else if (depth === 1) {
      const microCount = 1 + (rng() > 0.45 ? 1 : 0);
      for (let m = 0; m < microCount; m++) {
        const anchorIdx = Math.max(
          1,
          Math.min(points.length - 2, Math.floor(points.length * (0.42 + m * 0.28)))
        );
        const anchorPt = points[anchorIdx];
        const anchorCentered = { nx: (anchorPt.x - 0.5) * 2, ny: (anchorPt.y - 0.5) * 2 };
        const dirSign = m % 2 === 0 ? -1 : 1;
        const microAngle = angle + dirSign * (0.38 + rng() * 0.65);
        const microLen = Math.max(0.08, actualLen * (0.45 + rng() * 0.35));
        addBranch(
          hubId,
          side,
          anchorCentered,
          microAngle,
          microLen,
          2,
          clampedBirth + duration * (0.48 + m * 0.18)
        );
      }
    }
  };

  // Emit radial lightning trees from every hub inside each hemisphere
  for (const hub of hubs) {
    const startCentered = { nx: (hub.x - 0.5) * 2, ny: (hub.y - 0.5) * 2 };
    const outwardBias = hub.hemisphere === 'left' ? Math.PI : 0;
    const trunkCount = 4 + (hub.size > 1.05 ? 2 : 1);

    for (let i = 0; i < trunkCount; i++) {
      const spread = (i / trunkCount) * Math.PI * 2 + (rng() - 0.5) * 0.42;
      // Gently favor expanding toward the outer cortex so lightning wraps naturally over the gyri
      const angle = i < 2 ? outwardBias + (rng() - 0.5) * 1.4 : spread;
      const len = 0.24 + rng() * 0.25;
      addBranch(hub.id, hub.hemisphere, startCentered, angle, len, 0, hub.birth + i * 0.025 + rng() * 0.04);
    }
  }

  // Intra-hemisphere synaptic lightning bridges connecting nearby hubs
  const connectIntra = (group: NeuralHub[], side: 'left' | 'right') => {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        if (dist > 0.36) continue;
        const aCentered = { nx: (a.x - 0.5) * 2, ny: (a.y - 0.5) * 2 };
        const bCentered = { nx: (b.x - 0.5) * 2, ny: (b.y - 0.5) * 2 };
        segments.push({
          id: segId++,
          hubId: a.id,
          depth: 3,
          hemisphere: side,
          points: buildLightningPolyline(aCentered, bCentered, rng, side, 4, 0.28),
          birth: clamp01(Math.max(a.birth, b.birth) + 0.16 + rng() * 0.22),
          duration: 0.11 + rng() * 0.07,
          phase: rng() * Math.PI * 2,
          thickness: 1.55 + rng() * 0.7,
          energy: 0.92,
        });
      }
    }
  };

  connectIntra(leftHubs, 'left');
  connectIntra(rightHubs, 'right');

  // Inter-hemispheric corpus-callosum lightning surges leaping across the central fissure
  for (let i = 0; i < leftHubs.length; i++) {
    const l = leftHubs[i];
    const r = rightHubs[i];
    const lCentered = { nx: (l.x - 0.5) * 2, ny: (l.y - 0.5) * 2 };
    const rCentered = { nx: (r.x - 0.5) * 2, ny: (r.y - 0.5) * 2 };
    segments.push({
      id: segId++,
      hubId: l.id,
      depth: 3,
      hemisphere: 'bridge',
      points: buildLightningPolyline(lCentered, rCentered, rng, 'bridge', 4, 0.24),
      birth: clamp01(0.28 + i * 0.085 + rng() * 0.06),
      duration: 0.10 + rng() * 0.05,
      phase: rng() * Math.PI * 2,
      thickness: 1.65 + rng() * 0.55,
      energy: 1.0,
    });
  }

  // Diagonal cross-hemisphere climax bolts firing in the final third of the crescendo
  const crossPairs: Array<[number, number]> = [
    [0, 2],
    [2, 4],
    [4, 2],
    [3, 4],
    [1, 3],
    [4, 5],
  ];
  crossPairs.forEach(([li, ri], idx) => {
    const l = leftHubs[li];
    const r = rightHubs[ri];
    if (!l || !r) return;
    const lCentered = { nx: (l.x - 0.5) * 2, ny: (l.y - 0.5) * 2 };
    const rCentered = { nx: (r.x - 0.5) * 2, ny: (r.y - 0.5) * 2 };
    segments.push({
      id: segId++,
      hubId: l.id,
      depth: 3,
      hemisphere: 'bridge',
      points: buildLightningPolyline(lCentered, rCentered, rng, 'bridge', 5, 0.30),
      birth: clamp01(0.56 + idx * 0.048),
      duration: 0.09 + rng() * 0.05,
      phase: rng() * Math.PI * 2,
      thickness: 1.4 + rng() * 0.65,
      energy: 0.96,
    });
  });

  // Sort segments by birth time so progressive growth reads cleanly
  segments.sort((a, b) => a.birth - b.birth || a.id - b.id);

  return { hubs, segments };
}

/** Returns how much [0..1] of a lightning segment has extended at global progress `p`. */
export function getSegmentDrawFraction(segment: LightningSegment, progress: number): number {
  const raw = (progress - segment.birth) / Math.max(0.01, segment.duration);
  if (raw <= 0) return 0;
  if (raw >= 1) return 1;
  // Crisp fast lightning strike ease-out
  return 1 - Math.pow(1 - raw, 3);
}

/**
 * Computes instantaneous white-hot electrical pulse intensity for a segment.
 * Combines an initial strike flash with rhythmic crackling flickers as total charge climbs.
 */
export function getElectricPulse(
  segment: LightningSegment,
  progress: number,
  timeSec: number
): number {
  const raw = (progress - segment.birth) / Math.max(0.01, segment.duration);
  if (raw <= 0) return 0;

  // Blazing initial strike flash as the bolt shoots outward
  const strikeFlash = raw < 1.35 ? 1 + (1 - Math.min(1, raw / 1.35)) * 0.85 : 1;

  // High-frequency jagged flicker inspired by real atmospheric lightning re-strikes
  const waveA = Math.sin(timeSec * (11 + segment.depth * 2.5) + segment.phase);
  const waveB = Math.sin(timeSec * 23.7 + segment.phase * 2.3);
  const crackle = waveA * waveB > 0.56 ? 0.58 : 0;

  // Sustained background neural baseline that intensifies as the network saturates
  const chargeBoost = 0.52 + 0.58 * clamp01(progress);
  const flicker = 0.72 + 0.28 * Math.sin(timeSec * 5.2 + segment.phase);

  return Math.min(1.6, segment.energy * (chargeBoost * flicker + crackle * (0.4 + 0.6 * progress)) * strikeFlash);
}

/** Computes aggregate growth statistics for illumination modulation and automated tests. */
export function computeGrowthStats(network: NeuralNetwork, progress: number): GrowthStats {
  const p = clamp01(progress);
  const activeHubs = network.hubs.filter((h) => p >= h.birth).length;
  let activeSegments = 0;
  for (const seg of network.segments) {
    if (getSegmentDrawFraction(seg, p) > 0) {
      activeSegments++;
    }
  }
  const ratio = network.segments.length > 0 ? activeSegments / network.segments.length : 0;
  const intensity = clamp01(0.14 + ratio * 0.72 + Math.pow(p, 2.2) * 0.24);
  return {
    activeHubs,
    activeSegments,
    totalSegments: network.segments.length,
    intensity,
  };
}
