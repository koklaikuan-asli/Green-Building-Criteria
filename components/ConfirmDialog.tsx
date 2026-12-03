'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

/**
 * A modal confirm dialog (issue #5) for actions that lose work, such as deleting a draft.
 * Opens with showModal(), so focus is trapped and the page behind is inert. Focus starts on
 * the element marked `data-autofocus` (always the safe choice), and Escape closes it.
 *
 * Closing calls `onClose`. Mockup screens, where a dialog is a screen state, pass
 * `closeHref` instead: closing goes to that URL, the same screen without the dialog.
 */
export default function ConfirmDialog({
  title,
  children,
  actions,
  closeHref,
  onClose,
}: {
  title: string;
  children: ReactNode;
  /** Buttons, safest first in the source; the safe one carries `data-autofocus`. */
  actions: ReactNode;
  closeHref?: string;
  onClose?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const titleId = useId();
  const bodyId = useId();
  // The latest onClose, so a new function on each render doesn't reopen the dialog.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();

    const onCancel = (e: Event) => {
      e.preventDefault();
      if (onCloseRef.current) onCloseRef.current();
      else if (closeHref) router.replace(closeHref, { scroll: false });
    };
    dialog.addEventListener('cancel', onCancel);
    return () => {
      dialog.removeEventListener('cancel', onCancel);
      if (dialog.open) dialog.close();
    };
  }, [closeHref, router]);

  return (
    <dialog ref={ref} className="dialog" aria-labelledby={titleId} aria-describedby={bodyId}>
      <div className="dialog-body">
        <h2 id={titleId} className="dialog-title">{title}</h2>
        <div id={bodyId} className="stack gap-8">{children}</div>
        <div className="dialog-actions">{actions}</div>
      </div>
    </dialog>
  );
}
