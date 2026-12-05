import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import bookText from './fixtures/book-save-reset.md?raw';

const { pathStoreMock } = await vi.hoisted(() => import('@/persistence/__tests__/pathStoreMock'));
vi.mock('@/persistence/pathStore', () => pathStoreMock);

const bookUrl = '/levels/collection/book.md';
const bookKey = '/bookSaves/%2Flevels%2Fcollection%2Fbook.md.json';
const lastLevelKey = '/lastLevel.txt';
const firstLevelKey = '/levelSaves/$first.md.json';
const levelKeys = [
  firstLevelKey, '/levelChanges/first.md.json', '/levelSaves/$second.md.json', '/levelChanges/second.md.json'
];
const unrelatedKeys = [
  '/bookSaves/%2Fother%2Fbook.md.json', '/levelSaves/$unlisted.md.json', '/levelChanges/unlisted.md.json'
];
const storedPayload = 'not a parsed payload';

function _expectRemainingRecords(keys:string[]):void {
  expect({ ...pathStoreMock.values }).toEqual(Object.fromEntries(keys.map(key => [key, storedPayload])));
}

describe('clearBookAssociatedSaveState()', () => {
  let clearBookAssociatedSaveState:typeof import('@/book').clearBookAssociatedSaveState;
  let popLevelChanges:typeof import('@/persistence/levelChangeQueue').popLevelChanges;

  beforeEach(async () => {
    vi.resetModules();
    pathStoreMock.reset();
    for (const key of [bookKey, ...levelKeys, ...unrelatedKeys]) pathStoreMock.values[key] = storedPayload;
    pathStoreMock.values[lastLevelKey] = '/shared/second.md';
    const queue = await import('@/persistence/levelChangeQueue');
    await queue.initLevelChanges();
    popLevelChanges = queue.popLevelChanges;
    ({ clearBookAssociatedSaveState } = await import('@/book'));
    vi.stubGlobal('window', { location:{ pathname:'/' } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('clears the book, last level, and authored level records while preserving unrelated records', async () => {
    vi.stubGlobal('fetch', async (url:string) => url === bookUrl
      ? new Response(bookText) : new Response(null, { status:404 }));

    await clearBookAssociatedSaveState(bookUrl);

    _expectRemainingRecords(unrelatedKeys);
    await expect(popLevelChanges('first.md')).resolves.toEqual([]);
  });

  it('clears the book save and last level but preserves level records if the list is unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status:404 })));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(clearBookAssociatedSaveState(bookUrl)).resolves.toBeUndefined();

    _expectRemainingRecords([...levelKeys, ...unrelatedKeys]);
  });

  it('clears the other eligible records when deleting a level save fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(bookText)));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const deleteByKey = pathStoreMock.deleteByKey.getMockImplementation();
    pathStoreMock.deleteByKey.mockImplementation(async key => {
      if (key === firstLevelKey) throw new Error('Level save deletion failed');
      await deleteByKey?.(key);
    });

    await expect(clearBookAssociatedSaveState(bookUrl)).resolves.toBeUndefined();

    _expectRemainingRecords([firstLevelKey, ...unrelatedKeys]);
  });
});