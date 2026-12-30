import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBrainEnvelopeHalfWidth,
  computeGrowthStats,
  generateNeuralNetwork,
  getElectricPulse,
  getSegmentDrawFraction,
  isInsideBrainMask,
  parseLoadingMode,
} from './neuralLightning';

test('parseLoadingMode supports default, autostart skip, and loop inspection modes', () => {
  assert.equal(parseLoadingMode(''), 'once');
  assert.equal(parseLoadingMode('?autostart=1'), 'skip');
  assert.equal(parseLoadingMode('?foo=bar&autostart=1'), 'skip');
  assert.equal(parseLoadingMode('?loading=1'), 'loop');
  assert.equal(parseLoadingMode('?loading=1&autostart=1'), 'skip');
});

test('brain mask defines left/right hemispheres with central longitudinal fissure', () => {
  assert.equal(isInsideBrainMask(0, 0, false), false, 'fissure center should be outside hemisphere mask');
  assert.equal(isInsideBrainMask(0, 0, true), true, 'fissure bridge mode should allow corpus callosum arcs');
  assert.equal(isInsideBrainMask(-0.36, 0), true, 'left mid-hemisphere should be inside mask');
  assert.equal(isInsideBrainMask(0.36, 0), true, 'right mid-hemisphere should be inside mask');
  assert.equal(isInsideBrainMask(0.95, 0.95), false, 'corners must stay outside silhouette');
  assert.equal(isInsideBrainMask(0, -0.95), false, 'far above frontal pole must stay outside');
  assert.ok(computeBrainEnvelopeHalfWidth(0.05) > computeBrainEnvelopeHalfWidth(-0.75));
});

test('generateNeuralNetwork is deterministic and populates both hemispheres and bridges', () => {
  const first = generateNeuralNetwork(1337);
  const second = generateNeuralNetwork(1337);

  assert.equal(first.hubs.length, second.hubs.length);
  assert.equal(first.segments.length, second.segments.length);
  assert.deepEqual(first.segments[0].points, second.segments[0].points);

  const leftCount = first.segments.filter((s) => s.hemisphere === 'left').length;
  const rightCount = first.segments.filter((s) => s.hemisphere === 'right').length;
  const bridgeCount = first.segments.filter((s) => s.hemisphere === 'bridge').length;

  assert.ok(leftCount > 25, `expected rich left hemisphere bolts, got ${leftCount}`);
  assert.ok(rightCount > 25, `expected rich right hemisphere bolts, got ${rightCount}`);
  assert.ok(bridgeCount >= 8, `expected inter-hemispheric bridges, got ${bridgeCount}`);
});

test('all generated lightning points stay tightly bound to the brain frame', () => {
  const network = generateNeuralNetwork();
  for (const seg of network.segments) {
    assert.ok(seg.points.length >= 2, 'each segment must have at least two points');
    for (const pt of seg.points) {
      assert.ok(pt.x >= 0.08 && pt.x <= 0.92, `x out of brain bounds: ${pt.x}`);
      assert.ok(pt.y >= 0.04 && pt.y <= 0.96, `y out of brain bounds: ${pt.y}`);
    }
  }
});

test('neural lightning network expands monotonically from spark to full storm', () => {
  const network = generateNeuralNetwork();
  const s0 = computeGrowthStats(network, 0);
  const s25 = computeGrowthStats(network, 0.25);
  const s55 = computeGrowthStats(network, 0.55);
  const s85 = computeGrowthStats(network, 0.85);
  const s100 = computeGrowthStats(network, 1.0);

  assert.ok(s0.activeSegments <= s25.activeSegments);
  assert.ok(s25.activeSegments < s55.activeSegments);
  assert.ok(s55.activeSegments < s85.activeSegments);
  assert.ok(s85.activeSegments <= s100.activeSegments);
  assert.equal(s100.activeSegments, network.segments.length);
  assert.ok(s100.intensity > s25.intensity);
});

test('segment draw fraction and electric pulse stay well-behaved across lifecycle', () => {
  const network = generateNeuralNetwork();
  const seg = network.segments[0];

  assert.equal(getSegmentDrawFraction(seg, -0.1), 0);
  assert.equal(getSegmentDrawFraction(seg, 1.0), 1);
  assert.equal(getElectricPulse(seg, -0.1, 0), 0);
  const midPulse = getElectricPulse(seg, Math.min(1, seg.birth + seg.duration * 0.5), 1.2);
  assert.ok(midPulse > 0 && midPulse <= 1.6);
});
