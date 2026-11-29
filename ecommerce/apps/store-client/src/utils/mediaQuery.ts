export const subscribeToMediaQueryChange = (
  query: MediaQueryList,
  listener: (event: MediaQueryListEvent | MediaQueryList) => void
): (() => void) => {
  if (typeof query.addEventListener === 'function') {
    const handler = (event: MediaQueryListEvent): void => listener(event);
    query.addEventListener('change', handler);
    return () => query.removeEventListener('change', handler);
  }

  const legacyHandler = (event: MediaQueryListEvent): void => listener(event);
  query.addListener(legacyHandler);
  return () => query.removeListener(legacyHandler);
};

interface SharedMediaQuery {
  listeners: Set<() => void>;
  unsubscribe: () => void;
}

const sharedMediaQueries = new Map<string, SharedMediaQuery>();

/** One native listener per query, even when a product grid contains many images. */
export const subscribeToSharedMediaQuery = (media: string, listener: () => void): (() => void) => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined;
  }

  let entry = sharedMediaQueries.get(media);
  if (!entry) {
    const listeners = new Set<() => void>();
    const query = window.matchMedia(media);
    entry = {
      listeners,
      unsubscribe: subscribeToMediaQueryChange(query, () => {
        [...listeners].forEach((notify) => notify());
      })
    };
    sharedMediaQueries.set(media, entry);
  }

  const subscription = () => listener();
  entry.listeners.add(subscription);
  const currentEntry = entry;
  return () => {
    currentEntry.listeners.delete(subscription);
    if (currentEntry.listeners.size === 0 && sharedMediaQueries.get(media) === currentEntry) {
      currentEntry.unsubscribe();
      sharedMediaQueries.delete(media);
    }
  };
};
