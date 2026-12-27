/* This file loads book metadata and creates chapter pages and their generated loose-piece inventory.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assert } from 'decent-portal';
import BookState, { createDefaultBookState } from "./types/BookState";
import { pushLevelChanges } from '@/persistence/levelChangeQueue';
import { generateAnswerSetIdToPieceStyleNoMap } from './answerSetPieceStyleUtil';
import Level from "@/levelLoading/types/Level";
import ConclusionPage from "./types/ConclusionPage";
import BookPage from "./types/BookPage";
import ChapterStartPage from './types/ChapterStartPage';
import ProsePage from './types/ProsePage';
import Conclusion from "@/conclusions/types/Conclusion";
import { updatePieceStackForConclusionPages } from './pieces';
import { parseSections, parseUniqueNameValueLines } from '@/common/markdownUtil';
import { baseUrl, urlToFilename } from '@/common/urlUtil';
import { convertStraightQuotesToDirectional } from '@/common/quoteUtil';
import { createClozePartLayoutTweaksForConclusion } from "./drawing/clozePartLayoutTweaks";
import { drawPage } from './drawing/pages/pageDrawUtil';
import { resolveSupplementalBookContent } from './supplementalBookContentUtil';

const pendingChapterAdds = new WeakMap<BookState, Map<string, Promise<boolean>>>();

function _findNextChapterNo(bookState:BookState):number {
  if (!bookState.pages.length) return 1;
  return bookState.pages[bookState.pages.length-1].chapterNo + 1;
}

function _addChapterStartPages(level:Level, levelUrl:string, chapterNo:number, pages:BookPage[]) {
  pages.push({ kind:'blank', headingText:'', chapterNo:chapterNo-1 });
  pages.push({ kind:'chapterStart', chapterNo, levelUrl, headingText:'', title:level.title, description:level.description });
}

function _addConclusionPages(conclusion:Conclusion, levelUrl:string, chapterNo:number, pages:BookPage[]) {
  const headingText = conclusion.isOptional ? `${conclusion.title} (optional)` : conclusion.title;
  const layoutTweaks = createClozePartLayoutTweaksForConclusion(conclusion);
  const conclusionPage:ConclusionPage = {
    kind:'conclusion', chapterNo, levelUrl, headingText, conclusion,
    answerSetIdToPieceStyleNoMap:generateAnswerSetIdToPieceStyleNoMap(conclusion),
    layoutTweaks
  }
  pages.push(conclusionPage);
  pages.push({ kind:'blank', headingText, chapterNo });
}

function _addChapterEndPages(level:Level, levelUrl:string, chapterNo:number, pages:BookPage[]) {
  const { conclusions } = level;
  pages.push({ kind:'tally', chapterNo, headingText:'Tally', conclusions });
  pages.push({ kind:'chapterEnd', headingText:'End', chapterNo, levelUrl, winSynopsis:level.winSynopsis, conclusions });
}

function _addBookStartPages(title:string, subtitle:string|null, author:string, pages:BookPage[]) {
  pages.push({ kind:'blank', headingText:'', chapterNo:0 });
  pages.push({ kind:'bookStart', headingText:'', title, subtitle, author, chapterNo:0 });
}

function _appendSupplementalGroup(title:string, text:string, pages:BookPage[]):void {
  // Give every entry its own opening spread, even if it has no text.
  const opener:ChapterStartPage = { kind:'chapterStart', chapterNo:0, headingText:'', levelUrl:null, title, description:text };
  const openingOverflow = text ? drawPage(opener) : '';
  pages.push({ kind:'blank', chapterNo:0, headingText:'' },
    { ...opener, description:text.slice(0, text.length - openingOverflow.length) });

  // Trim only at the boundary, after computing the fitted prefix from the exact suffix.
  let remaining = openingOverflow.trimStart();
  while (remaining) {
    const prose:ProsePage = { kind:'prose', chapterNo:0, headingText:title, proseText:remaining };
    const overflow = drawPage(prose);
    const fittedLength = remaining.length - overflow.length;
    if (fittedLength <= 0) throw new Error(`Could not fit supplemental book text for '${title}' on a continuation page.`);
    pages.push({ ...prose, proseText:remaining.slice(0, fittedLength) });
    remaining = overflow.trimStart();
  }

  if (pages.length % 2 !== 0) pages.push({ kind:'blank', chapterNo:0, headingText:title });
}

function _createChapterPages(level:Level, levelUrl:string, chapterNo:number):BookPage[] {
  const pages:BookPage[] = [];
  _addChapterStartPages(level, levelUrl, chapterNo, pages);
  level.conclusions.forEach(conclusion => _addConclusionPages(conclusion, levelUrl, chapterNo, pages));
  _addChapterEndPages(level, levelUrl, chapterNo, pages);
  return pages;
}

function _appendChapter(bookState:BookState, level:Level, levelUrl:string):true {
  const newPagesStartIndex = bookState.pages.length;
  bookState.pages.push(..._createChapterPages(level, levelUrl, _findNextChapterNo(bookState)));
  updatePieceStackForConclusionPages(bookState, newPagesStartIndex);
  bookState.pageNo = newPagesStartIndex + 1;
  return true;
}

export async function resetLevelChapterInBook(bookState:BookState, level:Level, levelUrl:string,
  reportStorageError:(error:unknown) => void):Promise<boolean> {
  const { pages } = bookState;
  const openerI = pages.findIndex(page => page.kind === 'chapterStart' && page.levelUrl === levelUrl);
  if (openerI < 0) return addLevelChapterToBook(bookState, level, levelUrl, reportStorageError);
  const startI = openerI - 1;
  const endI = pages.findIndex(page => page.kind === 'chapterEnd' && page.levelUrl === levelUrl);
  assert(pages[startI]?.kind === 'blank' && endI > openerI);
  const replacement = _createChapterPages(level, levelUrl, pages[openerI].chapterNo);
  const oldCount = endI - startI + 1;
  const pageShift = replacement.length - oldCount;
  pages.splice(startI, oldCount, ...replacement);
  bookState.pieceStack = bookState.pieceStack.filter(piece => piece.pageI < startI || piece.pageI > endI)
    .map(piece => piece.pageI > endI && pageShift !== 0 ? { ...piece, pageI:piece.pageI + pageShift } : piece);
  updatePieceStackForConclusionPages(bookState, startI, startI + replacement.length);
  bookState.pageNo = startI + 1;
  bookState.layout = null;
  if (!level.conclusions.some(conclusion => !conclusion.isOptional)) {
    await pushLevelChanges(urlToFilename(levelUrl), [{ kind:'setLevelComplete' }]).catch(reportStorageError);
  }
  return true;
}

export function addLevelChapterToBook(bookState:BookState, level:Level, levelUrl:string,
  reportStorageError:(error:unknown) => void):boolean|Promise<boolean> {
  if (bookState.pages.some(page => page.kind === 'chapterStart' && page.levelUrl === levelUrl)) return false;
  let pending = pendingChapterAdds.get(bookState);
  const existing = pending?.get(levelUrl);
  if (existing) return existing.then(() => false);
  if (level.conclusions.some(conclusion => !conclusion.isOptional)) return _appendChapter(bookState, level, levelUrl);
  if (!pending) pendingChapterAdds.set(bookState, pending = new Map());
  const addition = pushLevelChanges(urlToFilename(levelUrl), [{ kind:'setLevelComplete' }]).then(
    () => _appendChapter(bookState, level, levelUrl), error => {
      reportStorageError(error);
      return false;
    }).finally(() => { pending.delete(levelUrl); });
  pending.set(levelUrl, addition);
  return addition;
}

function _parseLevelUrls(levelsSection:string):string[] {
  const levelUrls = levelsSection.split('\n').map(line => line.trim())
    .filter(line => line.startsWith('*')).map(line => line.slice(1).trim()).filter(Boolean);
  if (!levelUrls.length) throw new Error('Book has no level URLs.');
  return levelUrls;
}

// This function is one of the rare exceptions where it is allowed to be exported for testing purposes.
/** @internal Exported for book-loading tests; production enters through loadBookFromUrl. */
export function loadBookFromText(text:string):BookState {
  const sections = parseSections(text, 1, true);
  const general = parseUniqueNameValueLines(sections.general ?? '', 'book general', true);
  const title = general.title?.trim();
  if (!title) throw new Error('Book is missing general title.');
  const beforeLevelsContent = resolveSupplementalBookContent(sections.contents, general.beforeLevelsContent);
  const bookState = createDefaultBookState();
  bookState.levelUrls = _parseLevelUrls(sections.levels ?? '');
  const subtitle = general.subtitle ? convertStraightQuotesToDirectional(general.subtitle) : null;
  const author = convertStraightQuotesToDirectional(general.author || 'Unknown Author');
  _addBookStartPages(convertStraightQuotesToDirectional(title), subtitle, author, bookState.pages);
  for (const { title, text } of beforeLevelsContent) _appendSupplementalGroup(title, text, bookState.pages);
  return bookState;
}

