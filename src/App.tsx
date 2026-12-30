/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AddResourceModal } from './components/AddResourceModal';
import { BrainLoadingScreen } from './components/BrainLoadingScreen';
import { QuickSearchModal } from './components/QuickSearchModal';
import { BLOG_POSTS, BLOG_POST_BY_SLUG } from './data/blog';
import { DOMAIN_GROUPS, FEATURED_GLOBE_TOPICS, TOPICS, TOPIC_BY_SLUG } from './data/topics';
import type { ResourceSection, UserState } from './types/knowledge';
import {
  addCustomResourceToState,
  loadUserState,
  recordRecentTopic,
  removeCustomResourceFromState,
  saveUserState,
  toggleIdInList,
} from './utils/knowledgeLogic';
import { parseLoadingMode, type LoadingMode } from './utils/neuralLightning';
import { BlogView } from './views/BlogView';
import { DirectoryView } from './views/DirectoryView';
import { ExploreView } from './views/ExploreView';
import { HomeView } from './views/HomeView';
import { PrivacyView } from './views/PrivacyView';
import { SavedView } from './views/SavedView';
import { TopicView } from './views/TopicView';

function normalizePath(rawPath: string): string {
  const clean = rawPath.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return clean === '' ? '/' : clean;
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  );
  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [userState, setUserState] = useState<UserState>(() => loadUserState());
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [addModalTopic, setAddModalTopic] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loadingMode] = useState<LoadingMode>(() =>
    typeof window !== 'undefined' ? parseLoadingMode(window.location.search) : 'once'
  );
  const [loadingDone, setLoadingDone] = useState<boolean>(() => loadingMode === 'skip');
  const showLoadingScreen = loadingMode !== 'skip' && !loadingDone;

  const handleLoadingFinish = useCallback(() => {
    setLoadingDone(true);
  }, []);

  // Sync user state to localStorage
  useEffect(() => {
    saveUserState(userState);
  }, [userState]);

  // Brief auto-clearing inline feedback toast
  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Keep pathname synced with browser back/forward
  useEffect(() => {
    const handlePop = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  // Global Cmd/Ctrl + K shortcut for quick search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navigate = useCallback(
    (nextRaw: string) => {
      const next = normalizePath(nextRaw);
      if (next === pathname) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setHistoryStack((prev) => [...prev.slice(-20), pathname]);
      window.history.pushState({}, '', next);
      setPathname(next);
      window.scrollTo({ top: 0 });
    },
    [pathname]
  );

  const handleBack = useCallback(() => {
    if (historyStack.length > 0) {
      const previous = historyStack[historyStack.length - 1];
      setHistoryStack((prev) => prev.slice(0, -1));
      window.history.pushState({}, '', previous);
      setPathname(previous);
      window.scrollTo({ top: 0 });
    } else {
      navigate('/');
    }
  }, [historyStack, navigate]);

  // Record recently visited topic whenever visiting /:slug
  useEffect(() => {
    const candidateSlug = pathname.startsWith('/') ? pathname.slice(1) : pathname;
    if (TOPIC_BY_SLUG[candidateSlug]) {
      setUserState((prev) => ({
        ...prev,
        recentTopicSlugs: recordRecentTopic(prev.recentTopicSlugs, candidateSlug),
      }));
      document.title = `Learn ${TOPIC_BY_SLUG[candidateSlug].title} — Brayner`;
    } else if (pathname === '/explore') {
      document.title = 'Explore the topic graph | Brayner';
    } else if (pathname === '/search') {
      document.title = 'Explore topics | Brayner';
    } else if (pathname.startsWith('/blog')) {
      document.title = 'Learn by making | Brayner Blog';
    } else if (pathname === '/saved') {
      document.title = 'Saved & progress | Brayner';
    } else if (pathname === '/site-privacy') {
      document.title = 'Privacy | Brayner';
    } else {
      document.title = 'Brayner — Explore topics & learning resources';
    }
  }, [pathname]);

  const handleToggleBookmark = useCallback(
    (resourceId: string) => {
      setUserState((prev) => {
        const adding = !prev.bookmarkedResourceIds.includes(resourceId);
        showToast(adding ? 'Saved to bookmarks' : 'Removed from bookmarks');
        return {
          ...prev,
          bookmarkedResourceIds: toggleIdInList(prev.bookmarkedResourceIds, resourceId),
        };
      });
    },
    [showToast]
  );

  const handleToggleComplete = useCallback(
    (resourceId: string) => {
      setUserState((prev) => {
        const completing = !prev.completedResourceIds.includes(resourceId);
        showToast(completing ? 'Marked as completed' : 'Marked incomplete');
        return {
          ...prev,
          completedResourceIds: toggleIdInList(prev.completedResourceIds, resourceId),
        };
      });
    },
    [showToast]
  );

  const handleToggleGuideStep = useCallback((stepId: string) => {
    setUserState((prev) => ({
      ...prev,
      completedGuideStepIds: toggleIdInList(prev.completedGuideStepIds, stepId),
    }));
  }, []);

  const handleAddResource = useCallback(
    (payload: {
      topicSlug: string;
      title: string;
      url: string;
      section: ResourceSection;
      note?: string;
    }) => {
      setUserState((prev) =>
        addCustomResourceToState(prev, payload.topicSlug, {
          title: payload.title,
          url: payload.url,
          section: payload.section,
          note: payload.note,
        })
      );
      showToast(`Added to ${TOPIC_BY_SLUG[payload.topicSlug]?.title ?? payload.topicSlug}`);
      if (pathname !== `/${payload.topicSlug}`) {
        navigate(`/${payload.topicSlug}`);
      }
    },
    [navigate, pathname, showToast]
  );

  const handleRemoveCustomResource = useCallback(
    (topicSlug: string, resourceId: string) => {
      setUserState((prev) => removeCustomResourceFromState(prev, topicSlug, resourceId));
      showToast('Removed custom resource');
    },
    [showToast]
  );

  // Route rendering
  let content: React.ReactNode;

  if (pathname === '/') {
    content = (
      <HomeView
        topics={TOPICS}
        globeTopics={FEATURED_GLOBE_TOPICS}
        domains={DOMAIN_GROUPS}
        topicBySlug={TOPIC_BY_SLUG}
        onNavigate={navigate}
      />
    );
  } else if (pathname === '/explore') {
    content = (
      <ExploreView topics={TOPICS} domains={DOMAIN_GROUPS} onNavigate={navigate} />
    );
  } else if (pathname === '/search') {
    content = (
      <DirectoryView
        topics={TOPICS}
        userState={userState}
        onNavigate={navigate}
        onBack={handleBack}
        onOpenQuickSearch={() => setQuickSearchOpen(true)}
        onOpenAddResource={() => setAddModalTopic('python')}
      />
    );
  } else if (pathname === '/saved') {
    content = (
      <SavedView
        topics={TOPICS}
        userState={userState}
        onNavigate={navigate}
        onBack={handleBack}
        onOpenQuickSearch={() => setQuickSearchOpen(true)}
        onOpenAddResource={() => setAddModalTopic('python')}
        onToggleBookmark={handleToggleBookmark}
        onToggleComplete={handleToggleComplete}
        onRemoveCustomResource={handleRemoveCustomResource}
      />
    );
  } else if (pathname === '/site-privacy') {
    content = (
      <PrivacyView
        userState={userState}
        onNavigate={navigate}
        onBack={handleBack}
        onOpenQuickSearch={() => setQuickSearchOpen(true)}
        onOpenAddResource={() => setAddModalTopic('python')}
      />
    );
  } else if (pathname === '/blog' || pathname.startsWith('/blog/')) {
    const postSlug = pathname.startsWith('/blog/') ? pathname.slice('/blog/'.length) : '';
    const activePost = postSlug ? BLOG_POST_BY_SLUG[postSlug] ?? null : null;
    content = (
      <BlogView
        posts={BLOG_POSTS}
        activePost={activePost}
        topicBySlug={TOPIC_BY_SLUG}
        userState={userState}
        onNavigate={navigate}
        onToggleGuideStep={handleToggleGuideStep}
      />
    );
  } else {
    const slug = pathname.slice(1);
    const topic = TOPIC_BY_SLUG[slug];
    if (topic) {
      content = (
        <TopicView
          topic={topic}
          topicBySlug={TOPIC_BY_SLUG}
          userState={userState}
          onNavigate={navigate}
          onBack={handleBack}
          onOpenQuickSearch={() => setQuickSearchOpen(true)}
          onOpenAddResource={(s) => setAddModalTopic(s)}
          onToggleBookmark={handleToggleBookmark}
          onToggleComplete={handleToggleComplete}
          onRemoveCustomResource={handleRemoveCustomResource}
        />
      );
    } else {
      content = (
        <DirectoryView
          topics={TOPICS}
          userState={userState}
          onNavigate={navigate}
          onBack={handleBack}
          onOpenQuickSearch={() => setQuickSearchOpen(true)}
          onOpenAddResource={() => setAddModalTopic('python')}
        />
      );
    }
  }

  return (
    <div data-app-state={showLoadingScreen ? 'loading' : 'ready'}>
      {!showLoadingScreen && content}

      {showLoadingScreen && (
        <BrainLoadingScreen
          loop={loadingMode === 'loop'}
          onFinish={handleLoadingFinish}
        />
      )}

      <QuickSearchModal
        isOpen={quickSearchOpen}
        topics={TOPICS}
        posts={BLOG_POSTS}
        onClose={() => setQuickSearchOpen(false)}
        onNavigate={navigate}
      />

      <AddResourceModal
        isOpen={addModalTopic !== null}
        topics={TOPICS}
        defaultTopicSlug={addModalTopic ?? 'python'}
        onClose={() => setAddModalTopic(null)}
        onAdd={handleAddResource}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-white/[0.14] bg-[#181a20]/95 px-4 py-2.5 text-[13.5px] font-medium text-[#fafafa] shadow-2xl backdrop-blur-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
