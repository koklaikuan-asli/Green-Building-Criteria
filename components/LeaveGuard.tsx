'use client';

import { useEffect, useState } from 'react';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Button, ButtonLink } from '@/components/ui';
import { messages } from '@/lib/i18n';
import type { Assessment } from '@/lib/schema';
import { downloadExport } from '@/lib/transfer/download';

// "Leave with unsaved changes" (docs/states.md, Project details, issues #19 and #26). While
// saving a draft has failed, leaving the page asks first, so changes since the last save aren't
// lost without warning. Closing the tab can only use the browser's own "Leave site?" prompt.

const t = messages.draftScreen;

/** The confirm dialog: Stay (focused), Export JSON, then Leave and lose changes to `href`. */
export function LeaveDialog({ assessment, href, onClose }: { assessment: Assessment; href: string; onClose: () => void }) {
  return (
    <ConfirmDialog
      title={t.leaveTitle}
      onClose={onClose}
      actions={<>
        <Button onClick={onClose} data-autofocus>{t.stay}</Button>
        <Button onClick={() => downloadExport(assessment)}>{t.exportJson}</Button>
        <ButtonLink href={href} variant="danger">{t.leave}</ButtonLink>
      </>}
    >
      <p className="text">{t.leaveBody}</p>
      <p className="text">{t.leaveHint}</p>
    </ConfirmDialog>
  );
}

/**
 * The in-app link a click would follow, as a path, or null when the click should go ahead:
 * a modified or non-primary click, a link that opens elsewhere or downloads, another site, a
 * link on this same page (such as the skip link or the error summary), or the dialog's own links.
 */
export function leavingHref(event: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'target'>, here: URL): string | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const target = event.target;
  if (!(target instanceof Element)) return null;
  const link = target.closest('a[href]');
  if (!(link instanceof HTMLAnchorElement) || link.closest('dialog')) return null;
  if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return null;
  const url = new URL(link.href, here);
  if (url.origin !== here.origin) return null;
  if (url.pathname === here.pathname && url.search === here.search) return null;
  return url.pathname + url.search + url.hash;
}

/**
 * Asks before leaving while `failed`: catches in-app link clicks anywhere on the page (the
 * step bar, the main menu, Back and Next) and shows the leave dialog, and turns on the
 * browser's own prompt for closing or reloading the tab.
 */
export default function LeaveGuard({ assessment, failed }: { assessment: Assessment; failed: boolean }) {
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    if (!failed) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const to = leavingHref(event, new URL(window.location.href));
      if (to === null) return;
      // Capture phase on the document: runs before the link's own handler, so Next.js doesn't navigate.
      event.preventDefault();
      event.stopPropagation();
      setHref(to);
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers need returnValue set to show the prompt.
      event.returnValue = '';
    };
    document.addEventListener('click', onClick, true);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [failed]);

  if (href === null) return null;
  return <LeaveDialog assessment={assessment} href={href} onClose={() => setHref(null)} />;
}
