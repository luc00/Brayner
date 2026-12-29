import { WorkspaceShell } from '../components/WorkspaceShell';
import type { UserState } from '../types/knowledge';
import { countAllSaved } from '../utils/knowledgeLogic';

interface PrivacyViewProps {
  userState: UserState;
  onNavigate: (path: string) => void;
  onBack: () => void;
  onOpenQuickSearch: () => void;
  onOpenAddResource: () => void;
}

export function PrivacyView({
  userState,
  onNavigate,
  onBack,
  onOpenQuickSearch,
  onOpenAddResource,
}: PrivacyViewProps) {
  return (
    <WorkspaceShell
      currentPath="/site-privacy"
      headerTitle="Privacy"
      savedCount={countAllSaved(userState)}
      showBackButton
      onNavigate={onNavigate}
      onBack={onBack}
      onOpenQuickSearch={onOpenQuickSearch}
      onOpenAddResource={onOpenAddResource}
    >
      <div className="mx-auto max-w-[680px] space-y-6 px-6 py-10 text-[15px] leading-[1.7] text-[#b8bcc5]">
        <p className="text-[#fafafa]">
          Brayner stores your preferences strictly inside your own browser.
        </p>
        <p>
          When you bookmark a link, mark a learning resource as completed, check off a guide
          step, or add a custom topic link, that data is written only to your device&apos;s{' '}
          <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[13px] text-[#e4e7ec]">
            localStorage
          </code>
          . Nothing is transmitted to external servers or tracked across websites.
        </p>
        <p>
          External links open directly in a new tab with{' '}
          <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[13px] text-[#e4e7ec]">
            rel=&quot;noopener noreferrer&quot;
          </code>{' '}
          so destination sites receive minimal referrer context.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="rounded-lg border border-white/[0.12] px-4 py-2 text-[13.5px] font-medium text-[#fafafa] transition-colors hover:bg-white/[0.06]"
          >
            Back to home
          </button>
        </div>
      </div>
    </WorkspaceShell>
  );
}
