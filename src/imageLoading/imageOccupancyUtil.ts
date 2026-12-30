/* This file groups queries against prepared image occupancy data.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assertNonNullable } from 'decent-portal';
import { isPositionInRect } from '@/game/rectUtil';
import ImageAsset from './types/ImageAsset';

/** Tests original bitmap coordinates for an asset prepared for picking. */
export function isImagePositionOccupied(imageAsset:ImageAsset, sourceX:number, sourceY:number):boolean {
  const { visibleSourceRect, occupancyGrid } = imageAsset;
  if (!visibleSourceRect) return false;
  assertNonNullable(occupancyGrid, 'Visible picking artwork must have an occupancy grid');
  if (!isPositionInRect(sourceX, sourceY, visibleSourceRect)) return false;

  const pixelX = Math.floor(sourceX - visibleSourceRect.x);
  const pixelY = Math.floor(sourceY - visibleSourceRect.y);
  const columnI = Math.floor(pixelX * occupancyGrid.columnCount / visibleSourceRect.width);
  const rowI = Math.floor(pixelY * occupancyGrid.rowCount / visibleSourceRect.height);
  const cellI = rowI * occupancyGrid.columnCount + columnI;
  // >>> 5 selects the 32-bit word (divide by 32); & 31 gives the bit offset (remainder).
  // Shift 1 to that offset and AND it with the word: a nonzero result means the bit is set.
  return (occupancyGrid.occupiedCells[cellI >>> 5] & (1 << (cellI & 31))) !== 0;
}