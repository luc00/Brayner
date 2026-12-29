import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, Link2, Plus, Search, Trash2 } from 'lucide-react';
import { WorkspaceShell } from '../components/WorkspaceShell';
import type { ResourceSection, Topic, UserState } from '../types/knowledge';
import {
  RESOURCE_SECTION_ORDER,
  countAllSaved,
  filterResources,
  formatResourceUrl,
  getMergedResources,
  groupResourcesBySection,
} from '../utils/knowledgeLogic';

interface TopicViewProps {
  topic: Topic;
  topicBySlug: Record<string, Topic>;
  userState: UserState;
  onNavigate: (path: string) => void;
  onBack: () => void;
  onOpenQuickSearch: () => void;
  onOpenAddResource: (topicSlug: string) => void;
  onToggleBookmark: (resourceId: string) => void;
  onToggleComplete: (resourceId: string) => void;
  onRemoveCustomResource: (topicSlug: string, resourceId: string) => void;
}

export function TopicView({
  topic,
  topicBySlug,
  userState,
  onNavigate,
  onBack,
  onOpenQuickSearch,
  onOpenAddResource,
  onToggleBookmark,
  onToggleComplete,
  onRemoveCustomResource,
}: TopicViewProps) {
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState<ResourceSection | 'All'>('All');

  useEffect(() => {
    setQuery('');
    setActiveSection('All');
  }, [topic.slug]);

  const allResources = useMemo(
    () => getMergedResources(topic, userState),
    [topic, userState]
  );

  const availableSections = useMemo(() => {
    const present = new Set(allResources.map((r) => r.section));
    return RESOURCE_SECTION_ORDER.filter((s) => present.has(s));
  }, [allResources]);

  const filtered = useMemo(
    () => filterResources(allResources, query, activeSection),
    [allResources, query, activeSection]
  );

  const grouped = useMemo(() => groupResourcesBySection(filtered), [filtered]);

  const completedCount = useMemo(
    () => allResources.filter((r) => userState.completedResourceIds.includes(r.id)).length,
    [allResources, userState.completedResourceIds]
  );

  const relatedTopics = useMemo(
    () =>
      topic.relatedSlugs
        .map((slug) => topicBySlug[slug])
        .filter((t): t is Topic => Boolean(t)),
    [topic.relatedSlugs, topicBySlug]
  );

  return (
    <WorkspaceShell
      currentPath={`/${topic.slug}`}
      headerTitle={topic.title}
      savedCount={countAllSaved(userState)}
      onNavigate={onNavigate}
      onBack={onBack}
      onOpenQuickSearch={onOpenQuickSearch}
      onOpenAddResource={() => onOpenAddResource(topic.slug)}
      headerRight={
        <div className="flex items-center gap-3">
          {allResources.length > 0 && (
            <span className="hidden font-mono text-[12px] text-[#8f949d] tabular-nums sm:inline">
              {completedCount}/{allResources.length} done
            </span>
          )}
          <button
            type="button"
            onClick={() => onOpenAddResource(topic.slug)}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 text-[12.5px] font-medium text-[#e4e7ec] transition-colors hover:bg-white/[0.09] hover:text-white whitespace-nowrap shrink-0"
          >
            <Plus size={14} strokeWidth={1.8} aria-hidden="true" />
            Add resource
          </button>
        </div>
      }
    >
      {/* In-Topic Search Row matching /python */}
      <div className="border-b border-[#2b2c30] px-4 md:px-6">
        <div className="relative flex items-center">
          <Search
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            className="pointer-events-none shrink-0 text-[#8f949d]"
          />
          <input
            type="search"
            aria-label="Search resources in this topic"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search resources..."
            className="h-[48px] w-full bg-transparent pl-3 pr-2 text-[14.5px] text-[#fafafa] placeholder-[#828894] focus:outline-none"
          />
        </div>
      </div>

      {/* Topic Intro & Connected Topics */}
      <div className="px-4 py-6 md:px-6">
        <p className="max-w-[760px] text-[14.5px] leading-[1.6] text-[#a6abb4]">
          {topic.summary}
        </p>

        {relatedTopics.length > 0 && (
          <nav
            aria-label="Related topics"
            className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            {relatedTopics.map((rel) => (
              <a
                key={rel.slug}
                href={`/${rel.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/${rel.slug}`);
                }}
                className="text-[14px] font-medium text-[#f0f2f5] underline decoration-white/30 underline-offset-[5px] transition-colors hover:decoration-white/80 whitespace-nowrap"
              >
                {rel.title}
              </a>
            ))}
          </nav>
        )}

        {/* Optional Section Filter Strip */}
        {availableSections.length > 1 && (
          <div className="mt-6 flex flex-wrap items-center gap-1.5">
            {(['All', ...availableSections] as const).map((sec) => {
              const active = activeSection === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setActiveSection(sec)}
                  className={`rounded-md px-2.5 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#2a2c32] text-[#fafafa]'
                      : 'text-[#8f949d] hover:bg-white/[0.04] hover:text-[#d6d9e0]'
                  }`}
                >
                  {sec}
                </button>
              );
            })}
          </div>
        )}

        {/* Hairline-Divided Grouped Learning Resources */}
        <div aria-label="Learning resources" className="mt-8 space-y-8">
          {grouped.length > 0 ? (
            grouped.map(({ section, items }) => (
              <section key={section}>
                <div className="mb-3 flex items-center gap-4">
                  <h2 className="shrink-0 text-[13px] font-medium text-[#989da7]">
                    {section}
                  </h2>
                  <div className="h-px flex-1 bg-white/[0.08]" aria-hidden="true" />
                </div>

                <ul className="space-y-1">
                  {items.map((item) => {
                    const isBookmarked = userState.bookmarkedResourceIds.includes(item.id);
                    const isCompleted = userState.completedResourceIds.includes(item.id);
                    return (
                      <li
                        key={item.id}
                        className="group flex items-start justify-between gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-white/[0.035]"
                      >
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-w-0 flex-1 items-start gap-3"
                        >
                          <Link2
                            size={15}
                            strokeWidth={1.75}
                            aria-hidden="true"
                            className={`mt-1 shrink-0 transition-colors ${
                              isCompleted ? 'text-emerald-400' : 'text-[#8f949d] group-hover:text-[#d4d8df]'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-[14.5px] font-medium leading-snug transition-colors ${
                                isCompleted
                                  ? 'text-[#9ea4af] line-through decoration-white/30'
                                  : 'text-[#f2f4f7] group-hover:text-white'
                              }`}
                            >
                              {item.title}
                              {item.isCustom && (
                                <span className="ml-2 text-[11.5px] font-normal text-[#8f949d]">
                                  · Added by you
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 truncate text-[12.5px] text-[#848a96]">
                              {formatResourceUrl(item.url)}
                            </div>
                            {item.note && (
                              <p className="mt-1 text-[12.5px] text-[#a0a6b2]">{item.note}</p>
                            )}
                          </div>
                        </a>

                        {/* Action Controls: Complete, Bookmark, Delete (if custom) */}
                        <div className="flex shrink-0 items-center gap-1 pt-0.5">
                          <button
                            type="button"
                            onClick={() => onToggleComplete(item.id)}
                            aria-label={isCompleted ? `Mark "${item.title}" incomplete` : `Mark "${item.title}" completed`}
                            title={isCompleted ? 'Completed' : 'Mark completed'}
                            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                              isCompleted
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'text-[#7f8591] opacity-75 hover:bg-white/[0.08] hover:text-[#fafafa] group-hover:opacity-100'
                            }`}
                          >
                            <Check size={15} strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleBookmark(item.id)}
                            aria-label={isBookmarked ? `Remove bookmark for "${item.title}"` : `Bookmark "${item.title}"`}
                            title={isBookmarked ? 'Saved' : 'Save bookmark'}
                            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                              isBookmarked
                                ? 'bg-sky-400/15 text-sky-300'
                                : 'text-[#7f8591] opacity-75 hover:bg-white/[0.08] hover:text-[#fafafa] group-hover:opacity-100'
                            }`}
                          >
                            <Bookmark
                              size={15}
                              strokeWidth={1.8}
                              fill={isBookmarked ? 'currentColor' : 'none'}
                            />
                          </button>
                          {item.isCustom && (
                            <button
                              type="button"
                              onClick={() => onRemoveCustomResource(topic.slug, item.id)}
                              aria-label={`Delete custom resource "${item.title}"`}
                              title="Remove link"
                              className="flex h-8 w-8 items-center justify-center rounded-md text-[#7f8591] opacity-75 transition-colors hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100"
                            >
                              <Trash2 size={14} strokeWidth={1.8} />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          ) : (
            <div className="py-12 text-center">
              <p className="text-[14.5px] text-[#a6abb4]">
                No resources match &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveSection('All');
                }}
                className="mt-4 rounded-lg border border-white/[0.12] px-4 py-2 text-[13px] font-medium text-[#e4e7ec] hover:bg-white/[0.06]"
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}
