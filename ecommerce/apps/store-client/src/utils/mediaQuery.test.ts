import { afterEach, describe, expect, it, vi } from 'vitest';
import { subscribeToSharedMediaQuery } from './mediaQuery';

describe('subscribeToSharedMediaQuery', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: originalMatchMedia });
  });

  it('shares one native listener, notifies every subscriber and releases the last subscription', () => {
    const handlers = new Set<(event: MediaQueryListEvent) => void>();
    const add = vi.fn((_type: string, callback: (event: MediaQueryListEvent) => void) => handlers.add(callback));
    const remove = vi.fn((_type: string, callback: (event: MediaQueryListEvent) => void) => handlers.delete(callback));
    const matchMedia = vi.fn((media: string) => ({ media, matches: false, addEventListener: add, removeEventListener: remove }));
    Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: matchMedia });
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = subscribeToSharedMediaQuery('(pointer: coarse)', first);
    const stopSecond = subscribeToSharedMediaQuery('(pointer: coarse)', second);
    try {
      expect(matchMedia).toHaveBeenCalledTimes(1);
      expect(add).toHaveBeenCalledTimes(1);
      const emit = () => handlers.forEach((callback) => callback({ matches: true } as MediaQueryListEvent));
      emit();
      expect(first).toHaveBeenCalledTimes(1);
      expect(second).toHaveBeenCalledTimes(1);
      stopFirst();
      expect(remove).not.toHaveBeenCalled();
      emit();
      expect(first).toHaveBeenCalledTimes(1);
      expect(second).toHaveBeenCalledTimes(2);
      stopSecond();
      expect(remove).toHaveBeenCalledTimes(1);
      expect(handlers.size).toBe(0);
    } finally {
      stopFirst();
      stopSecond();
    }
  });
});
