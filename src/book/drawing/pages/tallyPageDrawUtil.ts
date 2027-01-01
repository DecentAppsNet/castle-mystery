/* This file draws chapter conclusion tallies and shame marks.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */
/* v8 ignore file -- Canvas page layout and text rendering are verified visually. @preserve */

import TallyPage from "@/book/types/TallyPage";
import PageWriter from "./PageWriter";
import { toEnglishNumber } from "@/common/numberTextUtil";
import { countRemainingRequiredConclusions, countShameMarks } from '@/book/claiming';

export function drawTallyPage(page:TallyPage, pw:PageWriter, pageNo:number) {
  pw.setFontSize('l');
  pw.addDivider();
  pw.addTextLine('Conclusions');
  pw.addDivider();
  pw.setFontSize('m');
  const remainingCount = countRemainingRequiredConclusions(page.conclusions);
  if (remainingCount === 0) {
    pw.addTextLine('All conclusions for this chapter have been claimed.\nYou may visit the next chapter now.');
  } else {
    const remainingCountText = toEnglishNumber(remainingCount);
    const conclusionsText = remainingCount === 1 ? 'conclusion' : 'conclusions';
    pw.addTextLine(`You must claim ${remainingCountText} more ${conclusionsText}\nto continue in this book.`);
  }
  pw.addLineBreak();
  pw.setFontSize('l');
  pw.addDivider();
  pw.addTextLine(`Claim Records`);
  pw.addDivider();
  pw.setFontSize('m');
  const shameMarkCount = countShameMarks(page.conclusions);
  if (shameMarkCount === 0) {
    pw.addTextLine('No false claims made.');
  } else {
    pw.addTallyMarks(shameMarkCount, 'red', pageNo);
    pw.addLineBreak();
    pw.setFontSize('s');
    const text = shameMarkCount === 1 ? `A false claim was made.` : `False claims were made.`;
    pw.addTextLine(`${text}\nIn mercy, may they be forgiven.`);
  }
}