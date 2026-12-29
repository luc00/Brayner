import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import type { BlogPost, Topic } from '../types/knowledge';
import { searchTopics } from '../utils/knowledgeLogic';

interface QuickSearchModalProps {
  isOpen: boolean;
  topics: Topic[];
  posts: BlogPost[];
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export function QuickSearchModal({
  isOpen,
  topics,
  posts,
  onClose,
  onNavigate,
}: QuickSearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const matchedTopics = useMemo(() => searchTopics(topics, query, 8), [topics, query]);
  const matchedPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts.slice(0, 2);
    return posts.filter(
      (p) => p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q)
    );
  }, [posts, query]);

  const combined = useMemo(
    () => [
      ...matchedTopics.map((t) => ({ kind: 'topic' as const, label: t.title, meta: t.parentSlug, path: `/${t.slug}` })),
      ...matchedPosts.map((p) => ({ kind: 'guide' as const, label: p.title, meta: 'Guide', path: `/blog/${p.slug}` })),
    ],
    [matchedTopics, matchedPosts]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (combined.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % combined.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + combined.length) % combined.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = combined[activeIndex];
      if (target) {
        onNavigate(target.path);
        onClose();
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick topic search"
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]"
    >
      <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-[560px] overflow-hidden rounded-[14px] border border-white/[0.14] bg-[#16181d] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-4">
          <Search size={17} className="shrink-0 text-[#8f949d]" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to a topic or guide..."
            className="h-14 flex-1 bg-transparent text-[15px] text-[#fafafa] placeholder-[#828894] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="rounded-lg p-1.5 text-[#8f949d] hover:bg-white/[0.06] hover:text-[#fafafa]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto py-2">
          {combined.length > 0 ? (
            combined.map((item, idx) => (
              <button
                key={`${item.kind}-${item.path}`}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onNavigate(item.path);
                  onClose();
                }}
                className={`flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-[14px] transition-colors ${
                  idx === activeIndex ? 'bg-[#262a33] text-[#fafafa]' : 'text-[#c9ced6] hover:bg-white/[0.05]'
                }`}
              >
                <span className="truncate font-medium">{item.label}</span>
                <span className="flex shrink-0 items-center gap-1.5 font-mono text-[12px] text-[#8f949d]">
                  {item.meta}
                  <ArrowUpRight size={13} aria-hidden="true" />
                </span>
              </button>
            ))
          ) : (
            <div className="px-4 py-8 text-center text-[14px] text-[#8f949d]">
              No topics or guides found for &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
