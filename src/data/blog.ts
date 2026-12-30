import creativeCodingImg from '../assets/images/blog_visual_creative_coding_1798463713730.jpg';
import knowledgeMapImg from '../assets/images/blog_visual_knowledge_map_1798463712928.jpg';
import productStudioImg from '../assets/images/blog_visual_product_studio_1798463712940.jpg';
import type { BlogPost } from '../types/knowledge';

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'learn-ai-image-generation',
    kicker: 'AI & creative tools',
    title: 'Product photography by iteration: a practical guide',
    excerpt:
      'Take a single studio reference from an initial framing prompt to refined lighting, clean composition, and a cohesive launch banner.',
    author: 'Brayner',
    publishedDate: 'November 14, 2026',
    readTimeMinutes: 8,
    coverImage: productStudioImg,
    coverAlt: 'Minimalist amber glass perfume bottle on a dark basalt plinth with crisp studio framing marks',
    relatedTopicSlugs: ['photography', 'design', 'artificial-intelligence'],
    steps: [
      {
        id: 'photo-step-1',
        title: 'Choose one clear physical reference',
        detail: 'Start with a single well-lit object shot straight-on so label geometry and silhouette stay consistent.',
      },
      {
        id: 'photo-step-2',
        title: 'Describe light direction before style adjectives',
        detail: 'Specify key light angle, shadow hardness, surface material, and lens focal length instead of vague buzzwords.',
      },
      {
        id: 'photo-step-3',
        title: 'Lock the crop and negative space',
        detail: 'Plan banner typography space early by leaving quiet luminance zones on the left or right third.',
      },
      {
        id: 'photo-step-4',
        title: 'Review color temperature across all deliverables',
        detail: 'Match shadows and rim accents across hero shots, thumbnails, and social cards so the campaign feels unified.',
      },
    ],
    sections: [
      {
        heading: 'Start with lighting and material truth',
        paragraphs: [
          'Great product imagery rarely depends on crowded props. A matte basalt plinth, one warm amber bottle, and soft diffused side lighting communicate weight, glass thickness, and brand restraint immediately.',
          'Before writing any prompt or setting up a shoot, decide three concrete physical facts: what the surface absorbs, where the primary softbox sits, and how far behind the subject the background falls off into shadow.',
        ],
        callout: 'Tip: Name the camera focal length (50mm or 85mm) to avoid warped bottle proportions and unnatural perspective distortion.',
      },
      {
        heading: 'Keep edits directional and reversible',
        paragraphs: [
          'Treat each revision like a darkroom adjustment. Change one variable per round — background warmth, rim highlight intensity, or crop ratio — so you can compare results side by side and spot what actually improves clarity.',
          'When adapting a square studio frame into a 16:9 launch banner, preserve the exact light direction and let the backdrop extend naturally rather than scaling the product up until it fights the headline.',
        ],
      },
    ],
  },
  {
    slug: 'mapping-what-you-learn',
    kicker: 'Meta-learning',
    title: 'How to build a personal map of knowledge',
    excerpt:
      'Stop collecting scattered bookmarks. Organize topics as connected nodes so prerequisites, mental models, and next steps stay obvious.',
    author: 'Brayner',
    publishedDate: 'October 28, 2026',
    readTimeMinutes: 6,
    coverImage: knowledgeMapImg,
    coverAlt: 'Glowing amber and silver constellation threads connecting translucent geometric glass nodes on dark slate',
    relatedTopicSlugs: ['education', 'knowledge-graphs', 'psychology'],
    steps: [
      {
        id: 'map-step-1',
        title: 'Pick one anchor topic you will use this week',
        detail: 'Learning sticks when tied to a concrete artifact, experiment, or explanation you intend to produce.',
      },
      {
        id: 'map-step-2',
        title: 'Limit yourself to three core resources first',
        detail: 'Choose one intuition-building intro, one canonical reference, and one active practice environment.',
      },
      {
        id: 'map-step-3',
        title: 'Link concepts instead of filing folders',
        detail: 'When a concept depends on linear algebra or probability, connect the topics directly so gaps stay visible.',
      },
    ],
    sections: [
      {
        heading: 'Why linear lists fail curious learners',
        paragraphs: [
          'Most subjects are not straight ladders. Machine learning borrows equally from linear algebra, probability, Python fluency, and experimental judgment. When your notes live in flat folders, those bridges disappear.',
          'Mapping topics visually lets you zoom out to see the whole neighborhood, pick the smallest useful prerequisite, and jump right back to the project you care about.',
        ],
      },
      {
        heading: 'Curate aggressively as you go',
        paragraphs: [
          'Bookmarking forty articles feels productive, yet almost never improves recall. Keep a tight queue of items you actually plan to open, mark finished guides explicitly, and remove links that did not clarify anything.',
        ],
      },
    ],
  },
  {
    slug: 'creative-coding-first-sketch',
    kicker: 'Learn by making',
    title: 'Your first interactive geometry sketch in one evening',
    excerpt:
      'Turn trigonometry and clean canvas loops into calm, responsive generative graphics using nothing more than JavaScript and math.',
    author: 'Brayner',
    publishedDate: 'October 9, 2026',
    readTimeMinutes: 7,
    coverImage: creativeCodingImg,
    coverAlt: 'Minimalist dark wood desk with a laptop displaying pale white geometric waveform line art',
    relatedTopicSlugs: ['creative-coding', 'javascript', 'computer-graphics', 'math'],
    steps: [
      {
        id: 'code-step-1',
        title: 'Set up a DPI-aware HTML5 canvas',
        detail: 'Scale the backing buffer by devicePixelRatio so thin geometric strokes remain razor sharp on Retina displays.',
      },
      {
        id: 'code-step-2',
        title: 'Drive rhythm with sine and phase offsets',
        detail: 'Layer two or three wave frequencies with gentle phase drift to create organic motion without heavy physics.',
      },
      {
        id: 'code-step-3',
        title: 'Connect one pointer interaction',
        detail: 'Let cursor position or drag inertia shift rotation or amplitude so the drawing feels alive in your hand.',
      },
    ],
    sections: [
      {
        heading: 'Small math goes a very long way',
        paragraphs: [
          'A Fibonacci sphere of 1,200 points fits in roughly fifteen lines of TypeScript. Add a 3D rotation matrix, perspective fade, and a single radial halo, and you immediately have a tactile spatial interface.',
          'Resist adding dozens of visual effects early. Contrast, spacing, and smooth damping communicate craft far better than excess color or noise.',
        ],
        codeExample: `const goldenAngle = Math.PI * (3 - Math.sqrt(5));
for (let i = 0; i < count; i++) {
  const y = 1 - (i / (count - 1)) * 2;
  const radius = Math.sqrt(1 - y * y);
  const theta = goldenAngle * i;
  points.push({ x: Math.cos(theta) * radius, y, z: Math.sin(theta) * radius });
}`,
      },
    ],
  },
];

export const BLOG_POST_BY_SLUG: Record<string, BlogPost> = Object.fromEntries(
  BLOG_POSTS.map((post) => [post.slug, post])
);
