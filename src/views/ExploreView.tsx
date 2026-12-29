import { useRef, useState } from 'react';
import { ArrowUpRight, Minus, Plus, RotateCcw } from 'lucide-react';
import { GraphCanvas } from '../components/GraphCanvas';
import { Logo } from '../components/Logo';
import { SearchCombobox } from '../components/SearchCombobox';
import type { DomainGroup, Topic } from '../types/knowledge';

interface ExploreViewProps {
  topics: Topic[];
  domains: DomainGroup[];
  onNavigate: (path: string) => void;
}

export function ExploreView({ topics, domains, onNavigate }: ExploreViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedTopic, setFocusedTopic] = useState<Topic | null>(null);
  const [zoomPercent, setZoomPercent] = useState(78);
  const controlsRef = useRef<{
    zoomIn: () => void;
    zoomOut: () => void;
    resetView: () => void;
  } | null>(null);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#0b0d11] text-[#fafafa]">
      {/* Full-viewport Interactive Graph Canvas */}
      <GraphCanvas
        topics={topics}
        domains={domains}
        focusedSlug={focusedTopic?.slug ?? null}
        searchQuery={searchQuery}
        onSelectTopic={(slug) => onNavigate(`/${slug}`)}
        onCameraChange={(zoom) => setZoomPercent(Math.round(zoom * 100))}
        controlsRef={controlsRef}
      />

      {/* Minimal Floating Header */}
      <header className="pointer-events-none absolute left-0 right-0 top-0 z-20 flex items-center justify-between gap-6 px-6 py-6 md:px-10">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          aria-label="Brayner home"
          className="pointer-events-auto flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-[#fafafa] whitespace-nowrap shrink-0 transition-opacity hover:opacity-85"
        >
          <Logo size={26} />
          <span>Brayner</span>
        </a>

        <a
          href="/search"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/search');
          }}
          className="pointer-events-auto flex items-center gap-1.5 text-[14px] font-medium text-[#d4d8df] whitespace-nowrap shrink-0 transition-colors hover:text-[#fafafa]"
        >
          <span>Topic directory</span>
          <ArrowUpRight size={14} strokeWidth={1.7} aria-hidden="true" className="text-[#8f949d]" />
        </a>
      </header>

      {/* Center Floating Title & Search Box */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6">
        <div className="pointer-events-auto flex w-full max-w-[480px] flex-col items-center rounded-2xl px-4 py-4">
          <h1
            className="mb-6 text-center font-semibold tracking-[-0.045em] text-[#fafafa] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
            style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', lineHeight: 1.05 }}
          >
            Explore topics
          </h1>

          <SearchCombobox
            topics={topics}
            placeholder="Search any topic..."
            ariaLabel="What do you want to learn?"
            onSelectTopic={(slug) => onNavigate(`/${slug}`)}
            onHighlightTopic={setFocusedTopic}
            onQueryChange={setSearchQuery}
          />
        </div>
      </div>

      {/* Bottom Controls & Hint */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 flex flex-col items-center justify-end gap-2 bg-gradient-to-t from-[#0b0d11] via-[#0b0d11]/85 to-transparent px-6 pb-6 pt-12">
        <p className="text-center text-[13px] text-[#d2d6de]">
          Search a topic, or drag the graph to explore.
        </p>
        <div className="pointer-events-auto flex items-center gap-2 text-[12.5px] text-[#9aa0ab]">
          <button
            type="button"
            onClick={() => onNavigate('/search')}
            className="underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#fafafa]"
          >
            Directory
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#fafafa]"
          >
            Blog
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('/site-privacy')}
            className="underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#fafafa]"
          >
            Privacy
          </button>
        </div>
      </div>

      {/* Zoom Controls */}
      <div className="absolute bottom-6 right-6 z-20 hidden items-center gap-1 rounded-[10px] border border-white/[0.12] bg-[#14171d]/85 p-1 backdrop-blur-md sm:flex">
        <button
          type="button"
          onClick={() => controlsRef.current?.zoomOut()}
          aria-label="Zoom out graph"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#b8bcc4] transition-colors hover:bg-white/[0.08] hover:text-[#fafafa]"
        >
          <Minus size={15} />
        </button>
        <span className="w-11 text-center font-mono text-[11.5px] text-[#9ea4af] tabular-nums">
          {zoomPercent}%
        </span>
        <button
          type="button"
          onClick={() => controlsRef.current?.zoomIn()}
          aria-label="Zoom in graph"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#b8bcc4] transition-colors hover:bg-white/[0.08] hover:text-[#fafafa]"
        >
          <Plus size={15} />
        </button>
        <button
          type="button"
          onClick={() => controlsRef.current?.resetView()}
          aria-label="Reset graph view"
          title="Reset view"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#b8bcc4] transition-colors hover:bg-white/[0.08] hover:text-[#fafafa]"
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  );
}
