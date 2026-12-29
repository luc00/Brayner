import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import type { Topic } from '../types/knowledge';
import { searchTopics } from '../utils/knowledgeLogic';

interface SearchComboboxProps {
  topics: Topic[];
  placeholder?: string;
  ariaLabel?: string;
  initialQuery?: string;
  autoFocus?: boolean;
  onSelectTopic: (slug: string) => void;
  onHighlightTopic?: (topic: Topic | null) => void;
  onQueryChange?: (query: string) => void;
  className?: string;
  maxResults?: number;
}

export function SearchCombobox({
  topics,
  placeholder = 'Search any topic...',
  ariaLabel = 'What do you want to learn?',
  initialQuery = '',
  autoFocus = false,
  onSelectTopic,
  onHighlightTopic,
  onQueryChange,
  className = '',
  maxResults = 6,
}: SearchComboboxProps) {
  const [query, setQuery] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const matches = useMemo(
    () => (query.trim().length > 0 ? searchTopics(topics, query, maxResults) : []),
    [topics, query, maxResults]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!onHighlightTopic) return;
    if (query.trim().length === 0) {
      onHighlightTopic(null);
      return;
    }
    const target = matches[activeIndex] ?? matches[0] ?? null;
    onHighlightTopic(target);
  }, [matches, activeIndex, query, onHighlightTopic]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const commitSelection = (topic: Topic | undefined) => {
    if (!topic) return;
    setIsOpen(false);
    setQuery('');
    onQueryChange?.('');
    onSelectTopic(topic.slug);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (matches.length === 0) return;
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) => (prev + 1) % matches.length);
    } else if (event.key === 'ArrowUp') {
      if (matches.length === 0) return;
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) => (prev - 1 + matches.length) % matches.length);
    } else if (event.key === 'Enter') {
      if (matches.length > 0) {
        event.preventDefault();
        commitSelection(matches[activeIndex] ?? matches[0]);
      }
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const showDropdown = isOpen && query.trim().length > 0;

  return (
    <div ref={containerRef} className={`relative w-full max-w-[468px] ${className}`}>
      <div className="relative flex items-center">
        <Search
          size={17}
          strokeWidth={1.75}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 z-10 text-[#8f949d]"
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            showDropdown && matches[activeIndex]
              ? `${listboxId}-opt-${matches[activeIndex].slug}`
              : undefined
          }
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            onQueryChange?.(next);
            setIsOpen(next.trim().length > 0);
          }}
          onFocus={() => {
            if (query.trim().length > 0) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="h-[52px] w-full rounded-[14px] border border-white/[0.14] bg-[#13171d]/90 pl-11 pr-4 text-[15px] text-[#fafafa] placeholder-[#8b919c] shadow-[0_14px_40px_rgba(0,0,0,0.45)] backdrop-blur-md transition-colors duration-150 focus:border-white/[0.28] focus:bg-[#171b22]/95 focus:outline-none"
        />
      </div>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Matching learning topics"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-[14px] border border-white/[0.14] bg-[#14181f]/95 py-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl"
        >
          {matches.length > 0 ? (
            matches.map((topic, index) => {
              const active = index === activeIndex;
              return (
                <button
                  key={topic.slug}
                  id={`${listboxId}-opt-${topic.slug}`}
                  role="option"
                  type="button"
                  aria-selected={active}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commitSelection(topic);
                  }}
                  className={`flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-[14px] transition-colors duration-100 ${
                    active
                      ? 'bg-[#2a313d]/90 text-[#fafafa]'
                      : 'text-[#d8dce3] hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="truncate font-medium">{topic.title}</span>
                  <span className="shrink-0 font-mono text-[12px] text-[#8f949d]">
                    {topic.parentSlug}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="px-4 py-3 text-[13.5px] text-[#8f949d]">
              No topics match &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
