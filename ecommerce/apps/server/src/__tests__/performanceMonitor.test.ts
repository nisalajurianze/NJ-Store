import { EventEmitter } from 'node:events';
import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../utils/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn() }
}));

import { logger } from '../utils/logger.js';
import { getLatencyPercentiles, performanceMonitor } from '../middleware/performanceMonitor.js';

describe('performanceMonitor', () => {
  it('logs summaries every 100 completions even after the sample window is full', () => {
    const next = vi.fn();
    const req = { method: 'GET', originalUrl: '/api/products' } as Request;
    for (let index = 0; index < 1101; index += 1) {
      const res = Object.assign(new EventEmitter(), { statusCode: 200 });
      performanceMonitor(req, res as unknown as Response, next);
      res.emit('finish');
    }
    expect(next).toHaveBeenCalledTimes(1101);
    expect(logger.info).toHaveBeenCalledTimes(11);
    expect(getLatencyPercentiles().sampleCount).toBe(1000);
  });
});
