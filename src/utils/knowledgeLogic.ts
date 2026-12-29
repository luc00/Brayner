import type {
  DomainGroup,
  GraphEdge,
  GraphNode,
  ResourceItem,
  ResourceSection,
  Topic,
  TopicDomainId,
  UserState,
} from '../types/knowledge';

export const USER_STATE_STORAGE_KEY = 'learn-anything-user-state-v1';

export const RESOURCE_SECTION_ORDER: ResourceSection[] = [
  'Intro',
  'Guides & Books',
  'Courses & Videos',
  'Tools',
  'Other',
];

export const EMPTY_USER_STATE: UserState = {
  bookmarkedResourceIds: [],
  completedResourceIds: [],
  completedGuideStepIds: [],
  recentTopicSlugs: [],
  customResourcesByTopic: {},
};

const DOMAIN_GRAPH_COLORS: Record<TopicDomainId, string[]> = {
  technology: ['#e86e8a', '#df7878', '#d4846b'],
  'math-science': ['#e3945f', '#d98156', '#c9756d'],
  'art-creativity': ['#d87a8c', '#c9886d', '#bf7a7a'],
  'mind-health': ['#c98068', '#b8766f', '#d19870'],
  'languages-culture': ['#d48a72', '#c27b82', '#b98f6c'],
  'work-business': ['#dc8b61', '#c77f6b', '#b8836f'],
};

/** Simple deterministic hash for reproducible graph layouts */
function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function seededUnit(seed: string): number {
  return (hashString(seed) % 100000) / 100000;
}

/** Format a URL concisely as host + path without protocol or trailing slash */
export function formatResourceUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '');
    const pathname = parsed.pathname.replace(/\/$/, '');
    const search = parsed.search || '';
    const full = `${host}${pathname}${search}`;
    return full.length > 74 ? `${full.slice(0, 71)}...` : full;
  } catch {
    return rawUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  }
}

export function validateResourceUrl(rawUrl: string): { valid: boolean; normalized: string; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Enter a URL for this resource.' };
  }
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, normalized: '', error: 'URL must start with https:// or http://.' };
    }
    if (!parsed.hostname.includes('.')) {
      return { valid: false, normalized: '', error: 'Enter a valid domain name (e.g. docs.python.org).' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, normalized: '', error: 'Enter a valid web address.' };
  }
}

