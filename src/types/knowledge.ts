export type TopicDomainId =
  | 'technology'
  | 'math-science'
  | 'art-creativity'
  | 'mind-health'
  | 'languages-culture'
  | 'work-business';

export type ResourceSection =
  | 'Intro'
  | 'Guides & Books'
  | 'Courses & Videos'
  | 'Tools'
  | 'Other';

export interface ResourceItem {
  id: string;
  title: string;
  url: string;
  section: ResourceSection;
  note?: string;
  isCustom?: boolean;
}

export interface Topic {
  slug: string;
  title: string;
  parentSlug: string;
  domain: TopicDomainId;
  summary: string;
  relatedSlugs: string[];
  resources: ResourceItem[];
  keywords?: string[];
  featured?: boolean;
  /** Weight for globe/graph prominence (1 to 3) */
  weight?: number;
}

export interface DomainGroup {
  id: TopicDomainId;
  title: string;
  description: string;
  accentHex: string;
  featuredSlugs: string[];
}

export interface GraphNode {
  slug: string;
  title: string;
  domain: TopicDomainId;
  parentSlug: string;
  x: number;
  y: number;
  color: string;
  fontSize: number;
  weight: number;
  resourceCount: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  domain: TopicDomainId;
}

export interface BlogGuideStep {
  id: string;
  title: string;
  detail: string;
}

export interface BlogSection {
  heading: string;
  paragraphs: string[];
  codeExample?: string;
  callout?: string;
}

export interface BlogPost {
  slug: string;
  kicker: string;
  title: string;
  excerpt: string;
  author: string;
  publishedDate: string;
  readTimeMinutes: number;
  coverImage: string;
  coverAlt: string;
  relatedTopicSlugs: string[];
  steps: BlogGuideStep[];
  sections: BlogSection[];
}

export interface UserState {
  bookmarkedResourceIds: string[];
  completedResourceIds: string[];
  completedGuideStepIds: string[];
  recentTopicSlugs: string[];
  customResourcesByTopic: Record<string, ResourceItem[]>;
}
