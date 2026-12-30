/* This file groups visibility analysis of image pixels.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import Rect from '@/game/types/Rect';
import { assert } from 'decent-portal';
import ImageOccupancyGrid from './types/ImageOccupancyGrid';

const IMAGE_ALPHA_THRESHOLD = 16;
const MAX_OCCUPANCY_AXIS_CELLS = 64;

export function findVisibleImageSourceRect(data:Uint8ClampedArray, width:number, height:number,
    clipRect:Rect = { x:0, y:0, width, height }):Rect|null {
  assert(Number.isInteger(clipRect.x) && Number.isInteger(clipRect.y) &&
    Number.isInteger(clipRect.width) && Number.isInteger(clipRect.height));
  assert(clipRect.x >= 0 && clipRect.y >= 0 && clipRect.width >= 0 && clipRect.height >= 0 &&
    clipRect.x + clipRect.width <= width && clipRect.y + clipRect.height <= height);
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  // Include every pixel meeting the existing visibility threshold.
  for (let pixelY = clipRect.y; pixelY < clipRect.y + clipRect.height; ++pixelY) {
    for (let pixelX = clipRect.x; pixelX < clipRect.x + clipRect.width; ++pixelX) {
      const alpha = data[(pixelY * width + pixelX) * 4 + 3];
      if (alpha < IMAGE_ALPHA_THRESHOLD) continue;
      minX = Math.min(minX, pixelX);
      minY = Math.min(minY, pixelY);
      maxX = Math.max(maxX, pixelX);
      maxY = Math.max(maxY, pixelY);
    }
  }

  // Inclusive pixel extents preserve the final row and column of visible content.
  if (maxX < minX || maxY < minY) return null;
  return { x:minX, y:minY, width:maxX - minX + 1, height:maxY - minY + 1 };
}

export function createImageOccupancyGrid(data:Uint8ClampedArray, bitmapWidth:number,
    visibleSourceRect:Rect):ImageOccupancyGrid {
  // Size the grid to the visible bounds, cap each axis, and reserve one bit per cell.
  const { x, y, width, height } = visibleSourceRect;
  const columnCount = Math.min(MAX_OCCUPANCY_AXIS_CELLS, width);
  const rowCount = Math.min(MAX_OCCUPANCY_AXIS_CELLS, height);
  const occupiedCells = new Uint32Array(Math.ceil(columnCount * rowCount / 32));

  // Visit cells in row order. Round shared edges up so each source pixel belongs to exactly one cell.
  for (let rowI = 0; rowI < rowCount; ++rowI) {
    const startY = y + Math.ceil(rowI * height / rowCount);
    const endY = y + Math.ceil((rowI + 1) * height / rowCount);
    nextCell:
    for (let columnI = 0; columnI < columnCount; ++columnI) {
      const startX = x + Math.ceil(columnI * width / columnCount);
      const endX = x + Math.ceil((columnI + 1) * width / columnCount);

      // Scan this cell in the original bitmap and stop at its first visible pixel.
      for (let pixelY = startY; pixelY < endY; ++pixelY) {
        for (let pixelX = startX; pixelX < endX; ++pixelX) {
          if (data[(pixelY * bitmapWidth + pixelX) * 4 + 3] < IMAGE_ALPHA_THRESHOLD) continue;
          const cellI = rowI * columnCount + columnI;
          // >>> 5 gives the 32-bit word index (divide by 32, rounding down).
          // & 31 gives the bit offset (remainder); shift a 1 there and OR it in without clearing other bits.
          occupiedCells[cellI >>> 5] |= 1 << (cellI & 31);
          continue nextCell;
        }
      }
    }
  }
  return { columnCount, rowCount, occupiedCells };
}