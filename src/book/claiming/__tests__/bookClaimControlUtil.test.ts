import { describe, expect, it, vi } from 'vitest';
import { createDefaultConclusion } from '@/conclusions/types/Conclusion';
import { createLayout, findControlAtPoint, findControlRect, updateControlRect } from '@/canvasControls';
import { createAnswerSet } from '@/conclusions';
import ClozeBlank from '@/conclusions/types/ClozeBlank';
import { updateBookClaimControls } from '../bookClaimControlUtil';
import { onBookMouseDown } from '@/book/eventHandlers';
import BookPage from '@/book/types/BookPage';
import { setPageNavigationButtonVisibility } from '@/book/navigationUtil';
import { createDefaultBookState } from '@/book/types/BookState';
import { createDefaultPlayerSettings } from '@/settings/types/PlayerSettings';

vi.mock('@/settings', () => ({ getPlayerSettings:() => createDefaultPlayerSettings() }));

function _createFixture(single:boolean = false, pageNo:number = 1) {
  // Use filled but incorrect answers: claim readiness must not check correctness.
  const blank:ClozeBlank = { type:'blank', answerSet:createAnswerSet(['First', 'Second'], 'people'),
    correctAnswerIndexes:[1], playerAnswerIndex:0 };
  const otherBlank = { ...blank };
  const page:Extract<BookPage, { kind:'conclusion' }> = {
    kind:'conclusion', headingText:'', chapterNo:1, levelUrl:'first.md', answerSetIdToPieceStyleNoMap:{ people:3 }, layoutTweaks:[],
    conclusion:{ ...createDefaultConclusion(), id:'synthetic', title:'Synthetic', parts:[blank, otherBlank] }
  };
  const bookState = createDefaultBookState();
  bookState.isVisible = true;
  bookState.pageNo = pageNo;
  bookState.pages = [page, { kind:'blank', headingText:'', chapterNo:1 }];

  // Match existing arrow endpoints and close geometry in unshifted book coordinates.
  const controls = createLayout();
  const areaWidth = single ? 400 : 800;
  const areaX = single && pageNo === 2 ? 500 : 100;
  const width = areaWidth * .05;
  updateControlRect('prevPage', { x:areaX, y:515, width, height:25 }, controls);
  updateControlRect('nextPage', { x:areaX + areaWidth - width, y:515, width, height:25 }, controls);
  updateControlRect('closeBook', { x:areaX + (areaWidth - width) / 2, y:515, width, height:25 }, controls);
  bookState.layout = { canvasWidth:1000, canvasHeight:600, rect:{ x:100, y:20, width:800, height:500 },
    isSinglePageView:single, pieceLayouts:[], pieceSlotLayouts:[], pieceLayoutsPageNo:pageNo, controlLayout:controls };
  return { bookState, page, blank, otherBlank, controls };
}

function _center(rect:{ x:number; width:number }):number {
  return rect.x + rect.width / 2;
}

