import { afterEach, describe, expect, it, vi } from 'vitest';

import { createScratchCanvas, watchCachedCanvasContext } from '../canvasSurfaceUtil';

class FakeOffscreenCanvas {
  width:number;
  height:number;

  constructor(width:number, height:number) {
    this.width = width;
    this.height = height;
  }
}

describe('canvasSurfaceUtil', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('invalidates a current cached surface only on restoration, without reading pixels', () => {
    const canvas = Object.assign(new EventTarget(), { width:12, height:10 });
    const getImageData = vi.fn();
    const context = { canvas, getImageData } as unknown as OffscreenCanvasRenderingContext2D;
    const cache = new Map([['face', canvas]]);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    watchCachedCanvasContext(context, 'stair', 'face', () => cache.get('face') === canvas, () => cache.delete('face'));

    canvas.dispatchEvent(new Event('contextlost'));
    expect(cache.get('face')).toBe(canvas);
    canvas.dispatchEvent(new Event('contextrestored'));
    expect(cache.has('face')).toBe(false);
    expect(warn).toHaveBeenLastCalledWith('[cached canvas context]', expect.objectContaining({ invalidated:true }));

    const replacement = Object.assign(new EventTarget(), { width:12, height:10 });
    cache.set('face', replacement);
    canvas.dispatchEvent(new Event('contextrestored'));
    expect(cache.get('face')).toBe(replacement);
    expect(warn).toHaveBeenLastCalledWith('[cached canvas context]', expect.objectContaining({ invalidated:false }));
    expect(getImageData).not.toHaveBeenCalled();
  });

  describe('createScratchCanvas()', () => {
    it('asserts for non-finite dimensions before constructing OffscreenCanvas', () => {
      const offscreenCanvasSpy = vi.fn((width:number, height:number) => new FakeOffscreenCanvas(width, height));
      vi.stubGlobal('OffscreenCanvas', offscreenCanvasSpy);

      expect(() => createScratchCanvas(Number.NaN, 12)).toThrow('Assertion failed.');
      expect(offscreenCanvasSpy).not.toHaveBeenCalled();
    });

    it('rounds fractional dimensions before constructing OffscreenCanvas', () => {
      vi.stubGlobal('OffscreenCanvas', FakeOffscreenCanvas);

      const canvas = createScratchCanvas(12.4, 9.6) as FakeOffscreenCanvas;

      expect(canvas).toBeInstanceOf(FakeOffscreenCanvas);
      expect(canvas.width).toBe(12);
      expect(canvas.height).toBe(10);
    });
  });
});