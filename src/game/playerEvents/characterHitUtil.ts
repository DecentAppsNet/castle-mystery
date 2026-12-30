/* This file groups pointer geometry for visually resolved character artwork.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { fitHeadImage, invertBodyTransform, transformBodyPoint } from '../characterBody';
import ResolvedBodyPart from '../characterBody/types/ResolvedBodyPart';
import { ImageSet, isImagePositionOccupied } from '@/imageLoading';
import { createRect, isPositionInRect, mapDestinationToSource } from '../rectUtil';
import Point from '../types/Point';

export function isCharacterPositionOccupied(parts:readonly ResolvedBodyPart[], canvasPoint:Point,
    imageSet:ImageSet):boolean {
  const isRasterBody = parts.some(({ part }) => part.kind === 'torso' && part.imageUrl !== null);
  for (const { part, transform } of parts) {
    if (part.kind === 'nearHand' || part.kind === 'farHand') continue;

    const [localX, localY] = transformBodyPoint(invertBodyTransform(transform), canvasPoint);
    const partRect = createRect(0, 0, part.width, part.height);
    const asset = part.imageUrl ? imageSet.findImage(part.imageUrl) : null;
    const destination = asset && part.kind === 'head'
      ? fitHeadImage(part, asset.image.width, asset.image.height, isRasterBody) : partRect;

    if (!asset || !destination) {
      if (isPositionInRect(localX, localY, partRect)) return true;
      continue;
    }
    const source = createRect(0, 0, asset.image.width, asset.image.height);
    const sourcePoint = mapDestinationToSource(localX, localY, destination, source);
    if (sourcePoint && isImagePositionOccupied(asset, ...sourcePoint)) return true;
  }
  return false;
}