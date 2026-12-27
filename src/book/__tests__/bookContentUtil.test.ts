import { afterEach, describe, expect, it, vi } from 'vitest';
import bookText from './fixtures/book.md?raw';
import bookResetText from './fixtures/book-save-reset.md?raw';
import supplementalBookText from './fixtures/book-supplemental.md?raw';
import { addLevelChapterToBook, loadAuthoredBookLevelUrls, loadBookFromText, loadBookFromUrl,
  resetLevelChapterInBook } from '../bookContentUtil';
import { decodeBookSaveState, encodeBookSaveState } from '../codec';
import { loadValidLevelForTest } from '@/levelLoading/__tests__/testLevelUtil';
import levelText from '@/game/__tests__/fixtures/save-state.md?raw';
import { pushLevelChanges } from '@/persistence/levelChangeQueue';

vi.mock('@/persistence/levelChangeQueue', () => ({ pushLevelChanges:vi.fn() }));

const enqueue = vi.mocked(pushLevelChanges);
const reportStorageError = vi.fn();

afterEach(() => {
  vi.unstubAllGlobals();
  enqueue.mockReset();
  reportStorageError.mockClear();
});

describe('bookContentUtil', () => {
  it('creates out-of-order chapters with identical titles and deduplicates revisits by URL', () => {
    const book = loadBookFromText(bookText);
    const level = loadValidLevelForTest(levelText);
    const [firstUrl, secondUrl] = book.levelUrls;
    addLevelChapterToBook(book, level, secondUrl, reportStorageError);
    addLevelChapterToBook(book, level, firstUrl, reportStorageError);
    const pageNo = book.pageNo;
    const pageCount = book.pages.length;
    const pieceCount = book.pieceStack.length;
    addLevelChapterToBook(book, { ...level, title:'Changed title' }, secondUrl, reportStorageError);

    expect(book.pages.filter(page => page.kind === 'chapterStart')).toMatchObject([
      { chapterNo:1, title:level.title, levelUrl:secondUrl },
      { chapterNo:2, title:level.title, levelUrl:firstUrl }
    ]);
    expect(book.pages).toHaveLength(pageCount);
    expect(book.pieceStack).toHaveLength(pieceCount);
    expect(book.pageNo).toBe(pageNo);
    expect(book.pages.find(page => page.kind === 'conclusion')).toMatchObject({ levelUrl:secondUrl });
    expect(book.pages.at(-1)).toMatchObject({ kind:'chapterEnd', levelUrl:firstUrl });
    expect(enqueue).not.toHaveBeenCalled();
  });

  it('publishes world completion once per chapter with no required conclusions', async () => {
    const book = loadBookFromText(bookText);
    const level = loadValidLevelForTest(levelText);
    const optionalOnly = { ...level, conclusions:level.conclusions.map(conclusion => ({ ...conclusion, isOptional:true })) };
    enqueue.mockResolvedValue(undefined);
    await addLevelChapterToBook(book, optionalOnly, '/levels/optional.md', reportStorageError);
    await addLevelChapterToBook(book, optionalOnly, '/levels/optional.md', reportStorageError);
    await addLevelChapterToBook(book, { ...level, conclusions:[] }, '/levels/empty.md', reportStorageError);

    expect(enqueue.mock.calls).toEqual([
      ['optional.md', [{ kind:'setLevelComplete' }]], ['empty.md', [{ kind:'setLevelComplete' }]]
    ]);
    expect(optionalOnly.conclusions.every(conclusion => !conclusion.isComplete)).toBe(true);
  });

  it('replaces a chapter in place and shifts later pieces without resetting them', async () => {
    const book = loadBookFromText(bookText);
    const level = loadValidLevelForTest(levelText);
    const [firstUrl, secondUrl] = book.levelUrls;
    await addLevelChapterToBook(book, level, firstUrl, reportStorageError);
    const laterStartI = book.pages.length;
    await addLevelChapterToBook(book, loadValidLevelForTest(levelText), secondUrl, reportStorageError);
    const laterPages = book.pages.slice(laterStartI);
    book.pieceStack.push({ kind:'note', pageI:2, styleNo:0, text:'Discard', xPercent:40, yPercent:40 },
      { kind:'note', pageI:laterStartI, styleNo:0, text:'Keep', xPercent:40, yPercent:40 });
    const laterPieces = book.pieceStack.filter(piece => piece.pageI >= laterStartI);
    enqueue.mockResolvedValue(undefined);

    await resetLevelChapterInBook(book, { ...level, title:'Rebuilt', conclusions:[] }, firstUrl, reportStorageError);

    expect(book.pageNo).toBe(3);
    expect(book.pages[3]).toMatchObject({ kind:'chapterStart', chapterNo:1, levelUrl:firstUrl, title:'Rebuilt' });
    const rebuiltEndI = 6;
    expect(book.pages.slice(rebuiltEndI)).toEqual(laterPages);
    expect(book.pieceStack).toEqual(laterPieces.map(piece => ({ ...piece, pageI:piece.pageI + rebuiltEndI - laterStartI })));
    expect(enqueue).toHaveBeenCalledWith(firstUrl, [{ kind:'setLevelComplete' }]);
  });
  it('loads authored metadata and preserves level order without creating chapters', () => {
    const book = loadBookFromText(bookText);
    expect(book.pages).toHaveLength(2);
    expect(book.pages[1]).toMatchObject({ kind:'bookStart', title:'Frederick and the Freemasons', subtitle:null, author:'Erik Hermansen' });
    expect(book.levelUrls).toEqual(['01_birth_of_constantine.md', '02_house_of_rocks.md',
      '03_black_brick.md', '04_inefficient_court.md', '05_fledgling_fraternity.md']);
    expect(book.pieceStack).toEqual([]);
  });

  it('defaults a missing author', () => {
    expect(loadBookFromText(bookText.replace('* author=Erik Hermansen', '')).pages[1])
      .toMatchObject({ author:'Unknown Author' });
  });

  it('parses an authored subtitle and escaped line breaks', () => {
    expect(loadBookFromText(bookText.replace('* author=Erik Hermansen', '* subtitle=First\\nSecond')).pages[1])
      .toMatchObject({ subtitle:'First\nSecond' });
  });

  it('rejects a missing title or missing levels', () => {
    expect(() => loadBookFromText(bookText.replace('* title=Frederick and the Freemasons', ''))).toThrow('title');
    expect(() => loadBookFromText(bookText.slice(0, bookText.indexOf('# levels')))).toThrow('level URLs');
  });

  it('rejects duplicate metadata', () => {
    expect(() => loadBookFromText(bookText.replace('* author=Erik Hermansen', '* title=Another'))).toThrow('duplicate');
  });

  it('validates authored front-matter references when loading a book', () => {
    const text = supplementalBookText.replace('empty ENTRY |', 'unknown |');
    expect(() => loadBookFromText(text)).toThrow("Unknown book content reference 'unknown'");
  });

  it('loads repeated empty entries before the first playable chapter and preserves them on restore', async () => {
    vi.stubGlobal('window', { location:{ pathname:'/' } });
    const text = supplementalBookText.replace(' | "a FOREWORD"', '');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(text)));
    const book = await loadBookFromUrl('/levels/book.md');

    expect(book.pages.map(page => page.kind)).toEqual(['blank', 'bookStart', 'blank', 'chapterStart', 'blank', 'chapterStart']);
    const openers = book.pages.filter(page => page.kind === 'chapterStart');
    expect(openers).toHaveLength(2);
    expect(openers[0]).toMatchObject({ chapterNo:0, levelUrl:null, title:'Empty Entry', description:'' });
    expect(openers[1]).toEqual(openers[0]);

    const level = loadValidLevelForTest(levelText);
    await addLevelChapterToBook(book, level, book.levelUrls[0], reportStorageError);
    expect(book.pageNo).toBe(openers.length * 2 + 3);
    expect(book.pages[book.pageNo - 1]).toMatchObject({ kind:'blank', chapterNo:0, headingText:'' });
    expect(book.pages[book.pageNo]).toMatchObject({ kind:'chapterStart', chapterNo:1, levelUrl:'/levels/chapter.md' });

    const save = encodeBookSaveState(book);
    const restored = decodeBookSaveState(save);
    expect(restored).not.toBeNull();
    expect(encodeBookSaveState(restored!)).toEqual(save);
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('fetches the book and resolves relative level URLs against its directory', async () => {
    vi.stubGlobal('window', { location:{ pathname:'/' } });
    const fetchMock = vi.fn().mockResolvedValue(new Response(bookText));
    vi.stubGlobal('fetch', fetchMock);
    const book = await loadBookFromUrl('/levels/book.md');
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(book.levelUrls[0]).toBe('/levels/01_birth_of_constantine.md');
  });

  it('resolves the authored list without requiring general metadata', async () => {
    vi.stubGlobal('window', { location:{ pathname:'/' } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(bookResetText)));

    await expect(loadAuthoredBookLevelUrls('/levels/collection/book.md')).resolves.toEqual([
      '/levels/collection/chapters/first.md', '/shared/second.md?edition=1#chapter', '/alternate/first.md'
    ]);
  });

  it('resolves the authored level list without validating front matter', async () => {
    vi.stubGlobal('window', { location:{ pathname:'/' } });
    const text = supplementalBookText.replace('empty ENTRY |', 'unknown |');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(text)));

    await expect(loadAuthoredBookLevelUrls('/levels/book.md')).resolves.toEqual(['/levels/chapter.md']);
  });

  it('rejects unsuccessful HTTP responses', async () => {
    vi.stubGlobal('window', { location:{ pathname:'/' } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status:404 })));
    await expect(loadBookFromUrl('/levels/book.md')).rejects.toThrow('HTTP 404');
  });

  it('rejects distinct level URLs with the same persistence filename', async () => {
    vi.stubGlobal('window', { location:{ pathname:'/' } });
    const text = bookText.replace('02_house_of_rocks.md', 'tower/01_birth_of_constantine.md');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(text)));

    await expect(loadBookFromUrl('/levels/book.md')).rejects.toThrow(
      "Level URLs '/levels/01_birth_of_constantine.md' and '/levels/tower/01_birth_of_constantine.md' share the filename '01_birth_of_constantine.md'."
    );
  });

  it('does not report a collision when entries resolve to the same URL', async () => {
    vi.stubGlobal('window', { location:{ pathname:'/' } });
    const text = bookText.replace('02_house_of_rocks.md', '/levels/01_birth_of_constantine.md');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(text)));

    const book = await loadBookFromUrl('/levels/book.md');
    expect(book.levelUrls.slice(0, 2)).toEqual(['/levels/01_birth_of_constantine.md', '/levels/01_birth_of_constantine.md']);
  });
});