import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import bookText from './fixtures/book-save-reset.md?raw';

const { pathStoreMock } = await vi.hoisted(() => import('@/persistence/__tests__/pathStoreMock'));
vi.mock('@/persistence/pathStore', () => pathStoreMock);

const bookUrl = '/levels/collection/book.md';
const [bookKey, firstLevelKey, firstQueueKey, secondLevelKey, secondQueueKey] = [
  '/bookSaves/%2Flevels%2Fcollection%2Fbook.md.json',
  '/levelSaves/$first.md.json', '/levelChanges/first.md.json',
  '/levelSaves/$second.md.json', '/levelChanges/second.md.json'
];
const authoredKeys = [bookKey, firstLevelKey, firstQueueKey, secondLevelKey, secondQueueKey];
const unrelatedKeys = [
  '/bookSaves/%2Fother%2Fbook.md.json', '/levelSaves/$unlisted.md.json', '/levelChanges/unlisted.md.json'
];

describe('clearBookAssociatedSaveState()', () => {
  let clearBookAssociatedSaveState:typeof import('@/book').clearBookAssociatedSaveState;
  let popLevelChanges:typeof import('@/persistence/levelChangeQueue').popLevelChanges;

  beforeEach(async () => {
    vi.resetModules();
    pathStoreMock.reset();
    for (const key of [...authoredKeys, ...unrelatedKeys]) pathStoreMock.values[key] = 'not a parsed payload';
    const queue = await import('@/persistence/levelChangeQueue');
    await queue.initLevelChanges();
    popLevelChanges = queue.popLevelChanges;
    ({ clearBookAssociatedSaveState } = await import('@/book'));
    pathStoreMock.getAllKeysAtPath.mockClear();
    vi.stubGlobal('window', { location:{ pathname:'/' } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('uses only the authored list and deletes each distinct persistence key in order', async () => {
    const fetchBook = vi.fn().mockResolvedValue(new Response(bookText));
    vi.stubGlobal('fetch', fetchBook);

    await clearBookAssociatedSaveState(bookUrl);

    expect(fetchBook).toHaveBeenCalledExactlyOnceWith(bookUrl);
    expect(fetchBook).toHaveBeenCalledBefore(pathStoreMock.deleteByKey);
    expect(pathStoreMock.deleteByKey.mock.calls).toEqual(authoredKeys.map(key => [key]));
    expect(Object.keys(pathStoreMock.values)).toEqual(unrelatedKeys);
    await expect(popLevelChanges('first.md')).resolves.toEqual([]);
    expect(pathStoreMock.getText).not.toHaveBeenCalled();
    expect(pathStoreMock.getAllKeysAtPath).not.toHaveBeenCalled();
  });

  it('logs a list load failure and clears only the book save', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status:404 })));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(clearBookAssociatedSaveState(bookUrl)).resolves.toBeUndefined();

    expect(pathStoreMock.deleteByKey).toHaveBeenCalledExactlyOnceWith(bookKey);
    expect(Object.keys(pathStoreMock.values)).toEqual([...authoredKeys.slice(1), ...unrelatedKeys]);
    expect(log).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(bookUrl), expect.any(Error));
  });

  it('logs each failed deletion and continues with the remaining records', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(bookText)));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const bookError = new Error('Book deletion failed');
    const levelError = new Error('Level deletion failed');
    const queueError = new Error('Queue deletion failed');
    pathStoreMock.deleteByKey.mockRejectedValueOnce(bookError).mockRejectedValueOnce(levelError)
      .mockRejectedValueOnce(queueError);

    await expect(clearBookAssociatedSaveState(bookUrl)).resolves.toBeUndefined();

    expect(pathStoreMock.deleteByKey.mock.calls).toEqual(authoredKeys.map(key => [key]));
    expect(Object.keys(pathStoreMock.values)).toEqual([bookKey, firstLevelKey, firstQueueKey, ...unrelatedKeys]);
    expect(log.mock.calls).toEqual([
      [expect.stringContaining(`book save for "${bookUrl}"`), bookError],
      [expect.stringContaining('level save for "first.md"'), levelError],
      [expect.stringContaining('pending level changes for "first.md"'), queueError]
    ]);
  });
});