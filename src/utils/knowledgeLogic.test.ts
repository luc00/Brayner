import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMAIN_GROUPS, TOPICS } from '../data/topics';
import {
  EMPTY_USER_STATE,
  addCustomResourceToState,
  buildTopicGraph,
  filterResources,
  formatResourceUrl,
  getMergedResources,
  groupResourcesBySection,
  paginateTopics,
  recordRecentTopic,
  removeCustomResourceFromState,
  searchTopics,
  toggleIdInList,
  validateResourceUrl,
} from './knowledgeLogic';

test('searchTopics ranks exact and prefix matches first', () => {
  const results = searchTopics(TOPICS, 'py', 5);
  assert.ok(results.length >= 2);
  assert.equal(results[0].slug, 'python');
  assert.ok(results.some((t) => t.slug === 'pytorch'));
});

test('searchTopics handles empty query by returning prominent topics', () => {
  const results = searchTopics(TOPICS, '   ', 6);
  assert.equal(results.length, 6);
  assert.ok(results.every((t) => (t.weight ?? 1) >= 2));
});

test('searchTopics matches keywords and parent slugs', () => {
  const results = searchTopics(TOPICS, 'shaders', 5);
  assert.ok(results.some((t) => t.slug === 'computer-graphics' || t.slug === 'creative-coding'));
});

test('validateResourceUrl normalizes valid domains and rejects invalid ones', () => {
  const good = validateResourceUrl('docs.python.org/3/');
  assert.equal(good.valid, true);
  assert.equal(good.normalized, 'https://docs.python.org/3/');

  const empty = validateResourceUrl('   ');
  assert.equal(empty.valid, false);
  assert.ok(empty.error);

  const bad = validateResourceUrl('not-a-domain');
  assert.equal(bad.valid, false);
});

test('formatResourceUrl strips protocol, www, and trailing slash', () => {
  assert.equal(
    formatResourceUrl('https://www.docs.python-guide.org/en/latest/'),
    'docs.python-guide.org/en/latest'
  );
});

test('filterResources filters by query and section', () => {
  const python = TOPICS.find((t) => t.slug === 'python');
  assert.ok(python);

  const introOnly = filterResources(python.resources, '', 'Intro');
  assert.ok(introOnly.length >= 1);
  assert.ok(introOnly.every((r) => r.section === 'Intro'));

  const matching = filterResources(python.resources, 'fluent', 'All');
  assert.ok(matching.some((r) => r.title.toLowerCase().includes('fluent')));

  const none = filterResources(python.resources, 'zzzz-unlikely-token', 'All');
  assert.equal(none.length, 0);
});

test('groupResourcesBySection preserves editorial order', () => {
  const python = TOPICS.find((t) => t.slug === 'python');
  assert.ok(python);
  const groups = groupResourcesBySection(python.resources);
  assert.equal(groups[0].section, 'Intro');
  assert.ok(groups.length >= 2);
});

test('paginateTopics sorts alphabetically and clamps page bounds', () => {
  const first = paginateTopics(TOPICS, 0, 20);
  assert.equal(first.currentPage, 1);
  assert.equal(first.items.length, 20);
  assert.ok(first.items[0].title.localeCompare(first.items[1].title) <= 0);

  const overflow = paginateTopics(TOPICS, 999, 20);
  assert.equal(overflow.currentPage, overflow.totalPages);
  assert.ok(overflow.items.length > 0);
});

test('buildTopicGraph produces deterministic finite nodes and valid edges', () => {
  const a = buildTopicGraph(TOPICS, DOMAIN_GROUPS);
  const b = buildTopicGraph(TOPICS, DOMAIN_GROUPS);

  assert.equal(a.nodes.length, TOPICS.length);
  assert.ok(a.edges.length > 40);
  assert.equal(a.nodes[0].x, b.nodes[0].x);
  assert.equal(a.nodes[0].y, b.nodes[0].y);

  const slugs = new Set(a.nodes.map((n) => n.slug));
  for (const node of a.nodes) {
    assert.ok(Number.isFinite(node.x));
    assert.ok(Number.isFinite(node.y));
  }
  for (const edge of a.edges) {
    assert.ok(slugs.has(edge.source));
    assert.ok(slugs.has(edge.target));
    assert.notEqual(edge.source, edge.target);
  }
});

test('user state helpers toggle bookmarks, track recents, and manage custom resources', () => {
  let state = EMPTY_USER_STATE;
  const python = TOPICS.find((t) => t.slug === 'python');
  assert.ok(python);

  const toggledOn = toggleIdInList(state.bookmarkedResourceIds, 'res-1');
  assert.deepEqual(toggledOn, ['res-1']);
  const toggledOff = toggleIdInList(toggledOn, 'res-1');
  assert.deepEqual(toggledOff, []);

  state = { ...state, recentTopicSlugs: recordRecentTopic(state.recentTopicSlugs, 'python', 3) };
  state = { ...state, recentTopicSlugs: recordRecentTopic(state.recentTopicSlugs, 'math', 3) };
  state = { ...state, recentTopicSlugs: recordRecentTopic(state.recentTopicSlugs, 'python', 3) };
  assert.deepEqual(state.recentTopicSlugs, ['python', 'math']);

  state = addCustomResourceToState(state, 'python', {
    title: 'My Notes',
    url: 'https://example.com/notes',
    section: 'Intro',
  });
  const merged = getMergedResources(python, state);
  assert.equal(merged.length, python.resources.length + 1);
  assert.equal(merged[0].title, 'My Notes');

  state = removeCustomResourceFromState(state, 'python', merged[0].id);
  assert.equal(getMergedResources(python, state).length, python.resources.length);
});
