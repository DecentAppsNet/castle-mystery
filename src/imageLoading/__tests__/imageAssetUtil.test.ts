import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubOffscreenCanvas } from '@/game/test/stubOffscreenCanvas';
import { createImageAsset } from '../imageAssetUtil';

function _stubImageReadback(readPixels:(() => Uint8ClampedArray)|null) {
  vi.stubGlobal('OffscreenCanvas', class {
    getContext() {
      if (!readPixels) return null;
      return {
        drawImage() {},
        getImageData:() => ({ data:readPixels() })
      };
    }
  });
}

describe('imageAssetUtil', () => {
  beforeEach(() => {
    stubOffscreenCanvas();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('createImageAsset()', () => {
    it('retains the original image and punch mask identities', () => {
      const image = { width:2, height:1 } as ImageBitmap;
      const punchMaskImage = { width:2, height:1 } as ImageBitmap;

      const asset = createImageAsset(image, punchMaskImage);

      expect(asset.image).toBe(image);
      expect(asset.punchMaskImage).toBe(punchMaskImage);
    });

    it('leaves the punch mask absent when none is supplied', () => {
      const asset = createImageAsset({ width:1, height:1 } as ImageBitmap);

      expect(asset.punchMaskImage).toBeNull();
    });

    it('calculates bounds in original image coordinates using the real pixel scan', () => {
      const data = new Uint8ClampedArray(4 * 3 * 4);
      data[(1 * 4 + 1) * 4 + 3] = 15;
      data[(1 * 4 + 2) * 4 + 3] = 16;
      data[(2 * 4 + 3) * 4 + 3] = 255;
      _stubImageReadback(() => data);

      const asset = createImageAsset({ width:4, height:3 } as ImageBitmap);

      expect(asset.visibleSourceRect).toEqual({ x:2, y:1, width:2, height:2 });
      expect(asset.occupancyGrid).toBeNull();
    });

    it('packs a small padded image in visible-source order from one readback', () => {
      const data = new Uint8ClampedArray(5 * 4 * 4);
      data[(1 * 5 + 2) * 4 + 3] = 16;
      data[(1 * 5 + 3) * 4 + 3] = 15;
      data[(2 * 5 + 3) * 4 + 3] = 255;
      const readPixels = vi.fn(() => data);
      _stubImageReadback(readPixels);

      const asset = createImageAsset({ width:5, height:4 } as ImageBitmap, null, true);

      expect(asset.visibleSourceRect).toEqual({ x:2, y:1, width:2, height:2 });
      expect(asset.occupancyGrid).toEqual({ columnCount:2, rowCount:2, occupiedCells:new Uint32Array([0b1001]) });
      expect(readPixels).toHaveBeenCalledOnce();
    });

    it('caps columns independently and packs pixels on both sides of an uneven cell boundary', () => {
      const width = 1025;
      const data = new Uint8ClampedArray(width * 2 * 4);
      data[3] = 255;
      data[495 * 4 + 3] = 15;
      data[512 * 4 + 3] = 16;
      data[513 * 4 + 3] = 16;
      data[data.length - 1] = 255;
      _stubImageReadback(() => data);

      const asset = createImageAsset({ width, height:2 } as ImageBitmap, null, true);

      expect(asset.occupancyGrid).toEqual({ columnCount:64, rowCount:2,
        occupiedCells:new Uint32Array([0x80000001, 1, 0, 0x80000000]) });
    });

    it('caps rows independently and preserves the uneven vertical cell boundaries', () => {
      const width = 2;
      const height = 67;
      const data = new Uint8ClampedArray(width * height * 4);
      data[3] = 255;
      data[(33 * width + 1) * 4 + 3] = 16;
      data[(34 * width) * 4 + 3] = 16;
      data[data.length - 1] = 255;
      _stubImageReadback(() => data);

      const asset = createImageAsset({ width, height } as ImageBitmap, null, true);

      expect(asset.occupancyGrid).toEqual({ columnCount:2, rowCount:64,
        occupiedCells:new Uint32Array([1, 0x80000000, 1, 0x80000000]) });
    });

    it('uses at most 512 bytes and retains the last bit of the largest grid', () => {
      const data = new Uint8ClampedArray(65 * 67 * 4);
      data[3] = 255;
      data[data.length - 1] = 255;
      _stubImageReadback(() => data);

      const asset = createImageAsset({ width:65, height:67 } as ImageBitmap, null, true);

      const expectedCells = new Uint32Array(128);
      expectedCells[0] = 1;
      expectedCells[127] = 0x80000000;
      expect(asset.occupancyGrid).toEqual({ columnCount:64, rowCount:64, occupiedCells:expectedCells });
      expect(asset.occupancyGrid?.occupiedCells.byteLength).toBe(512);
    });

    it('records null bounds and occupancy for a successfully analyzed transparent image', () => {
      const asset = createImageAsset({ width:2, height:3 } as ImageBitmap, null, true);

      expect(asset.visibleSourceRect).toBeNull();
      expect(asset.occupancyGrid).toBeNull();
    });

    it('rejects a missing readback context rather than treating the image as transparent', () => {
      _stubImageReadback(null);

      expect(() => createImageAsset({ width:1, height:1 } as ImageBitmap))
        .toThrow('Could not create scratch canvas 2D context');
    });

    it('propagates readback failure rather than treating the image as transparent', () => {
      const failure = new Error('Pixel readback failed');
      _stubImageReadback(() => { throw failure; });

      expect(() => createImageAsset({ width:1, height:1 } as ImageBitmap)).toThrow(failure);
    });
  });
});