describe('bookClaimControlUtil', () => {
  it('only shows visitChapter for a visible chapter boundary whose level differs from the loaded level', () => {
    const { bookState, controls } = _createFixture();
    bookState.pages[1] = { kind:'chapterStart', chapterNo:1, levelUrl:'second.md', headingText:'', title:'Second', description:'' };
    bookState.levelUrls = ['first.md', 'second.md'];
    updateBookClaimControls(bookState, 'first.md');
    expect(controls.controls.find(control => control.id === 'visitChapter')?.isVisible).toBe(true);

    const visit = findControlRect(controls, 'visitChapter');
    const before = structuredClone(bookState);
    const requestedUrls:string[] = [];
    expect(onBookMouseDown(_center(visit), visit.y + visit.height / 2, 0, bookState, true,
      levelUrl => requestedUrls.push(levelUrl), 'first.md')).toBe(false);
    expect(requestedUrls).toEqual(['second.md']);
    expect(bookState).toEqual(before);

    updateBookClaimControls(bookState, 'second.md');
    expect(controls.controls.find(control => control.id === 'visitChapter')?.isVisible).toBe(false);
    updateBookClaimControls(bookState, 'first.md');
    updateBookClaimControls(bookState, null);
    expect(controls.controls.find(control => control.id === 'visitChapter')?.isVisible).toBe(false);
    bookState.layout!.isSinglePageView = true;
    updateBookClaimControls(bookState, 'first.md');
    expect(controls.controls.find(control => control.id === 'visitChapter')?.isVisible).toBe(false);
  });

  it('offers no visit action on a supplemental opener', () => {
    const { bookState, controls } = _createFixture();
    bookState.pages = [
      { kind:'blank', chapterNo:0, headingText:'' },
      { kind:'chapterStart', chapterNo:0, levelUrl:null, headingText:'', title:'Foreword', description:'' }
    ];
    bookState.levelUrls = ['first.md'];
    updateBookClaimControls(bookState, 'first.md');
    expect(controls.controls.some(control => control.id === 'visitChapter' && control.isVisible)).toBe(false);
  });

  it('shows exactly four controls when visitChapter and nextChapter are both available in single-page view', () => {
    const { bookState, controls } = _createFixture(true, 2);
    bookState.pages[1] = { kind:'chapterEnd', chapterNo:2, levelUrl:'second.md', headingText:'', winSynopsis:'', conclusions:[] };
    bookState.levelUrls = ['first.md', 'second.md', 'third.md'];
    setPageNavigationButtonVisibility(bookState);
    updateBookClaimControls(bookState, 'first.md');
    expect(controls.controls.filter(control => control.isVisible).map(control => control.id).sort())
      .toEqual(['closeBook', 'nextChapter', 'prevPage', 'visitChapter']);
  });

  it('requests distinct levels from visitChapter and nextChapter on the same single page', () => {
    const { bookState, controls } = _createFixture(true, 2);
    bookState.pages[1] = { kind:'chapterEnd', chapterNo:1, levelUrl:'second.md', headingText:'', winSynopsis:'', conclusions:[] };
    bookState.levelUrls = ['first.md', 'second.md', 'third.md'];
    setPageNavigationButtonVisibility(bookState);
    updateBookClaimControls(bookState, 'first.md');

    const visit = findControlRect(controls, 'visitChapter');
    const next = findControlRect(controls, 'nextChapter');
    const requestedUrls:string[] = [];
    const onChapterLevelSelected = (levelUrl:string) => requestedUrls.push(levelUrl);
    onBookMouseDown(_center(visit) - 200, visit.y + visit.height / 2, 0, bookState, true, onChapterLevelSelected, 'first.md');
    onBookMouseDown(_center(next) - 200, next.y + next.height / 2, 0, bookState, true, onChapterLevelSelected, 'first.md');
    expect(requestedUrls).toEqual(['second.md', 'third.md']);
  });

  it('shows nextChapter with no remaining required conclusions and hides the book when there is no next level', () => {
    const { bookState, page, controls } = _createFixture(true, 2);
    page.conclusion.isOptional = true;
    bookState.pages[1] = { kind:'chapterEnd', chapterNo:1, levelUrl:'second.md', headingText:'', winSynopsis:'', conclusions:[page.conclusion] };
    bookState.levelUrls = ['first.md', 'second.md'];
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'nextChapter')?.isVisible).toBe(true);
    const nextChapter = findControlRect(controls, 'nextChapter');
    const requestedUrls:string[] = [];
    onBookMouseDown(nextChapter.x + nextChapter.width / 2 - 200, nextChapter.y + nextChapter.height / 2, 0, bookState,
      false, levelUrl => requestedUrls.push(levelUrl));
    expect(requestedUrls).toEqual([]);
    expect(bookState.animationKind).toBe('disappear');
    expect(bookState.isVisible).toBe(true);
    bookState.animationKind = null;
    page.conclusion.isOptional = false;
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'nextChapter')?.isVisible).toBe(false);
  });

  it('requests the authored successor of the chapter URL regardless of chapter creation order', () => {
    const { bookState, page, controls } = _createFixture();
    page.conclusion.isComplete = true;
    bookState.pages[1] = { kind:'chapterEnd', chapterNo:2, levelUrl:'first.md', headingText:'', winSynopsis:'', conclusions:[page.conclusion] };
    bookState.levelUrls = ['first.md', 'second.md', 'third.md'];
    updateBookClaimControls(bookState);
    const nextChapter = findControlRect(controls, 'nextChapter');
    const requestedUrls:string[] = [];
    onBookMouseDown(nextChapter.x + nextChapter.width / 2, nextChapter.y + nextChapter.height / 2, 0, bookState,
      false, levelUrl => requestedUrls.push(levelUrl));
    expect(requestedUrls).toEqual(['second.md']);
  });

  it('shows nextChapter on a final two-page chapter-end spread but not when that page is hidden in single-page view', () => {
    const { bookState, page, controls } = _createFixture();
    page.conclusion.isComplete = true;
    bookState.pages[1] = { kind:'chapterEnd', chapterNo:1, levelUrl:'first.md', headingText:'', winSynopsis:'', conclusions:[page.conclusion] };
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'nextChapter')?.isVisible).toBe(true);
    bookState.layout!.isSinglePageView = true;
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'nextChapter')?.isVisible).toBe(false);
  });

  it('hides nextChapter when pages are appended after an otherwise eligible chapter end', () => {
    const { bookState, page, controls } = _createFixture(true, 2);
    page.conclusion.isComplete = true;
    bookState.pages[1] = { kind:'chapterEnd', chapterNo:1, levelUrl:'first.md', headingText:'', winSynopsis:'', conclusions:[page.conclusion] };
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'nextChapter')?.isVisible).toBe(true);
    bookState.pages.push({ kind:'blank', chapterNo:2, headingText:'' });
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'nextChapter')?.isVisible).toBe(false);
    bookState.layout!.isSinglePageView = false;
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'nextChapter')?.isVisible).toBe(false);
  });

  it('centers claim below a full conclusion in a two-page view, keeping close centered on the book', () => {
    const { bookState, controls } = _createFixture();
    updateBookClaimControls(bookState);
    expect(_center(findControlRect(controls, 'claim'))).toBe(300);
    expect(_center(findControlRect(controls, 'closeBook'))).toBe(500);
    expect(findControlRect(controls, 'claim')).toMatchObject({ y:515, width:40, height:25 });
  });

  it('spaces previous, claim, close, and next equally beneath a single page', () => {
    const { bookState, controls } = _createFixture(true);
    updateBookClaimControls(bookState);
    const centers = ['prevPage', 'claim', 'closeBook', 'nextPage'].map(id => _center(findControlRect(controls, id)));
    expect(centers[1] - centers[0]).toBeCloseTo(centers[2] - centers[1]);
    expect(centers[2] - centers[1]).toBeCloseTo(centers[3] - centers[2]);
    expect((centers[0] + centers[3]) / 2).toBe(300);
  });

  it('never shows the hidden neighboring conclusion claim in single-page view', () => {
    const { bookState, controls } = _createFixture(true, 2);
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'claim')?.isVisible).toBe(false);
    expect(_center(findControlRect(controls, 'closeBook'))).toBe(700);
  });

  it('restores three-button spacing when any blank is emptied, and returns to four when refilled', () => {
    const { bookState, blank, controls } = _createFixture(true);
    updateBookClaimControls(bookState);
    blank.playerAnswerIndex = -1;
    updateBookClaimControls(bookState);
    expect(_center(findControlRect(controls, 'closeBook'))).toBe(300);
    expect(controls.controls.find(control => control.id === 'claim')?.isVisible).toBe(false);
    blank.playerAnswerIndex = 0;
    updateBookClaimControls(bookState);
    expect(_center(findControlRect(controls, 'closeBook'))).toBeCloseTo(100 + 380 * 2 / 3 + 10);
    expect(controls.controls).toHaveLength(4);
  });

  it('does not show claim for locked conclusions', () => {
    const { bookState, page, controls } = _createFixture();
    page.conclusion.isLocked = true;
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'claim')?.isVisible).toBe(false);
  });

  it('does not show claim for completed conclusions', () => {
    const { bookState, page, controls } = _createFixture();
    page.conclusion.isComplete = true;
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'claim')?.isVisible).toBe(false);
  });

  it('does not show claim for conclusions with no blanks', () => {
    const { bookState, page, controls } = _createFixture();
    page.conclusion.parts = [{ type:'text', text:'No blanks.' }];
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'claim')?.isVisible).toBe(false);
  });

  it('drops stale claims when page content is replaced', () => {
    const { bookState, controls } = _createFixture();
    updateBookClaimControls(bookState);
    bookState.pages[0] = { kind:'blank', headingText:'', chapterNo:1 };
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'claim')?.isVisible).toBe(false);
  });

  it('suppresses claims while animating or hidden', () => {
    const { bookState, controls } = _createFixture();
    bookState.animationKind = 'flipNext';
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'claim')?.isVisible).toBe(false);
    bookState.animationKind = null;
    bookState.isVisible = false;
    updateBookClaimControls(bookState);
    expect(controls.controls.find(control => control.id === 'claim')?.isVisible).toBe(false);
  });

  it('preserves hover on stable frames and clears it when a claim disappears', () => {
    const { bookState, controls, blank } = _createFixture();
    updateBookClaimControls(bookState);
    controls.hoveredControlId = 'claim';
    updateBookClaimControls(bookState);
    expect(controls.hoveredControlId).toBe('claim');
    blank.playerAnswerIndex = -1;
    updateBookClaimControls(bookState);
    expect(controls.hoveredControlId).toBeNull();
  });

  it('registers claim hit testing but ignores a click until normal slot geometry is prepared', () => {
    const { bookState, controls, page } = _createFixture();
    updateBookClaimControls(bookState);
    expect(findControlAtPoint(controls, 300, 525)).toBe('claim');
    const before = structuredClone(bookState);
    expect(onBookMouseDown(300, 525, 0, bookState, true)).toBe(false);
    expect(bookState).toEqual(before);
    expect(page.conclusion.isComplete).toBe(false);
  });

  it('keeps an active drag and prepared geometry intact during control refresh', () => {
    const { bookState } = _createFixture();
    const piece = { kind:'answer' as const, pageI:0, styleNo:3, text:'First', xPercent:50, yPercent:50, placement:null };
    bookState.pieceDragState = { piece, initialPiece:{ ...piece }, initialStackI:0, grabOffset:[0, 0], extractedAppearance:null };
    const drag = bookState.pieceDragState;
    const slots = bookState.layout?.pieceSlotLayouts;
    updateBookClaimControls(bookState);
    expect(bookState.pieceDragState).toBe(drag);
    expect(bookState.layout?.pieceSlotLayouts).toBe(slots);
  });
});