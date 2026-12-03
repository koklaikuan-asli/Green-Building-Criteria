'use client';

import type { ReactNode } from 'react';
import LeaveGuard from '@/components/LeaveGuard';
import Notice from '@/components/Notice';
import { Button, ButtonLink } from '@/components/ui';
import { useAssessment } from '@/lib/assessment/useAssessment';
import { messages } from '@/lib/i18n';
import type { StorageErrorKind } from '@/lib/persistence';
import { downloadExport } from '@/lib/transfer/download';

// What the screens that edit a draft share (Project details #19, the Pillar screens #20):
// opening the draft named by ?draft=<id>, saying why it can't be opened, the notice shown
// when saving fails, and asking before leaving while it has (LeaveGuard, #26).

const t = messages.draftScreen;

type Session = ReturnType<typeof useAssessment>;
export type ReadyState = Extract<Session['state'], { status: 'ready' }>;
/** The draft session once the draft has loaded. */
export type ReadySession = Omit<Session, 'state'> & { state: ReadyState };

/** The page around a draft that can't be shown yet: just its title, and the reason. */
function Plain({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="wrap">
      <h1 className="title">{title}</h1>
      {children}
    </main>
  );
}

function CantOpen({ title, heading, body }: { title: string; heading: string; body: string }) {
  return (
    <Plain title={title}>
      <Notice tone="error" title={heading} actions={<ButtonLink href="/" small>{t.toAssessments}</ButtonLink>}>
        <p>{body}</p>
      </Notice>
    </Plain>
  );
}

/**
 * Opens the draft and renders `children` with its session once it has loaded. Until then,
 * or when it can't be opened, shows the screen's `title` with a loading line or a notice.
 */
export default function DraftScreen({
  draftId,
  title,
  children,
}: {
  draftId: string | null;
  title: string;
  children: (session: ReadySession) => ReactNode;
}) {
  if (!draftId) return <CantOpen title={title} heading={t.noDraftTitle} body={t.noDraftBody} />;
  return <OpenDraft draftId={draftId} title={title}>{children}</OpenDraft>;
}

function OpenDraft({ draftId, title, children }: { draftId: string; title: string; children: (session: ReadySession) => ReactNode }) {
  const session = useAssessment(draftId);
  const { state } = session;
  switch (state.status) {
    case 'loading':
      return <Plain title={title}><p className="text" role="status">{t.loading}</p></Plain>;
    case 'missing':
      return <CantOpen title={title} heading={t.missingTitle} body={t.missingBody} />;
    case 'damaged':
      return <CantOpen title={title} heading={t.damagedTitle} body={t.damagedBody} />;
    case 'load-failed':
      return state.error === 'unavailable'
        ? <CantOpen title={title} heading={t.blockedTitle} body={t.blockedBody} />
        : <CantOpen title={title} heading={t.loadFailedTitle} body={t.loadFailedBody} />;
    default:
      return (
        <>
          {children({ ...session, state })}
          <LeaveGuard assessment={state.assessment} failed={state.save === 'failed'} />
        </>
      );
  }
}

const saveFailedText = (error: StorageErrorKind | null) =>
  error === 'full' ? t.saveFailedFull : error === 'unavailable' ? t.saveFailedBlocked : t.saveFailedOther;

/** Shown while the latest change isn't saved: what went wrong, Try again and Export JSON. */
export function SaveFailedNotice({ session, title }: { session: ReadySession; title: string }) {
  const { state, retrySave } = session;
  if (state.save !== 'failed') return null;
  return (
    <Notice
      tone="error"
      title={title}
      actions={<>
        <Button small onClick={() => void retrySave()}>{t.tryAgain}</Button>
        <Button small onClick={() => downloadExport(state.assessment)}>{t.exportJson}</Button>
      </>}
    >
      <p>{saveFailedText(state.saveError)}</p>
    </Notice>
  );
}
