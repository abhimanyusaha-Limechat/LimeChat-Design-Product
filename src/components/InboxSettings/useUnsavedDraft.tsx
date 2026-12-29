/**
 * The unsaved text of a page with a Save button: kept while the page is closed, and asked about
 * before it is thrown away. Used by the CSAT variant and CSAT configuration pages.
 */
import { useEffect, useState } from 'react';
import { Button } from '../Button';
import { Modal } from '../Modal';

/**
 * Unsaved forms by key. Browser Back and the sidebar leave a page without asking, so what was
 * typed waits here for the page to be opened again. Save and Discard drop it.
 */
const unsaved = new Map<string, unknown>();

export function useUnsavedDraft<T>(
  key: string,
  /** What the form starts from. */
  start: () => T,
  /** Brings a kept draft up to date with what changed while the page was closed. */
  restore: (kept: T) => T = (kept) => kept,
) {
  const [initial] = useState(start);
  const [kept] = useState(() => unsaved.get(key) as T | undefined);
  const [draft, setDraft] = useState(() => (kept ? restore(kept) : initial));
  /** Where the user asked to go while there were unsaved changes. */
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  useEffect(() => {
    if (!dirty) {
      unsaved.delete(key);
      return;
    }
    unsaved.set(key, draft);
    // Reload and closing the tab can't be restored from, so the browser asks.
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [draft, dirty, key]);

  return {
    draft,
    setDraft,
    dirty,
    /** The page opened with text kept from last time. */
    restored: !!kept && dirty,
    /** Drops the kept text, once it is saved. */
    forget: () => {
      unsaved.delete(key);
    },
    /** Runs `go` now, or after the user agrees to discard. */
    leave: (go: () => void) => (dirty ? setLeaving(() => go) : go()),
    discardDialog: (description: string) => (
      <Modal
        open={leaving !== null}
        onClose={() => setLeaving(null)}
        title="Discard your changes?"
        description={description}
        footer={
          <>
            <Button variant="default" textTransform="none" onClick={() => setLeaving(null)}>
              Keep editing
            </Button>
            <Button
              color="red"
              onClick={() => {
                // Set clean first, or the effect would put the text straight back.
                setDraft(initial);
                unsaved.delete(key);
                leaving?.();
              }}
            >
              Discard
            </Button>
          </>
        }
      />
    ),
  };
}