function _validateUniqueLevelFilenames(levelUrls:readonly string[]):void {
  const urlByFilename = new Map<string, string>();
  for (const levelUrl of levelUrls) {
    const filename = urlToFilename(levelUrl);
    const otherUrl = urlByFilename.get(filename);
    if (otherUrl !== undefined && otherUrl !== levelUrl) {
      throw new Error(`Level URLs '${otherUrl}' and '${levelUrl}' share the filename '${filename}'.`);
    }
    urlByFilename.set(filename, levelUrl);
  }
}

async function _fetchBookText(bookFileUrl:string, options?:RequestInit):Promise<string> {
  const response = await fetch(baseUrl(bookFileUrl), options);
  if (!response.ok) throw new Error(`Unable to load book '${bookFileUrl}': HTTP ${response.status}.`);
  return response.text();
}

function _resolveLevelUrls(bookFileUrl:string, levelUrls:readonly string[]):string[] {
  const directory = bookFileUrl.slice(0, bookFileUrl.lastIndexOf('/') + 1);
  return levelUrls.map(levelUrl => levelUrl.startsWith('/') ? levelUrl : directory + levelUrl);
}

export async function loadAuthoredBookLevelUrls(bookFileUrl:string, options?:RequestInit):Promise<string[]> {
  const sections = parseSections(await _fetchBookText(bookFileUrl, options), 1, true);
  return _resolveLevelUrls(bookFileUrl, _parseLevelUrls(sections.levels ?? ''));
}

export async function loadBookFromUrl(bookFileUrl:string):Promise<BookState> {
  const bookState = loadBookFromText(await _fetchBookText(bookFileUrl));
  bookState.levelUrls = _resolveLevelUrls(bookFileUrl, bookState.levelUrls);
  _validateUniqueLevelFilenames(bookState.levelUrls);
  return bookState;
}