/* This file draws chapter start page numbers, titles, dividers, and descriptions.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */
/* v8 ignore file -- Canvas page layout and text rendering are verified visually. @preserve */

import ChapterStartPage from "@/book/types/ChapterStartPage";
import PageWriter from "./PageWriter";
import { toNumeral } from "@/common/romanNumeralUtil";

export function drawChapterStartPage(page:ChapterStartPage, pw:PageWriter, bottomYPercent:number = Infinity):string {
  const hasChapterNumber = page.chapterNo !== 0;
  const chapterNumberHeight = hasChapterNumber ? pw.getLineHeight('l') : 0;
  const aboveDividerTextHeight = chapterNumberHeight + pw.getTextLineHeight(page.title, 'l');
  const dividerHeight = pw.getLineHeight('m');

  pw.jump(0, 50 - aboveDividerTextHeight - (dividerHeight / 2));

  pw.setFontSize('l');
  if (hasChapterNumber) pw.addTextLine(`Chapter ${toNumeral(page.chapterNo)}`);
  pw.addTextLine(page.title);
  pw.setFontSize('m');
  pw.addDivider('rule');
  return pw.addIlluminatedText(page.description, 'black', bottomYPercent);
}