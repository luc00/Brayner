import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { WorkspaceShell } from '../components/WorkspaceShell';
import type { Topic, UserState } from '../types/knowledge';
import { countAllSaved, paginateTopics, searchTopics } from '../utils/knowledgeLogic';

interface DirectoryViewProps {
  topics: Topic[];
  userState: UserState;
  onNavigate: (path: string) => void;
  onBack: () => void;
  onOpenQuickSearch: () => void;
  onOpenAddResource: () => void;
}

type DirectoryFilter = 'all' | 'featured' | 'recent';

export function DirectoryView({
  topics,
  userState,
  onNavigate,
  onBack,
  onOpenQuickSearch,
  onOpenAddResource,
}: DirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DirectoryFilter>('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [query, filter]);

  const filteredTopics = useMemo(() => {
    let base = topics;
    if (filter === 'featured') {
      base = topics.filter((t) => t.featured);
    } else if (filter === 'recent') {
      const recentSet = new Set(userState.recentTopicSlugs);
      base = userState.recentTopicSlugs
        .map((slug) => topics.find((t) => t.slug === slug))
        .filter((t): t is Topic => Boolean(t && recentSet.has(t.slug)));
    }

    if (query.trim().length > 0) {
      return searchTopics(base, query, base.length);
    }
    return base;
  }, [topics, filter, query, userState.recentTopicSlugs]);

  const pagination = useMemo(
    () => paginateTopics(filteredTopics, page, 32),
    [filteredTopics, page]
  );

  return (
    <WorkspaceShell
      currentPath="/search"
      headerTitle="Explore topics"
      savedCount={countAllSaved(userState)}
      showBackButton
      onNavigate={onNavigate}
      onBack={onBack}
      onOpenQuickSearch={onOpenQuickSearch}
      onOpenAddResource={onOpenAddResource}
      headerRight={
        <button
          type="button"
          onClick={() => onNavigate('/explore')}
          className="hidden h-8 items-center rounded-lg border border-white/[0.1] px-3 text-[12.5px] font-medium text-[#c8ccd4] transition-colors hover:bg-white/[0.06] hover:text-[#fafafa] sm:inline-flex whitespace-nowrap shrink-0"
        >
          Open graph
        </button>
      }
    >
      <div className="mx-auto max-w-[920px] px-4 py-8 md:px-10">
        {/* Search Input */}
        <div className="relative">
          <Search
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8f949d]"
          />
          <input
            type="search"
            aria-label="Search all topics"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What would you like to learn?"
            className="h-[46px] w-full rounded-[10px] border border-[#32343a] bg-[#15161a] pl-11 pr-4 text-[14.5px] text-[#fafafa] placeholder-[#828894] transition-colors focus:border-white/[0.28] focus:outline-none"
          />
        </div>

        {/* Count & Interactive Filter Tabs */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
          <p className="text-[13px] text-[#8f949d] tabular-nums">
            {pagination.totalCount} {pagination.totalCount === 1 ? 'topic' : 'topics'}
          </p>

          <div
            role="tablist"
            aria-label="Filter directory topics"
            className="flex items-center gap-1 rounded-lg bg-[#121316] p-1"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'featured', label: 'Featured' },
                { id: 'recent', label: 'Recent' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-[#282a30] text-[#fafafa]'
                    : 'text-[#8f949d] hover:text-[#d5d8df]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2-Column Alphabetical Topic Grid */}
        {pagination.items.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-5 sm:grid-cols-2">
            {pagination.items.map((topic) => (
              <a
                key={topic.slug}
                href={`/${topic.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/${topic.slug}`);
                }}
                className="group flex items-baseline justify-between gap-4 py-1 text-[14.5px] transition-colors"
              >
                <span className="font-medium text-[#e4e7ec] transition-colors group-hover:text-white group-hover:underline group-hover:decoration-white/40 group-hover:underline-offset-4">
                  {topic.title}
                </span>
                <span className="shrink-0 font-mono text-[11.5px] text-[#6f7581] opacity-0 transition-opacity group-hover:opacity-100 tabular-nums">
                  {topic.resources.length} links
                </span>
              </a>
            ))}
          </div>
        ) : (
          <div className="py-16 text-center">
            <p className="text-[15px] text-[#c5c9d1]">
              {filter === 'recent' && userState.recentTopicSlugs.length === 0
                ? 'You have not visited any topics yet.'
                : `No topics match "${query}".`}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="mt-4 rounded-lg border border-white/[0.12] px-4 py-2 text-[13px] font-medium text-[#e4e7ec] hover:bg-white/[0.06]"
            >
              Show all topics
            </button>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <nav
            aria-label="Topic pages"
            className="mt-12 flex items-center justify-between border-t border-white/[0.06] pt-6 text-[13.5px]"
          >
            <button
              type="button"
              disabled={pagination.currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.1] px-3.5 text-[#d4d8df] transition-colors hover:bg-white/[0.06] disabled:pointer-events-none disabled:opacity-35"
            >
              <ChevronLeft size={15} aria-hidden="true" />
              Previous
            </button>

            <span className="font-mono text-[12.5px] text-[#8f949d] tabular-nums">
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>

            <button
              type="button"
              disabled={pagination.currentPage >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.1] px-3.5 text-[#d4d8df] transition-colors hover:bg-white/[0.06] disabled:pointer-events-none disabled:opacity-35"
            >
              Next
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>
    </WorkspaceShell>
  );
}
