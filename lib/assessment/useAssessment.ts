'use client';

import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useStorage } from '@/lib/persistence/StorageProvider';
import { DraftSession, type SessionState } from './session';
import { progressOf, type Progress } from './progress';

const loading: SessionState = { status: 'loading' };

/**
 * The assessment being edited, for Project details, the Pillar screens and Review (issue #9).
 * Changes show at once and are saved shortly after; the draft is also saved when the page is
 * hidden, and when the screen unmounts or moves to another draft. Uses the adapter from
 * <StorageProvider>, else localStorage.
 */
export function useAssessment(id: string) {
  const adapter = useStorage();
  // One session per draft and store. Switching either starts a new session; the old one
  // saves its pending changes in the effect cleanup below.
  const { session, draftId } = useMemo(() => ({ session: new DraftSession({ adapter }), draftId: id }), [adapter, id]);
  const state = useSyncExternalStore(session.subscribe, session.getState, () => loading);

  useEffect(() => {
    void session.load(draftId);
    const save = () => void session.flush();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') save();
    };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onVisibility);
      // flush() clears the pending timer itself, so nothing is left running.
      void session.flush();
    };
  }, [session, draftId]);

  const progress: Progress | null = useMemo(
    () => (state.status === 'ready' ? progressOf(state.assessment, state.criteriaSet) : null),
    [state],
  );

  return {
    state,
    progress,
    setProject: session.setProject.bind(session),
    setAnswer: session.setAnswer.bind(session),
    clearAnswer: session.clearAnswer.bind(session),
    retrySave: session.retry.bind(session),
    /** Saves any pending change now, then gives the state after saving (e.g. before leaving the screen). */
    saveNow: async (): Promise<SessionState> => {
      await session.flush();
      return session.getState();
    },
  };
}
