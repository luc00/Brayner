import { useMemo, useState } from 'react';
import { Bookmark, Check, Link2, Trash2 } from 'lucide-react';
import { WorkspaceShell } from '../components/WorkspaceShell';
import type { ResourceItem, Topic, UserState } from '../types/knowledge';
import { countAllSaved, formatResourceUrl, getMergedResources } from '../utils/knowledgeLogic';

interface SavedViewProps {
  topics: Topic[];
  userState: UserState;
  onNavigate: (path: string) => void;
  onBack: () => void;
  onOpenQuickSearch: () => void;
  onOpenAddResource: () => void;
  onToggleBookmark: (resourceId: string) => void;
  onToggleComplete: (resourceId: string) => void;
  onRemoveCustomResource: (topicSlug: string, resourceId: string) => void;
}

type SavedTab = 'bookmarked' | 'completed' | 'custom';

interface IndexedResource {
  topic: Topic;
  item: ResourceItem;
}

export function SavedView({
  topics,
  userState,
  onNavigate,
  onBack,
  onOpenQuickSearch,
  onOpenAddResource,
  onToggleBookmark,
  onToggleComplete,
  onRemoveCustomResource,
}: SavedViewProps) {
  const [tab, setTab] = useState<SavedTab>('bookmarked');

  const indexed = useMemo<IndexedResource[]>(() => {
    const out: IndexedResource[] = [];
    for (const topic of topics) {
      for (const item of getMergedResources(topic, userState)) {
        out.push({ topic, item });
      }
    }
    return out;
  }, [topics, userState]);

  const bookmarked = useMemo(
    () => indexed.filter(({ item }) => userState.bookmarkedResourceIds.includes(item.id)),
    [indexed, userState.bookmarkedResourceIds]
  );
  const completed = useMemo(
    () => indexed.filter(({ item }) => userState.completedResourceIds.includes(item.id)),
    [indexed, userState.completedResourceIds]
  );
  const custom = useMemo(
    () => indexed.filter(({ item }) => Boolean(item.isCustom)),
    [indexed]
  );

  const activeList = tab === 'bookmarked' ? bookmarked : tab === 'completed' ? completed : custom;

  return (
    <WorkspaceShell
      currentPath="/saved"
      headerTitle="Saved & progress"
      savedCount={countAllSaved(userState)}
      showBackButton
      onNavigate={onNavigate}
      onBack={onBack}
      onOpenQuickSearch={onOpenQuickSearch}
      onOpenAddResource={onOpenAddResource}
    >
      <div className="mx-auto max-w-[900px] px-4 py-8 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div role="tablist" aria-label="Saved items tabs" className="flex items-center gap-1 rounded-lg bg-[#121316] p-1">
            {(
              [
                { id: 'bookmarked', label: 'Bookmarks', count: bookmarked.length },
                { id: 'completed', label: 'Completed', count: completed.length },
                { id: 'custom', label: 'Added by you', count: custom.length },
              ] as const
            ).map((entry) => (
              <button
                key={entry.id}
                role="tab"
                type="button"
                aria-selected={tab === entry.id}
                onClick={() => setTab(entry.id)}
                className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tab === entry.id
                    ? 'bg-[#282a30] text-[#fafafa]'
                    : 'text-[#8f949d] hover:text-[#d5d8df]'
                }`}
              >
                <span>{entry.label}</span>
                <span className="font-mono text-[11.5px] text-[#8f949d] tabular-nums">
                  {entry.count}
                </span>
              </button>
            ))}
          </div>
          <p className="text-[12.5px] text-[#8f949d]">Stored locally in this browser</p>
        </div>

        {activeList.length > 0 ? (
          <ul className="mt-5 space-y-1">
            {activeList.map(({ topic, item }) => {
              const isBookmarked = userState.bookmarkedResourceIds.includes(item.id);
              const isCompleted = userState.completedResourceIds.includes(item.id);
              return (
                <li
                  key={item.id}
                  className="group flex items-start justify-between gap-4 rounded-lg px-2 py-3 transition-colors hover:bg-white/[0.035]"
                >
                  <div className="min-w-0 flex-1">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start gap-3"
                    >
                      <Link2
                        size={15}
                        aria-hidden="true"
                        className="mt-1 shrink-0 text-[#8f949d]"
                      />
                      <div className="min-w-0">
                        <div className="text-[14.5px] font-medium text-[#f2f4f7] group-hover:text-white">
                          {item.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12.5px] text-[#848a96]">
                          <span className="truncate">{formatResourceUrl(item.url)}</span>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(`/${topic.slug}`);
                            }}
                            className="text-[#b8bcc4] underline decoration-white/25 underline-offset-4 hover:text-white"
                          >
                            {topic.title}
                          </button>
                        </div>
                      </div>
                    </a>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleComplete(item.id)}
                      aria-label={isCompleted ? `Mark "${item.title}" incomplete` : `Mark "${item.title}" completed`}
                      className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                        isCompleted
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'text-[#7f8591] hover:bg-white/[0.08] hover:text-[#fafafa]'
                      }`}
                    >
                      <Check size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item.id)}
                      aria-label={isBookmarked ? `Remove bookmark for "${item.title}"` : `Bookmark "${item.title}"`}
                      className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                        isBookmarked
                          ? 'bg-sky-400/15 text-sky-300'
                          : 'text-[#7f8591] hover:bg-white/[0.08] hover:text-[#fafafa]'
                      }`}
                    >
                      <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
                    </button>
                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => onRemoveCustomResource(topic.slug, item.id)}
                        aria-label={`Delete custom resource "${item.title}"`}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-[#7f8591] hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="py-16 text-center">
            <p className="text-[15px] text-[#c5c9d1]">
              {tab === 'bookmarked' && 'No bookmarked resources yet.'}
              {tab === 'completed' && 'No completed resources yet.'}
              {tab === 'custom' && 'You have not added any custom links yet.'}
            </p>
            <p className="mt-1.5 text-[13.5px] text-[#8f949d]">
              Open any topic to save links, track progress, or add your own notes.
            </p>
            <button
              type="button"
              onClick={() => (tab === 'custom' ? onOpenAddResource() : onNavigate('/python'))}
              className="mt-5 rounded-lg border border-white/[0.12] px-4 py-2 text-[13.5px] font-medium text-[#f0f2f5] hover:bg-white/[0.06]"
            >
              {tab === 'custom' ? 'Add a resource' : 'Browse Python resources'}
            </button>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
