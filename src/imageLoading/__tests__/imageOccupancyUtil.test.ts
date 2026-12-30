import { describe, expect, it } from 'vitest';
import { createImageOccupancyGrid } from '../imageBoundsUtil';
import { isImagePositionOccupied } from '../imageOccupancyUtil';
import ImageAsset from '../types/ImageAsset';

describe('isImagePositionOccupied()', () => {
  it('uses the original bitmap origin and excludes the right and bottom edges', () => {
    const asset:ImageAsset = {
      image:{ width:8, height:9 } as ImageBitmap, punchMaskImage:null,
      visibleSourceRect:{ x:2, y:3, width:2, height:2 },
      occupancyGrid:{ columnCount:2, rowCount:2, occupiedCells:new Uint32Array([0b1001]) }
    };

    expect(isImagePositionOccupied(asset, 2, 3)).toBe(true);
    expect(isImagePositionOccupied(asset, 3, 3)).toBe(false);
    expect(isImagePositionOccupied(asset, 3.99, 4.99)).toBe(true);
    expect(isImagePositionOccupied(asset, 1.99, 3)).toBe(false);
    expect(isImagePositionOccupied(asset, 2, 2.99)).toBe(false);
    expect(isImagePositionOccupied(asset, 4, 4)).toBe(false);
    expect(isImagePositionOccupied(asset, 3, 5)).toBe(false);
  });

  it('agrees with occupancy construction across an uneven word boundary', () => {
    const width = 1025;
    const data = new Uint8ClampedArray(width * 4);
    data[3] = 255;
    data[512 * 4 + 3] = 16;
    data[data.length - 1] = 255;
    const visibleSourceRect = { x:0, y:0, width, height:1 };
    const asset:ImageAsset = {
      image:{ width, height:1 } as ImageBitmap, punchMaskImage:null, visibleSourceRect,
      occupancyGrid:createImageOccupancyGrid(data, width, visibleSourceRect)
    };

    expect(isImagePositionOccupied(asset, 496.99, 0)).toBe(false);
    expect(isImagePositionOccupied(asset, 497, 0)).toBe(true);
    expect(isImagePositionOccupied(asset, 512.99, 0)).toBe(true);
    expect(isImagePositionOccupied(asset, 513, 0)).toBe(false);
    expect(isImagePositionOccupied(asset, 1024.99, 0)).toBe(true);
    expect(isImagePositionOccupied(asset, 1025, 0)).toBe(false);
  });

  it('misses transparent artwork and rejects visible picking artwork without a grid', () => {
    const asset:ImageAsset = {
      image:{ width:2, height:2 } as ImageBitmap, punchMaskImage:null,
      visibleSourceRect:null, occupancyGrid:null
    };

    expect(isImagePositionOccupied(asset, 0, 0)).toBe(false);
    expect(() => isImagePositionOccupied({ ...asset, visibleSourceRect:{ x:0, y:0, width:2, height:2 } }, 0, 0))
      .toThrow('Visible picking artwork must have an occupancy grid');
  });
});