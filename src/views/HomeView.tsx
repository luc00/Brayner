import { useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { GlobeCanvas } from '../components/GlobeCanvas';
import { Logo } from '../components/Logo';
import { SearchCombobox } from '../components/SearchCombobox';
import type { DomainGroup, Topic } from '../types/knowledge';

interface HomeViewProps {
  topics: Topic[];
  globeTopics: Topic[];
  domains: DomainGroup[];
  topicBySlug: Record<string, Topic>;
  onNavigate: (path: string) => void;
}

export function HomeView({
  topics,
  globeTopics,
  domains,
  topicBySlug,
  onNavigate,
}: HomeViewProps) {
  const [highlightedTopic, setHighlightedTopic] = useState<Topic | null>(null);

  return (
    <div className="min-h-screen bg-[#0b0d12] text-[#fafafa]">
      {/* Hero Section with Interactive 3D Dotted Globe */}
      <section className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#0b0d12]">
        <GlobeCanvas
          topics={globeTopics}
          highlightedTopic={highlightedTopic}
          onSelectTopic={(slug) => onNavigate(`/${slug}`)}
        />

        {/* Minimal Overlay Top Bar matching Learn Anything */}
        <header className="relative z-20 flex items-center justify-between gap-6 px-6 py-6 md:px-10">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            aria-label="Brayner home"
            className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-[#fafafa] whitespace-nowrap shrink-0 transition-opacity hover:opacity-85"
          >
            <Logo size={26} />
            <span>Brayner</span>
          </a>

          <a
            href="/explore"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/explore');
            }}
            className="flex items-center gap-1.5 text-[14px] font-medium text-[#d4d8df] whitespace-nowrap shrink-0 transition-colors hover:text-[#fafafa]"
          >
            <span>Explore topics</span>
            <ArrowUpRight size={14} strokeWidth={1.7} aria-hidden="true" className="text-[#8f949d]" />
          </a>
        </header>

        {/* Centered Headline + Search Combobox */}
        <div className="relative z-20 mx-auto flex w-full max-w-[680px] flex-1 flex-col items-center justify-center px-6 pb-8">
          <h1
            className="mb-7 text-center font-semibold tracking-[-0.045em] text-[#fafafa]"
            style={{ fontSize: 'clamp(2.65rem, 5.2vw, 4.15rem)', lineHeight: 1.04 }}
          >
            I want to learn
          </h1>

          <SearchCombobox
            topics={topics}
            placeholder="Search any topic..."
            ariaLabel="What do you want to learn?"
            onSelectTopic={(slug) => onNavigate(`/${slug}`)}
            onHighlightTopic={setHighlightedTopic}
          />
        </div>

        {/* Bottom Quiet Cue */}
        <div className="relative z-10 flex flex-col items-center gap-2.5 pb-7 text-center">
          <p className="text-[12.5px] text-[#8f949d]">
            An open-source{' '}
            <button
              type="button"
              onClick={() => onNavigate('/explore')}
              className="text-[#d2d6de] underline decoration-white/30 underline-offset-4 transition-colors hover:text-[#fafafa]"
            >
              map of knowledge
            </button>
          </p>
          <a
            href="#learning-topics"
            aria-label="Browse learning topics"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#8f949d] transition-colors hover:bg-white/[0.06] hover:text-[#fafafa]"
          >
            <ChevronDown size={16} strokeWidth={1.75} />
          </a>
        </div>
      </section>

      {/* Below-the-Fold Categorized Topic Directory */}
      <section
        id="learning-topics"
        className="border-t border-white/[0.06] bg-[#0b0d12] px-6 py-20 md:px-10 md:py-24"
      >
        <div className="mx-auto max-w-[1040px]">
          <div className="max-w-[640px]">
            <h2
              className="font-semibold tracking-[-0.03em] text-[#fafafa]"
              style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.25rem)', lineHeight: 1.15 }}
            >
              Explore topics and learning resources.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.65] text-[#989da7]">
              Brayner is an open-source map of knowledge. Discover curated resources, find
              connections between subjects, and choose what to learn next. Start with a topic
              below, search for something specific, or explore the graph at your own pace.
            </p>
          </div>

          <nav
            aria-label="Browse learning topics"
            className="mt-14 grid grid-cols-1 gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
          >
            {domains.map((group) => (
              <div key={group.id}>
                <h3 className="text-[14.5px] font-semibold tracking-[-0.01em] text-[#fafafa]">
                  {group.title}
                </h3>
                <ul className="mt-4 space-y-3">
                  {group.featuredSlugs.map((slug) => {
                    const topic = topicBySlug[slug];
                    if (!topic) return null;
                    return (
                      <li key={slug}>
                        <a
                          href={`/${slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/${slug}`);
                          }}
                          className="inline-block text-[14.5px] text-[#a6abb4] underline decoration-white/[0.18] underline-offset-[5px] transition-colors hover:text-[#fafafa] hover:decoration-white/60"
                        >
                          {topic.title}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </section>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-white/[0.06] bg-[#0b0d12] px-6 py-10 md:px-10">
        <div className="mx-auto flex max-w-[1040px] flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="flex items-center gap-2 text-[14px] font-semibold text-[#fafafa]"
            >
              <Logo size={22} />
              <span>Brayner</span>
            </a>
            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-[13.5px] text-[#989da7]">
              <a
                href="/search"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/search');
                }}
                className="transition-colors hover:text-[#fafafa]"
              >
                Explore topics
              </a>
              <a
                href="/explore"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/explore');
                }}
                className="transition-colors hover:text-[#fafafa]"
              >
                Graph
              </a>
              <a
                href="/blog"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/blog');
                }}
                className="transition-colors hover:text-[#fafafa]"
              >
                Blog
              </a>
              <a
                href="/saved"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/saved');
                }}
                className="transition-colors hover:text-[#fafafa]"
              >
                Saved
              </a>
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#8f949d]">
            <span>A world of things to learn.</span>
            <span aria-hidden="true">·</span>
            <a
              href="/site-privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/site-privacy');
              }}
              className="underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#fafafa]"
            >
              Privacy
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
