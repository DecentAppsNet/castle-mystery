import { describe, expect, it } from 'vitest';
import { createDefaultBookState } from '@/book/types/BookState';
import ConclusionPage from '@/book/types/ConclusionPage';
import Piece from '@/book/types/Piece';
import BookSaveState from '@/persistence/types/BookSaveState';
import SavedBookPage from '@/persistence/types/SavedBookPage';
import { decodeBookSaveState, encodeBookSaveState } from '..';
import { bookSnapshot } from './fixtures/bookSnapshot';

type AnswerPiece = Extract<Piece, { kind:'answer' }>;

const supplementalBlank = { kind:'blank', chapterNo:0, headingText:'' } as const;
const supplementalOpener = { kind:'chapterStart', chapterNo:0, headingText:'', levelUrl:null,
  title:'Foreword', description:'' } as const;
const supplementalProse = { kind:'prose', chapterNo:0, headingText:'Foreword', proseText:'  *First line*\n\nSecond line.' } as const;
const supplementalPadding = { ...supplementalBlank, headingText:'Foreword' };

function _withSupplementalPages(supplementalPages:readonly SavedBookPage[]):BookSaveState {
  return { ...bookSnapshot,
    pages:[...bookSnapshot.pages.slice(0, 2), ...supplementalPages, ...bookSnapshot.pages.slice(2)],
    pieceStack:bookSnapshot.pieceStack.map(piece => {
      if (piece.pageI < 2) return piece;
      const pageI = piece.pageI + supplementalPages.length;
      if (piece.kind === 'answer' && piece.placement) return { ...piece, pageI, placement:{ ...piece.placement, pageI } };
      return { ...piece, pageI };
    })
  };
}

function _restoreFixture() {
  const book = decodeBookSaveState(bookSnapshot);
  expect(book).not.toBeNull();
  return book!;
}

