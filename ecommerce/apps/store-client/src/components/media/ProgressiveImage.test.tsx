import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProgressiveImage } from './ProgressiveImage';

const mockTouchMatchMedia = (): void => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(hover: none)' || query === '(pointer: coarse)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }))
  });
};

describe('ProgressiveImage', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia
    });
  });

  it('uses opacity-only loading on touch devices for cheaper image reveal', () => {
    mockTouchMatchMedia();

    render(<ProgressiveImage src="https://example.com/product.jpg" alt="Gallery product" />);

    const image = screen.getByAltText('Gallery product');

    expect(image).toHaveClass('transition-opacity');
    expect(image).toHaveClass('opacity-0');
    expect(image).not.toHaveClass('blur-xl');

    fireEvent.load(image);

    expect(image).toHaveClass('opacity-100');
    expect(image).not.toHaveClass('blur-0');
  });

  it('reveals cached images and resets the loading state when the source changes', () => {
    mockTouchMatchMedia();
    const complete = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    const naturalWidth = vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(800);
    try {
      const { rerender } = render(<ProgressiveImage src="https://example.com/first.jpg" alt="Product" />);
      const image = screen.getByAltText('Product');
      expect(image).toHaveClass('opacity-100');
      complete.mockReturnValue(false);
      naturalWidth.mockReturnValue(0);
      rerender(<ProgressiveImage src="https://example.com/second.jpg" alt="Product" />);
      expect(image).toHaveClass('opacity-0');
      fireEvent.load(image);
      expect(image).toHaveClass('opacity-100');
    } finally {
      complete.mockRestore();
      naturalWidth.mockRestore();
    }
  });

  it('sets fetchpriority imperatively without passing an unknown React prop', () => {
    render(<ProgressiveImage src="https://example.com/hero.jpg" alt="Hero product" fetchPriority="high" />);

    expect(screen.getByAltText('Hero product')).toHaveAttribute('fetchpriority', 'high');
  });
});
