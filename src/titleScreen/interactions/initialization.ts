/* This file prepares the title screen's runtime artwork.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { ImageSet } from '@/imageLoading';
import { CASTLE_URL, CLOUD_URLS } from '../titleImageUrls';

export async function init():Promise<ImageSet> {
  const imageSet = new ImageSet();
  const results = await Promise.allSettled([CASTLE_URL, ...CLOUD_URLS].map(url => imageSet.loadImage(url)));
  const failure = results.find(result => result.status === 'rejected');
  if (failure) {
    imageSet.removeUnrequiredImages(new Set()); // Frees loaded images faster than garbage collection.
    throw failure.reason;
  }
  return imageSet;
}