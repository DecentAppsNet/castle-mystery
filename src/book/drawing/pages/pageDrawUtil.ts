/* This file sets up shared book page layout, draws headings and footers, and dispatches page content rendering.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */
/* v8 ignore file -- Canvas page layout and text rendering are verified visually. @preserve */

import Rect from "@/game/types/Rect";
import BookPage from "@/book/types/BookPage";
import ChapterStartPage from "@/book/types/ChapterStartPage";
import ProsePage from "@/book/types/ProsePage";
import { BOOK_ARTWORK_RECT, calcPageRect, isLeftPageNo } from "../bookLayoutUtil";
import { assert } from "decent-portal";
import PageWriter from "./PageWriter";
import { ImageSet } from "@/imageLoading";
import { toNumeral } from "@/common/romanNumeralUtil";
import PieceSlotLayout from "../types/PieceSlotLayout";
import PieceSlotPresentation from "@/book/types/PieceSlotPresentation";
import BookClaimGlint from '@/book/claiming/types/BookClaimGlint';
import { drawBookStartPage } from "./bookStartPageDrawUtil";
import { drawChapterStartPage } from "./chapterStartPageDrawUtil";
import { drawConclusionPage, drawLockedConclusionPage } from "./conclusionPageDrawUtil";
import { drawObscuredPage } from './obscuredPageDrawUtil';
import { drawTallyPage } from "./tallyPageDrawUtil";
import { drawChapterEndPage } from "./chapterEndPageDrawUtil";

const PAGE_OUTER_MARGIN = .16;
const PAGE_GUTTER_MARGIN = .05;
const PAGE_TOP_MARGIN = .04;
const PAGE_BOTTOM_MARGIN = .07;

type TextPage = ChapterStartPage|ProsePage;
type PageDrawOptions = {
  readonly metaTime:number;
  readonly pageNo:number;
  readonly targetRect:Rect;
  readonly imageSet:ImageSet;
  readonly context:CanvasRenderingContext2D;
  readonly slotLayouts?:PieceSlotLayout[]|null;
  readonly presentations?:readonly PieceSlotPresentation[];
  readonly glints?:readonly BookClaimGlint[];
  readonly messageAlpha?:number;
  readonly previousPage?:BookPage|null;
};

// Use percentage-based margins to return an inner page rect representing the part of the page that will look
// visually correct to draw text over. In other words, we want to draw text over the flat paper part of the image -
// not the curved paper, the book cover, or the side of pages.
function _calcInnerPageRect(pageRect:Rect, pageNo:number):Rect {
  const isLeftPage = isLeftPageNo(pageNo);
  const leftMargin = isLeftPage ? PAGE_OUTER_MARGIN : PAGE_GUTTER_MARGIN;
  return {
    x:pageRect.x + pageRect.width * leftMargin,
    y:pageRect.y + pageRect.height * PAGE_TOP_MARGIN,
    width:pageRect.width * (1 - PAGE_OUTER_MARGIN - PAGE_GUTTER_MARGIN),
    height:pageRect.height * (1 - PAGE_TOP_MARGIN - PAGE_BOTTOM_MARGIN)
  };
}

function _isLockedConclusionPage(page:BookPage) {
  return page.kind === 'conclusion' && page.conclusion.isLocked;
}

function _concatPageHeadingText(page:BookPage) {
  if (page.kind === 'chapterStart' || page.kind === 'bookStart') return '';
  let concat = '';
  if (page.chapterNo !== 0) concat += `Chap. ${toNumeral(page.chapterNo)}`;
  if (!page.headingText) return concat;
  if (concat) concat += ` - `;
  concat += page.headingText;
  return concat;
}

function _drawHeading(page:BookPage, pageWriter:PageWriter):void {
  pageWriter.setFontSize('s');
  const headingText = _concatPageHeadingText(page);
  if (headingText !== '') {
    pageWriter.addTextLine(headingText);
  } else {
    pageWriter.addLineBreak();
  }
  pageWriter.addLineBreak();
}

function _getFooterTop(pageWriter:PageWriter):number {
  return 100 - pageWriter.getLineHeight('s');
}

function _drawTextPage(page:TextPage, pageWriter:PageWriter, bottomYPercent:number = Infinity):string {
  if (page.kind === 'chapterStart') return drawChapterStartPage(page, pageWriter, bottomYPercent);
  pageWriter.setFontSize('m');
  return pageWriter.addText(page.proseText, 'black', false, true, bottomYPercent);
}

function _measureTextPage(page:TextPage):string {
  const pageNo = page.kind === 'chapterStart' ? 2 : 1;
  const pageRect = calcPageRect(BOOK_ARTWORK_RECT, pageNo);
  const canvas = document.createElement('canvas');
  canvas.width = pageRect.width;
  canvas.height = pageRect.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not create book measurement canvas context.');

  const pageWriter = new PageWriter(_calcInnerPageRect({ ...pageRect, x:0 }, pageNo), null, context);
  _drawHeading(page, pageWriter);
  return _drawTextPage(page, pageWriter, _getFooterTop(pageWriter));
}

export function drawPage(page:TextPage):string;
export function drawPage(page:BookPage, options:PageDrawOptions):void;
export function drawPage(page:BookPage, options?:PageDrawOptions):string|void {
  if (options === undefined) {
    assert(page.kind === 'chapterStart' || page.kind === 'prose');
    return _measureTextPage(page);
  }

  const { metaTime, pageNo, targetRect, imageSet, context, slotLayouts = null,
    presentations = [], glints = [], messageAlpha = 1, previousPage = null } = options;
  const innerPageRect = _calcInnerPageRect(targetRect, pageNo);
  const pageWriter = new PageWriter(innerPageRect, imageSet, context);
  _drawHeading(page, pageWriter);

  // Only unlocked, incomplete conclusions publish slot geometry.
  switch(page.kind) {
    case 'bookStart': drawBookStartPage(page, pageWriter); break;
    case 'chapterStart':
    case 'prose': _drawTextPage(page, pageWriter); break;
    case 'conclusion': 
      if (_isLockedConclusionPage(page)) {
        drawLockedConclusionPage(metaTime, innerPageRect, isLeftPageNo(pageNo), pageWriter, context);
      } else {
        drawConclusionPage(page, pageWriter, pageNo, slotLayouts, presentations, glints, messageAlpha);
      }
      break;
    case 'tally':
      drawTallyPage(page, pageWriter, pageNo);
    break;
    case 'chapterEnd':
      drawChapterEndPage(page, pageWriter, metaTime, innerPageRect, context);
    break;
    
    default:
      assert(page.kind === 'blank');
      if (previousPage && _isLockedConclusionPage(previousPage)) {
        assert(!isLeftPageNo(pageNo));
        drawObscuredPage(metaTime, innerPageRect, false, pageWriter, context);
      }
    break;
  }

  // Keep the footer independent of the content cursor.
  pageWriter.setFontSize('s');
  pageWriter.jump(0, _getFooterTop(pageWriter));
  pageWriter.addTextLine('-' + pageNo + '-');

}