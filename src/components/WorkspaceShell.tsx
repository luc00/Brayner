import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Compass,
  Menu,
  Network,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { Logo } from './Logo';

interface WorkspaceShellProps {
  currentPath: string;
  headerTitle: string;
  headerRight?: React.ReactNode;
  savedCount: number;
  showBackButton?: boolean;
  onNavigate: (path: string) => void;
  onBack: () => void;
  onOpenQuickSearch: () => void;
  onOpenAddResource: () => void;
  children: React.ReactNode;
}

export function WorkspaceShell({
  currentPath,
  headerTitle,
  headerRight,
  savedCount,
  showBackButton = false,
  onNavigate,
  onBack,
  onOpenQuickSearch,
  onOpenAddResource,
  children,
}: WorkspaceShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    {
      label: 'Blog',
      path: '/blog',
      icon: BookOpen,
      active: currentPath.startsWith('/blog'),
    },
    {
      label: 'Explore topics',
      path: '/search',
      icon: Compass,
      active: currentPath === '/search',
    },
    {
      label: 'Graph view',
      path: '/explore',
      icon: Network,
      active: currentPath === '/explore',
    },
    {
      label: 'Saved',
      path: '/saved',
      icon: Bookmark,
      active: currentPath === '/saved',
      count: savedCount,
    },
  ];

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  return (
    <div className="flex min-h-screen bg-[#1f2023] text-[#fafafa]">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[228px] shrink-0 flex-col justify-between bg-[#1f2023] px-3 py-3 md:flex">
        <div className="space-y-4">
          {/* Top Logo + Quick Search or Back */}
          <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
            <button
              type="button"
              onClick={() => handleNav('/')}
              aria-label="Brayner home"
              className="rounded-lg p-1 transition-opacity hover:opacity-85"
            >
              <Logo size={26} />
            </button>

            {showBackButton ? (
              <button
                type="button"
                onClick={onBack}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#26282c] px-2.5 text-[12.5px] font-medium text-[#c5c9d1] transition-colors hover:bg-[#2d3036] hover:text-[#fafafa] whitespace-nowrap shrink-0"
              >
                <ArrowLeft size={13} strokeWidth={1.8} aria-hidden="true" />
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenQuickSearch}
                aria-label="Quick search topics"
                title="Search topics (⌘K)"
                className="flex h-8 w-[84px] items-center justify-between rounded-lg border border-white/[0.08] bg-[#26282c] px-2.5 text-[#8f949d] transition-colors hover:border-white/[0.16] hover:text-[#fafafa]"
              >
                <Search size={14} strokeWidth={1.75} aria-hidden="true" />
                <span className="font-mono text-[11px] text-[#757b86]">⌘K</span>
              </button>
            )}
          </div>

          <nav aria-label="Workspace navigation" className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[14px] transition-colors ${
                    item.active
                      ? 'bg-[#2a2b30] font-medium text-[#fafafa]'
                      : 'text-[#a5aab3] hover:bg-white/[0.04] hover:text-[#fafafa]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono text-[12px] text-[#8f949d] tabular-nums">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1 px-1 pb-1">
          <button
            type="button"
            onClick={onOpenAddResource}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] text-[#9fa4ad] transition-colors hover:bg-white/[0.05] hover:text-[#fafafa]"
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className="whitespace-nowrap">Add resource</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[260px] flex-col justify-between bg-[#1f2023] p-4 shadow-2xl">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleNav('/')}
                  className="flex items-center gap-2.5 text-[15px] font-semibold text-[#fafafa]"
                >
                  <Logo size={24} />
                  <span>Brayner</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-[#a5aab3] hover:bg-white/[0.06] hover:text-[#fafafa]"
                >
                  <X size={18} />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => handleNav(item.path)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[14.5px] ${
                        item.active
                          ? 'bg-[#2a2b30] font-medium text-[#fafafa]'
                          : 'text-[#a5aab3] hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon size={17} strokeWidth={1.7} />
                        {item.label}
                      </span>
                      {typeof item.count === 'number' && item.count > 0 && (
                        <span className="font-mono text-[12px] text-[#8f949d] tabular-nums">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAddResource();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.12] bg-[#2a2b30] py-2.5 text-[14px] font-medium text-[#fafafa]"
            >
              <Plus size={16} />
              Add resource
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Container */}
      <div className="flex min-w-0 flex-1 flex-col p-0 md:py-2.5 md:pr-2.5">
        <main className="flex flex-1 flex-col overflow-hidden bg-[#18191c] md:rounded-[12px] md:border md:border-[#313135]">
          {/* Panel Header */}
          <header className="flex min-h-[54px] items-center justify-between gap-4 border-b border-[#2b2c30] px-4 py-2.5 md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#b3b7c0] hover:bg-white/[0.06] hover:text-[#fafafa] md:hidden"
              >
                <Menu size={18} />
              </button>
              <h1 className="truncate text-[18px] font-semibold tracking-[-0.015em] text-[#fafafa]">
                {headerTitle}
              </h1>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {headerRight}
              <button
                type="button"
                onClick={onOpenQuickSearch}
                aria-label="Quick search"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#a5aab3] hover:bg-white/[0.06] hover:text-[#fafafa] md:hidden"
              >
                <Search size={17} />
              </button>
            </div>
          </header>

          {/* Page Body */}
          <div className="flex-1">{children}</div>
        </main>

        <footer className="flex flex-wrap items-center justify-center gap-2 px-4 py-3 text-[12.5px] text-[#8f949d]">
          <span>A world of things to learn</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('/explore')}
            className="underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#fafafa]"
          >
            Graph view
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('/site-privacy')}
            className="underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#fafafa]"
          >
            Privacy
          </button>
        </footer>
      </div>
    </div>
  );
}
