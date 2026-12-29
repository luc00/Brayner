import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Logo } from '../components/Logo';
import type { BlogPost, Topic, UserState } from '../types/knowledge';

interface BlogViewProps {
  posts: BlogPost[];
  activePost: BlogPost | null;
  topicBySlug: Record<string, Topic>;
  userState: UserState;
  onNavigate: (path: string) => void;
  onToggleGuideStep: (stepId: string) => void;
}

export function BlogView({
  posts,
  activePost,
  topicBySlug,
  userState,
  onNavigate,
  onToggleGuideStep,
}: BlogViewProps) {
  const [featured, ...morePosts] = posts;

  return (
    <div className="min-h-screen bg-[#0f1013] text-[#fafafa]">
      {/* Blog Top Bar matching live /blog/ screenshot */}
      <header className="border-b border-white/[0.08] bg-[#0f1013]">
        <div className="mx-auto flex h-[74px] max-w-[1120px] items-center justify-between gap-8 px-6 md:px-10">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-[#fafafa] whitespace-nowrap shrink-0"
          >
            <Logo size={26} />
            <span>Brayner</span>
          </a>

          <nav aria-label="Main navigation" className="flex items-center gap-7 text-[14px] font-medium">
            <a
              href="/explore"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/explore');
              }}
              className="text-[#a6abb4] transition-colors hover:text-[#fafafa] whitespace-nowrap shrink-0"
            >
              Explore
            </a>
            <a
              href="/blog"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/blog');
              }}
              className="text-[#fafafa] whitespace-nowrap shrink-0"
            >
              Blog
            </a>
          </nav>
        </div>
      </header>

      {activePost ? (
        /* Full Guide Detail Reader */
        <main className="mx-auto max-w-[820px] px-6 py-12 md:px-10 md:py-16">
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="mb-8 inline-flex items-center gap-2 text-[13.5px] font-medium text-[#9ea4af] transition-colors hover:text-[#fafafa]"
          >
            <ArrowLeft size={15} />
            All guides
          </button>

          <p className="text-[12.5px] font-semibold tracking-[0.08em] text-[#a5aab3]">
            {activePost.kicker}
          </p>
          <h1
            className="mt-3 font-semibold tracking-[-0.035em] text-[#fafafa]"
            style={{ fontSize: 'clamp(2rem, 4vw, 2.85rem)', lineHeight: 1.12, textWrap: 'balance' }}
          >
            {activePost.title}
          </h1>
          <p className="mt-4 text-[17px] leading-[1.6] text-[#a6abb4]">
            {activePost.excerpt}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-[13px] text-[#8f949d]">
            <span>{activePost.author}</span>
            <span aria-hidden="true">·</span>
            <time>{activePost.publishedDate}</time>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{activePost.readTimeMinutes} min read</span>
          </div>

          <div className="mt-9 overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#16181d]">
            <img
              src={activePost.coverImage}
              alt={activePost.coverAlt}
              referrerPolicy="no-referrer"
              className="aspect-video w-full object-cover"
            />
          </div>

          {/* Interactive Practice Checklist */}
          <section className="mt-10 rounded-[14px] border border-white/[0.09] bg-[#15171c] p-6">
            <h2 className="text-[15.5px] font-semibold text-[#fafafa]">
              Project checklist
            </h2>
            <p className="mt-1 text-[13.5px] text-[#8f949d]">
              Check steps off as you work through this guide. Progress saves locally.
            </p>
            <ul className="mt-4 space-y-2.5">
              {activePost.steps.map((step) => {
                const done = userState.completedGuideStepIds.includes(step.id);
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      onClick={() => onToggleGuideStep(step.id)}
                      className="flex w-full items-start gap-3 rounded-lg p-2 text-left transition-colors hover:bg-white/[0.04]"
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          done
                            ? 'border-emerald-400 bg-emerald-400/20 text-emerald-300'
                            : 'border-white/25 text-transparent'
                        }`}
                      >
                        <Check size={13} strokeWidth={2.5} />
                      </span>
                      <span>
                        <span
                          className={`block text-[14.5px] font-medium ${
                            done ? 'text-[#8f949d] line-through' : 'text-[#fafafa]'
                          }`}
                        >
                          {step.title}
                        </span>
                        <span className="mt-0.5 block text-[13px] leading-relaxed text-[#9298a3]">
                          {step.detail}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Article Sections */}
          <div className="mt-10 space-y-9">
            {activePost.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#fafafa]">
                  {section.heading}
                </h2>
                <div className="mt-3 space-y-4 text-[16px] leading-[1.72] text-[#c3c7cf]">
                  {section.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
                {section.callout && (
                  <p className="mt-5 rounded-[12px] border border-white/[0.1] bg-[#16181d] px-4 py-3.5 text-[14px] leading-relaxed text-[#d4d8df]">
                    {section.callout}
                  </p>
                )}
                {section.codeExample && (
                  <pre className="mt-5 overflow-x-auto rounded-[12px] border border-white/[0.09] bg-[#0b0d12] p-4 font-mono text-[13px] leading-relaxed text-[#dce2ee]">
                    <code>{section.codeExample}</code>
                  </pre>
                )}
              </section>
            ))}
          </div>

          <div className="mt-14 flex flex-wrap items-center gap-4 border-t border-white/[0.08] pt-6 text-[13.5px]">
            <span className="text-[#8f949d]">Keep exploring</span>
            {activePost.relatedTopicSlugs.map((slug) => {
              const t = topicBySlug[slug];
              if (!t) return null;
              return (
                <a
                  key={slug}
                  href={`/${slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/${slug}`);
                  }}
                  className="text-[#e8eaef] underline decoration-white/25 underline-offset-4 hover:text-white"
                >
                  {t.title}
                </a>
              );
            })}
          </div>
        </main>
      ) : (
        /* Blog Index matching live /blog/ screenshot */
        <main className="mx-auto max-w-[1120px] px-6 py-16 md:px-10 md:py-20">
          <div className="max-w-[660px]">
            <p className="text-[12px] font-semibold tracking-[0.09em] text-[#a6abb4]">
              The Brayner blog
            </p>
            <h1
              className="mt-3 font-semibold tracking-[-0.04em] text-[#fafafa]"
              style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', lineHeight: 1.04 }}
            >
              Learn by making.
            </h1>
            <p className="mt-4 text-[17.5px] leading-[1.6] text-[#989da7]">
              Practical guides for curious people. Pick a small project, build a new skill, and
              see where it takes you.
            </p>
          </div>

          {/* Featured 2-Column Article Showcase */}
          {featured && (
            <article className="mt-14 grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
              <a
                href={`/blog/${featured.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/blog/${featured.slug}`);
                }}
                className="group overflow-hidden rounded-[16px] border border-white/[0.08] bg-[#16181d] lg:col-span-6"
              >
                <img
                  src={featured.coverImage}
                  alt={featured.coverAlt}
                  referrerPolicy="no-referrer"
                  className="h-full min-h-[260px] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </a>

              <div className="flex flex-col justify-center lg:col-span-6 lg:pl-4">
                <p className="text-[12px] font-semibold tracking-[0.09em] text-[#a6abb4]">
                  {featured.kicker}
                </p>
                <h2 className="mt-3 text-[32px] font-semibold leading-[1.15] tracking-[-0.03em] text-[#fafafa] md:text-[38px]">
                  <a
                    href={`/blog/${featured.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/blog/${featured.slug}`);
                    }}
                    className="transition-opacity hover:opacity-85"
                  >
                    {featured.title}
                  </a>
                </h2>
                <p className="mt-4 text-[15.5px] leading-[1.65] text-[#9da3ae]">
                  {featured.excerpt}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2 text-[13px] text-[#8f949d]">
                  <span className="text-[#c5c9d1]">{featured.author}</span>
                  <span aria-hidden="true">·</span>
                  <time>{featured.publishedDate}</time>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{featured.readTimeMinutes} min read</span>
                </div>

                <div className="mt-6">
                  <a
                    href={`/blog/${featured.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/blog/${featured.slug}`);
                    }}
                    className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-[#fafafa] transition-opacity hover:opacity-80"
                  >
                    <span>Read the guide</span>
                    <ArrowRight size={15} />
                  </a>
                </div>
              </div>
            </article>
          )}

          {/* More Guides Grid */}
          {morePosts.length > 0 && (
            <section className="mt-16 grid grid-cols-1 gap-8 border-t border-white/[0.08] pt-12 md:grid-cols-2">
              {morePosts.map((post) => (
                <article key={post.slug} className="group flex flex-col">
                  <a
                    href={`/blog/${post.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/blog/${post.slug}`);
                    }}
                    className="overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#16181d]"
                  >
                    <img
                      src={post.coverImage}
                      alt={post.coverAlt}
                      referrerPolicy="no-referrer"
                      className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </a>
                  <p className="mt-4 text-[12px] font-medium text-[#989da7]">{post.kicker}</p>
                  <h3 className="mt-1.5 text-[21px] font-semibold tracking-[-0.02em] text-[#fafafa]">
                    <a
                      href={`/blog/${post.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/blog/${post.slug}`);
                      }}
                      className="hover:underline hover:decoration-white/35 hover:underline-offset-4"
                    >
                      {post.title}
                    </a>
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[#9aa0ab]">
                    {post.excerpt}
                  </p>
                  <div className="mt-3 flex items-center gap-2 text-[12.5px] text-[#848a96]">
                    <time>{post.publishedDate}</time>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{post.readTimeMinutes} min read</span>
                  </div>
                </article>
              ))}
            </section>
          )}

          {/* Keep Exploring Strip */}
          <div className="mt-16 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.08] pt-8 text-[13.5px]">
            <span className="text-[#8f949d]">Keep exploring</span>
            {['photography', 'design', 'artificial-intelligence', 'programming', 'math'].map((slug) => {
              const t = topicBySlug[slug];
              if (!t) return null;
              return (
                <a
                  key={slug}
                  href={`/${slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/${slug}`);
                  }}
                  className="text-[#f0f2f5] underline decoration-white/25 underline-offset-4 transition-colors hover:decoration-white/70"
                >
                  {t.title}
                </a>
              );
            })}
          </div>
        </main>
      )}

      <footer className="border-t border-white/[0.08] bg-[#0f1013] px-6 py-8 md:px-10">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-3 text-[13px] text-[#8f949d] sm:flex-row sm:items-center sm:justify-between">
          <p>Learn something. Make something.</p>
          <div className="flex items-center gap-2">
            <a
              href="/search"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/search');
              }}
              className="underline decoration-white/25 underline-offset-4 hover:text-[#fafafa]"
            >
              Explore topics
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/site-privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/site-privacy');
              }}
              className="underline decoration-white/25 underline-offset-4 hover:text-[#fafafa]"
            >
              Privacy
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
