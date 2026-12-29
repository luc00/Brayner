import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ResourceSection, Topic } from '../types/knowledge';
import { RESOURCE_SECTION_ORDER, validateResourceUrl } from '../utils/knowledgeLogic';

interface AddResourceModalProps {
  isOpen: boolean;
  topics: Topic[];
  defaultTopicSlug?: string;
  onClose: () => void;
  onAdd: (payload: {
    topicSlug: string;
    title: string;
    url: string;
    section: ResourceSection;
    note?: string;
  }) => void;
}

export function AddResourceModal({
  isOpen,
  topics,
  defaultTopicSlug,
  onClose,
  onAdd,
}: AddResourceModalProps) {
  const [topicSlug, setTopicSlug] = useState(defaultTopicSlug ?? 'python');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [section, setSection] = useState<ResourceSection>('Intro');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTopicSlug(defaultTopicSlug && topics.some((t) => t.slug === defaultTopicSlug) ? defaultTopicSlug : topics[0]?.slug ?? 'python');
      setError(null);
    }
  }, [isOpen, defaultTopicSlug, topics]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sortedTopics = [...topics].sort((a, b) => a.title.localeCompare(b.title));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Enter a clear title for this resource.');
      return;
    }
    const urlCheck = validateResourceUrl(url);
    if (!urlCheck.valid) {
      setError(urlCheck.error ?? 'Enter a valid web URL.');
      return;
    }

    onAdd({
      topicSlug,
      title: cleanTitle,
      url: urlCheck.normalized,
      section,
      note: note.trim() || undefined,
    });
    setTitle('');
    setUrl('');
    setNote('');
    setError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-resource-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-[480px] rounded-[14px] border border-[#35373d] bg-[#1a1c20] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 id="add-resource-title" className="text-[18px] font-semibold text-[#fafafa]">
              Add a learning resource
            </h2>
            <p className="mt-0.5 text-[13px] text-[#8f949d]">
              Saved locally in your browser alongside curated links.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#8f949d] hover:bg-white/[0.06] hover:text-[#fafafa]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="res-topic" className="mb-1.5 block text-[13px] font-medium text-[#d2d6de]">
              Topic
            </label>
            <select
              id="res-topic"
              value={topicSlug}
              onChange={(e) => setTopicSlug(e.target.value)}
              className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#121418] px-3 text-[14px] text-[#fafafa] focus:border-white/[0.3] focus:outline-none"
            >
              {sortedTopics.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="res-title" className="mb-1.5 block text-[13px] font-medium text-[#d2d6de]">
              Title
            </label>
            <input
              id="res-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Official Documentation"
              className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#121418] px-3 text-[14px] text-[#fafafa] placeholder-[#6e7480] focus:border-white/[0.3] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="res-url" className="mb-1.5 block text-[13px] font-medium text-[#d2d6de]">
              URL
            </label>
            <input
              id="res-url"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.org/guide"
              className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#121418] px-3 font-mono text-[13px] text-[#fafafa] placeholder-[#6e7480] focus:border-white/[0.3] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="res-section" className="mb-1.5 block text-[13px] font-medium text-[#d2d6de]">
              Section
            </label>
            <select
              id="res-section"
              value={section}
              onChange={(e) => setSection(e.target.value as ResourceSection)}
              className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#121418] px-3 text-[14px] text-[#fafafa] focus:border-white/[0.3] focus:outline-none"
            >
              {RESOURCE_SECTION_ORDER.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="res-note" className="mb-1.5 block text-[13px] font-medium text-[#d2d6de]">
              Short note <span className="text-[#6e7480]">(optional)</span>
            </label>
            <input
              id="res-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why this link helped you learn"
              className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#121418] px-3 text-[14px] text-[#fafafa] placeholder-[#6e7480] focus:border-white/[0.3] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-[13px] text-rose-200">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-white/[0.1] px-4 text-[13.5px] font-medium text-[#c5c9d1] hover:bg-white/[0.05] hover:text-[#fafafa]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#fafafa] px-4 text-[13.5px] font-semibold text-[#111318] transition-colors hover:bg-[#e5e7eb]"
            >
              Save resource
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
