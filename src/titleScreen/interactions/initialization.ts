/* This file prepares the title screen's initial data.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { ImageSet } from '@/imageLoading';
import { DEFAULT_BOOK_URL } from '@/book';
import { getBookSaveState } from '@/persistence/bookSaveState';
import { CASTLE_URL, CLOUD_URLS, FREDERICK_HEAD_URL, FURIA_FLYING_URL, FURIA_PERCHING_URL } from '../titleImageUrls';
import type TitleInitResult from '../types/TitleInitResult';

async function _loadVersionLabel():Promise<string|null> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}app-metadata.json?cb=${Date.now()}`, { cache:'no-cache' });
    if (!response.ok) return null;
    const metadata = await response.json();
    const version:unknown = metadata?.version;
    if (typeof version !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) return null;
    const [major, minor] = version.split('.');
    return `v${version}${major !== '0' ? '' : minor === '0' ? ' alpha' : ' beta'}`;
  } catch {
    return null;
  }
}

export async function init(onVersionLabel:(label:string|null) => void):Promise<TitleInitResult> {
  void _loadVersionLabel().then(onVersionLabel);
  const imageSet = new ImageSet();
  const [results, bookSaveKind] = await Promise.all([
    Promise.allSettled([CASTLE_URL, ...CLOUD_URLS, FREDERICK_HEAD_URL, FURIA_FLYING_URL, FURIA_PERCHING_URL]
      .map(url => imageSet.loadImage(url))),
    getBookSaveState(DEFAULT_BOOK_URL).then(result => result.kind).catch(error => {
      console.error('Unable to read the book save for the title menu.', error);
      return 'unavailable' as const;
    })
  ]);
  const failure = results.find(result => result.status === 'rejected');
  if (failure) {
    imageSet.removeUnrequiredImages(new Set()); // Frees loaded images faster than garbage collection.
    throw failure.reason;
  }
  return { imageSet, isBookSaveStateAvailable:bookSaveKind === 'found', shouldConfirmNewGame:bookSaveKind !== 'missing' };
}