/** Score and rank topics for live combobox and directory search */
export function searchTopics(topics: Topic[], query: string, limit = 8): Topic[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...topics]
      .sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1) || a.title.localeCompare(b.title))
      .slice(0, limit);
  }

  const scored: Array<{ topic: Topic; score: number }> = [];

  for (const topic of topics) {
    const title = topic.title.toLowerCase();
    const slug = topic.slug.toLowerCase();
    const parent = topic.parentSlug.toLowerCase();
    const keywords = (topic.keywords ?? []).map((k) => k.toLowerCase());
    const words = title.split(/\s+/);

    let score = 0;

    if (title === normalized || slug === normalized) {
      score = 120;
    } else if (title.startsWith(normalized)) {
      score = 95 - Math.min(title.length - normalized.length, 20);
    } else if (slug.startsWith(normalized)) {
      score = 88;
    } else if (words.some((w) => w.startsWith(normalized))) {
      score = 78;
    } else if (title.includes(normalized)) {
      score = 62;
    } else if (slug.includes(normalized)) {
      score = 54;
    } else if (keywords.some((kw) => kw.split(/\s+/).some((w) => w.startsWith(normalized)))) {
      score = 48;
    } else if (parent.includes(normalized)) {
      score = 34;
    } else if (topic.summary.toLowerCase().includes(normalized)) {
      score = 20;
    }

    if (score > 0) {
      score += (topic.weight ?? 1) * 4;
      scored.push({ topic, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.topic.title.localeCompare(b.topic.title))
    .slice(0, limit)
    .map((entry) => entry.topic);
}

/** Merge curated topic resources with any custom resources stored by the user */
export function getMergedResources(topic: Topic, userState: UserState): ResourceItem[] {
  const custom = userState.customResourcesByTopic[topic.slug] ?? [];
  return [...custom, ...topic.resources];
}

/** Filter resources inside a topic by query and section */
export function filterResources(
  resources: ResourceItem[],
  query: string,
  section: ResourceSection | 'All' = 'All'
): ResourceItem[] {
  const q = query.trim().toLowerCase();
  return resources.filter((item) => {
    if (section !== 'All' && item.section !== section) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.url.toLowerCase().includes(q) ||
      item.section.toLowerCase().includes(q) ||
      (item.note?.toLowerCase().includes(q) ?? false)
    );
  });
}

/** Group resources in editorial section order */
export function groupResourcesBySection(
  resources: ResourceItem[]
): Array<{ section: ResourceSection; items: ResourceItem[] }> {
  const map = new Map<ResourceSection, ResourceItem[]>();
  for (const item of resources) {
    const existing = map.get(item.section);
    if (existing) {
      existing.push(item);
    } else {
      map.set(item.section, [item]);
    }
  }

  return RESOURCE_SECTION_ORDER.filter((s) => (map.get(s)?.length ?? 0) > 0).map((section) => ({
    section,
    items: map.get(section) ?? [],
  }));
}

/** Sort topics alphabetically and slice for directory pagination */
export function paginateTopics(
  topics: Topic[],
  page: number,
  perPage = 32
): {
  items: Topic[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
} {
  const sorted = [...topics].sort((a, b) => a.title.localeCompare(b.title));
  const totalCount = sorted.length;
  const safePerPage = Math.max(1, perPage);
  const totalPages = Math.max(1, Math.ceil(totalCount / safePerPage));
  const currentPage = Math.min(Math.max(1, Math.floor(page)), totalPages);
  const start = (currentPage - 1) * safePerPage;
  return {
    items: sorted.slice(start, start + safePerPage),
    currentPage,
    totalPages,
    totalCount,
  };
}

/** Build deterministic organic radial cluster layout for the /explore interactive canvas */
export function buildTopicGraph(
  topics: Topic[],
  domains: DomainGroup[]
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const domainAngles: Record<string, number> = {};
  domains.forEach((d, idx) => {
    domainAngles[d.id] = (idx / domains.length) * Math.PI * 2 - Math.PI / 2 + 0.35;
  });

  const slugSet = new Set(topics.map((t) => t.slug));
  const domainBuckets = new Map<TopicDomainId, Topic[]>();
  for (const topic of topics) {
    const arr = domainBuckets.get(topic.domain) ?? [];
    arr.push(topic);
    domainBuckets.set(topic.domain, arr);
  }

  const nodes: GraphNode[] = [];

  for (const [domain, bucket] of domainBuckets.entries()) {
    const baseAngle = domainAngles[domain] ?? 0;
    const clusterRadius = 560;
    const clusterCx = Math.cos(baseAngle) * clusterRadius;
    const clusterCy = Math.sin(baseAngle) * clusterRadius * 0.72;
    const palette = DOMAIN_GRAPH_COLORS[domain];

    bucket.forEach((topic, i) => {
      const u1 = seededUnit(`${topic.slug}:a`);
      const u2 = seededUnit(`${topic.slug}:r`);
      const weight = topic.weight ?? 1;
      const isHub = weight >= 3;

      // Distribute hubs near cluster center, smaller topics fanning out organically
      const spreadAngle = baseAngle + (u1 - 0.5) * 2.55 + (i / Math.max(1, bucket.length)) * Math.PI * 2;
      const ringRadius = isHub ? 110 + u2 * 180 : 180 + Math.sqrt(u2) * 580;

      const x = Math.round(clusterCx + Math.cos(spreadAngle) * ringRadius * 1.18);
      const y = Math.round(clusterCy + Math.sin(spreadAngle) * ringRadius * 0.85);
      const color = palette[hashString(topic.slug) % palette.length];
      const fontSize = weight >= 3 ? 21 : weight === 2 ? 15.5 : 13;

      nodes.push({
        slug: topic.slug,
        title: topic.title,
        domain: topic.domain,
        parentSlug: topic.parentSlug,
        x,
        y,
        color,
        fontSize,
        weight,
        resourceCount: topic.resources.length,
      });
    });
  }

  // Deterministic repulsion pass to eliminate overlapping node labels
  const iterations = 28;
  for (let iter = 0; iter < iterations; iter += 1) {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const minDx =
          Math.max(a.title.length * (a.fontSize * 0.42), 78) +
          Math.max(b.title.length * (b.fontSize * 0.42), 78);
        const minDy = 46;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overlapX = minDx * 0.62 - Math.abs(dx);
        const overlapY = minDy - Math.abs(dy);
        if (overlapX > 0 && overlapY > 0) {
          const signX = dx >= 0 ? 1 : -1;
          const signY = dy >= 0 ? 1 : -1;
          const pushX = overlapX * 0.28 * signX;
          const pushY = overlapY * 0.34 * signY;
          a.x -= pushX;
          b.x += pushX;
          a.y -= pushY;
          b.y += pushY;
        }
      }
    }
  }

  const edges: GraphEdge[] = [];
  const edgeKeys = new Set<string>();
  const nodeBySlug = new Map(nodes.map((n) => [n.slug, n]));

  const addEdge = (source: string, target: string) => {
    if (source === target || !slugSet.has(source) || !slugSet.has(target)) return;
    const key = source < target ? `${source}::${target}` : `${target}::${source}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    const domain = nodeBySlug.get(source)?.domain ?? 'technology';
    edges.push({ source, target, domain });
  };

  for (const topic of topics) {
    if (slugSet.has(topic.parentSlug)) {
      addEdge(topic.slug, topic.parentSlug);
    }
    for (const rel of topic.relatedSlugs) {
      addEdge(topic.slug, rel);
    }
  }

  return { nodes, edges };
}

/** Toggle string item inside an array immutably */
export function toggleIdInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function recordRecentTopic(recent: string[], slug: string, maxItems = 10): string[] {
  const deduped = [slug, ...recent.filter((item) => item !== slug)];
  return deduped.slice(0, maxItems);
}

export function addCustomResourceToState(
  state: UserState,
  topicSlug: string,
  resource: Omit<ResourceItem, 'id' | 'isCustom'>
): UserState {
  const id = `custom-${topicSlug}-${Date.now()}`;
  const entry: ResourceItem = {
    ...resource,
    id,
    isCustom: true,
  };
  const current = state.customResourcesByTopic[topicSlug] ?? [];
  return {
    ...state,
    customResourcesByTopic: {
      ...state.customResourcesByTopic,
      [topicSlug]: [entry, ...current],
    },
  };
}

export function removeCustomResourceFromState(
  state: UserState,
  topicSlug: string,
  resourceId: string
): UserState {
  const current = state.customResourcesByTopic[topicSlug] ?? [];
  return {
    ...state,
    bookmarkedResourceIds: state.bookmarkedResourceIds.filter((id) => id !== resourceId),
    completedResourceIds: state.completedResourceIds.filter((id) => id !== resourceId),
    customResourcesByTopic: {
      ...state.customResourcesByTopic,
      [topicSlug]: current.filter((item) => item.id !== resourceId),
    },
  };
}

export function loadUserState(): UserState {
  if (typeof window === 'undefined') return EMPTY_USER_STATE;
  try {
    const raw = window.localStorage.getItem(USER_STATE_STORAGE_KEY);
    if (!raw) return EMPTY_USER_STATE;
    const parsed = JSON.parse(raw) as Partial<UserState>;
    return {
      bookmarkedResourceIds: Array.isArray(parsed.bookmarkedResourceIds) ? parsed.bookmarkedResourceIds : [],
      completedResourceIds: Array.isArray(parsed.completedResourceIds) ? parsed.completedResourceIds : [],
      completedGuideStepIds: Array.isArray(parsed.completedGuideStepIds) ? parsed.completedGuideStepIds : [],
      recentTopicSlugs: Array.isArray(parsed.recentTopicSlugs) ? parsed.recentTopicSlugs : [],
      customResourcesByTopic:
        parsed.customResourcesByTopic && typeof parsed.customResourcesByTopic === 'object'
          ? parsed.customResourcesByTopic
          : {},
    };
  } catch {
    return EMPTY_USER_STATE;
  }
}

export function saveUserState(state: UserState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USER_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function countAllSaved(state: UserState): number {
  return state.bookmarkedResourceIds.length;
}
