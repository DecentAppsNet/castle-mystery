/* This file manages cleanup of saves and pending changes associated with an authored book.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { urlToFilename } from '@/common/urlUtil';
import { clearBookSaveState } from '@/persistence/bookSaveState';
import { clearLevelChanges } from '@/persistence/levelChangeQueue';
import { clearLevelSaveState } from '@/persistence/levelSaveState';
import { loadAuthoredBookLevelUrls } from './bookContentUtil';
import { clearLastLevelUrl } from '@/persistence/lastLevel';

async function _loadLevelFilenames(bookUrl:string):Promise<Set<string>> {
  try {
    const levelUrls = await loadAuthoredBookLevelUrls(bookUrl);
    return new Set(levelUrls.map(urlToFilename));
  } catch (error) {
    console.error(`Unable to read the authored level list for book "${bookUrl}".`, error);
    return new Set();
  }
}

async function _attemptDelete(clear:(key:string) => Promise<void>, recordType:string, key:string):Promise<void> {
  try {
    await clear(key);
  } catch (error) {
    console.error(`Unable to clear ${recordType} for "${key}".`, error);
  }
}

export async function clearBookAssociatedSaveState(bookUrl:string):Promise<void> {
  const levelFilenames = await _loadLevelFilenames(bookUrl);
  await _attemptDelete(clearBookSaveState, 'book save', bookUrl);
  try { await clearLastLevelUrl(); } catch(error) { console.error(`Unable to clear last level URL.`, error); }
  for (const levelFilename of levelFilenames) {
    await _attemptDelete(clearLevelSaveState, 'level save', levelFilename);
    await _attemptDelete(clearLevelChanges, 'pending level changes', levelFilename);
  }
}