describe('bookSaveCodec', () => {
  it('round-trips durable fields, piece order and coordinates through JSON', () => {
    const original = _restoreFixture();
    const snapshot = encodeBookSaveState(original);
    expect(snapshot).toEqual(bookSnapshot);
    const restored = decodeBookSaveState(JSON.parse(JSON.stringify(snapshot)));
    expect(restored).toEqual(original);
    expect(restored?.levelUrls).not.toBe(original.levelUrls);
    expect(restored?.pieceStack[0]).not.toBe(original.pieceStack[0]);
    expect(restored?.pieceStack[0]).toMatchObject({ kind:'note', pageI:1, xPercent:-12.25, yPercent:104 });
    expect(restored?.pieceStack[3]).toMatchObject({ kind:'answer', text:'Guard', placement:null });
  });

  it('reconnects placed answers to the hydrated page and blank', () => {
    const book = _restoreFixture();
    const page = book.pages[4] as ConclusionPage;
    const { placement } = book.pieceStack[1] as AnswerPiece;
    expect(placement?.page).toBe(page);
    expect(placement?.blank).toBe(page.conclusion.parts[1]);
  });

  it('round-trips consecutive supplemental spreads and preserves following chapters and pieces', () => {
    const snapshot = _withSupplementalPages([
      supplementalBlank, supplementalOpener,
      supplementalBlank, { ...supplementalOpener, description:'Opening text.' }, supplementalProse, supplementalPadding,
      supplementalBlank, { ...supplementalOpener, description:'Another opening.' }, supplementalProse,
      { ...supplementalProse, proseText:'Next saved page.\n' }
    ]);
    const restored = decodeBookSaveState(JSON.parse(JSON.stringify(snapshot)));
    expect(restored).not.toBeNull();
    expect(restored?.pages[restored.pageNo - 1]).toEqual(snapshot.pages[4]);
    expect(restored?.pages[13]).toMatchObject({ kind:'chapterStart', chapterNo:1, levelUrl:'/levels/first.md' });
    expect(encodeBookSaveState(restored!)).toEqual(snapshot);
  });

  it('rejects a supplemental opener without its opening blank', () => {
    const snapshot = _withSupplementalPages([supplementalProse, supplementalOpener]);
    expect(decodeBookSaveState(snapshot)).toBeNull();
  });

  it('rejects a chapter-zero opener with a level URL', () => {
    const snapshot = _withSupplementalPages([supplementalBlank, { ...supplementalOpener, levelUrl:'/levels/first.md' }]);
    expect(decodeBookSaveState(snapshot)).toBeNull();
  });

  it('does not use the first playable chapter opening blank as supplemental padding', () => {
    const snapshot = _withSupplementalPages([supplementalBlank, supplementalOpener, supplementalProse]);
    expect(decodeBookSaveState(snapshot)).toBeNull();
  });

  it('rejects padding in the wrong chapter', () => {
    const snapshot = _withSupplementalPages([
      supplementalBlank, supplementalOpener, supplementalProse, { ...supplementalPadding, chapterNo:1 }
    ]);
    expect(decodeBookSaveState(snapshot)).toBeNull();
  });

  it('rejects extra padding after an even number of prose pages', () => {
    const snapshot = _withSupplementalPages([
      supplementalBlank, supplementalOpener, supplementalProse, supplementalProse, supplementalPadding
    ]);
    expect(decodeBookSaveState(snapshot)).toBeNull();
  });

  it('rejects prose assigned to a numbered chapter inside a supplemental group', () => {
    const snapshot = _withSupplementalPages([
      supplementalBlank, supplementalOpener, { ...supplementalProse, chapterNo:1 }, supplementalPadding
    ]);
    expect(decodeBookSaveState(snapshot)).toBeNull();
  });

  it('rejects supplemental prose inside the numbered chapter sequence', () => {
    const pages = [...bookSnapshot.pages.slice(0, 4), supplementalProse, ...bookSnapshot.pages.slice(4)];
    expect(decodeBookSaveState({ ...bookSnapshot, pages })).toBeNull();
  });

  it('does not regenerate removed loose pieces or restore transient state', () => {
    const book = _restoreFixture();
    book.pieceStack.splice(3, 1);
    book.isVisible = true;
    book.animationKind = 'flipNext';
    book.animationStartMetaTime = 500;
    book.animationDuration = 150;
    const snapshot = encodeBookSaveState(book);
    expect(snapshot.pieceStack).toHaveLength(bookSnapshot.pieceStack.length - 1);
    const expected = _restoreFixture();
    expected.pieceStack.splice(3, 1);
    expect(decodeBookSaveState(snapshot)).toEqual({ ...createDefaultBookState(), pageNo:expected.pageNo,
      pages:expected.pages, pieceStack:expected.pieceStack, levelUrls:expected.levelUrls, lastLevelUrl:expected.lastLevelUrl });
  });

  it('rejects a page number outside the book', () => {
    expect(decodeBookSaveState({ ...bookSnapshot, pageNo:0 })).toBeNull();
  });

  it('rejects a null URL on a numbered chapter opener', () => {
    const pages = bookSnapshot.pages.map(page => page.kind === 'chapterStart' && page.chapterNo === 1
      ? { ...page, levelUrl:null } : page);
    expect(decodeBookSaveState({ ...bookSnapshot, pages })).toBeNull();
  });

  it('rejects a note with no owner page', () => {
    const pieceStack = [...bookSnapshot.pieceStack];
    pieceStack[0] = { ...pieceStack[0], pageI:bookSnapshot.pages.length };
    expect(decodeBookSaveState({ ...bookSnapshot, pieceStack })).toBeNull();
  });

  it('rejects an answer owned by a non-conclusion page', () => {
    const pieceStack = [...bookSnapshot.pieceStack];
    pieceStack[3] = { ...pieceStack[3], pageI:1 };
    expect(decodeBookSaveState({ ...bookSnapshot, pieceStack })).toBeNull();
  });

  it('rejects a placement on a different conclusion page', () => {
    const pieceStack = [...bookSnapshot.pieceStack];
    pieceStack[1] = { ...pieceStack[1], kind:'answer', placement:{ pageI:6, partI:1 } };
    expect(decodeBookSaveState({ ...bookSnapshot, pieceStack })).toBeNull();
  });

  it('rejects a placement on a nonblank cloze part', () => {
    const pieceStack = [...bookSnapshot.pieceStack];
    pieceStack[1] = { ...pieceStack[1], kind:'answer', placement:{ pageI:4, partI:0 } };
    expect(decodeBookSaveState({ ...bookSnapshot, pieceStack })).toBeNull();
  });

  it('rejects two pieces assigned to one blank', () => {
    const pieceStack = [...bookSnapshot.pieceStack, bookSnapshot.pieceStack[1]];
    expect(decodeBookSaveState({ ...bookSnapshot, pieceStack })).toBeNull();
  });

  it('rejects a selected blank with no placed piece', () => {
    const pieceStack = bookSnapshot.pieceStack.filter((_, pieceI) => pieceI !== 1);
    expect(decodeBookSaveState({ ...bookSnapshot, pieceStack })).toBeNull();
  });

  it('rejects a placed piece whose text does not match the selected answer', () => {
    const pieceStack = [...bookSnapshot.pieceStack];
    pieceStack[1] = { ...pieceStack[1], text:'Guard' };
    expect(decodeBookSaveState({ ...bookSnapshot, pieceStack })).toBeNull();
  });

  it('rejects a placed piece whose style does not match the slot', () => {
    const pieceStack = [...bookSnapshot.pieceStack];
    pieceStack[1] = { ...pieceStack[1], styleNo:2 };
    expect(decodeBookSaveState({ ...bookSnapshot, pieceStack })).toBeNull();
  });
});