/* This module groups game screen initialization helpers that load the selected level and create initial runtime state.
  If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

import { assert } from 'decent-portal';

import { prepareLevelState } from '../levelPreparation';
import { loadLevelFromUrl } from "@/levelLoading";
import { ImageSet, updateImageSetForLevel } from '@/imageLoading';
import InitResults from '../types/InitResults';
import { DEFAULT_BOOK_URL, decodeBookSaveState, findBookImageUrls, loadAuthoredBookLevelUrls, loadBookFromUrl } from '@/book';
import BookState from '@/book/types/BookState';
import { getBookSaveState } from '@/persistence/bookSaveState';
import { urlToFilename } from '@/common/urlUtil';
import { getClozeImageCandidateUrls } from '@/game/imageUrlUtil';

type InitialBook = Pick<InitResults, 'bookState'|'bookUrl'|'bookLoadKind'>;

function _isCanonicalBookImageUrl(url:string):boolean {
  try {
    return getClozeImageCandidateUrls(urlToFilename(url)).includes(url);
  } catch {
    return false;
  }
}

async function _loadInitialBook(bookUrl:string):Promise<InitialBook> {
  const saved = await getBookSaveState(bookUrl).catch(error => {
    throw new Error(`Unable to read the book save for '${bookUrl}'.`, { cause:error });
  });
  if (saved.kind === 'found') {
    const bookState = decodeBookSaveState(saved.saveState);
    if (bookState && [...findBookImageUrls(bookState)].every(_isCanonicalBookImageUrl)) {
      bookState.levelUrls = await loadAuthoredBookLevelUrls(bookUrl, { cache:'no-store' });
      return { bookState, bookUrl, bookLoadKind:'restored' };
    }
  }
  return { bookState:await loadBookFromUrl(bookUrl), bookUrl,
    bookLoadKind:saved.kind === 'unsupportedVersion' ? 'unsupportedVersion' : 'fresh' };
}

function _chooseInitialLevelUrl(bookState:BookState):string {
  const { lastLevelUrl, levelUrls } = bookState;
  assert(bookState.levelUrls.length > 0);
  return lastLevelUrl !== null && levelUrls.includes(lastLevelUrl) ? lastLevelUrl : levelUrls[0];
}

/** Loads the initial level and prepares runtime state with the supplied session image store. */
export async function init(imageSet:ImageSet, onInitComplete:() => void, requestedLevelUrl?:string):Promise<InitResults> {
  const book = await _loadInitialBook(DEFAULT_BOOK_URL);
  const initialLevelUrl = requestedLevelUrl ?? _chooseInitialLevelUrl(book.bookState);
  if (requestedLevelUrl && !book.bookState.levelUrls.includes(requestedLevelUrl)) {
    book.bookState.levelUrls.push(requestedLevelUrl);
  }
  onInitComplete(); // Call this "early" so that the loading UI (curtains) can be displayed while rest of loading completes.
  const { level, errors } = await loadLevelFromUrl(initialLevelUrl);
  if (!level) {
    console.error(errors.describeErrors());
    throw new Error('Level could not be loaded due to errors. See console for details.');
  }
  await updateImageSetForLevel(level, imageSet);
  const missingBookImages = [...findBookImageUrls(book.bookState)].filter(url => !imageSet.findImage(url));
  await Promise.all(missingBookImages.map(url => imageSet.loadImage(url, true)));
  const prepared = await prepareLevelState(level, imageSet, initialLevelUrl);
  return { ...prepared, ...book };
}
