/* This file manages percentage-based book-page placement, cursor movement, and text wrapping.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */
/* v8 ignore file -- Canvas text placement is verified visually. @preserve */

import Point from "@/game/types/Point";
import Rect from "@/game/types/Rect";
import { assert, assertNonNullable } from "decent-portal";
import { drawIllumination } from "./illuminationDrawUtil";
import { ImageSet } from "@/imageLoading";
import { drawPageDivider, drawPagePieceSlot, drawPageTextLine, getIlluminatedTextSections, getLineHeightForFontSize,
  splitTextToLines } from "./pageWriterUtil";
import { measureBookTextBox } from "../bookTextDrawUtil";
import DividerStyle from "../types/DividerStyle";
import PageTextBoxMetrics from '../types/PageTextBoxMetrics';
import PieceSlotAnimationState from '../types/PieceSlotAnimationState';
import FontSize from '../types/FontSize';
import { drawTallyMarks } from "./tallyMarkDrawUtil";

type ColorName = 'black' | 'red' | 'grey' | 'white' | 'yellow';
type TextJustification = 'left' | 'right' | 'center';

const TEXT_FLOW_RIGHT_MARGIN_PERCENT = 2;
const TEXT_PAD_Y = .006;
const TAB_COLUMN_WIDTH_PERCENT = 25;
const ILLUMINATION_WIDTH_PERCENT_OF_PAGE_HEIGHT = 20;
const ILLUMINATION_HEIGHT_PERCENT_OF_PAGE_HEIGHT = 20;
const PAGE_PERCENT_EPSILON = 1e-10;

const colorNameToHex:Record<ColorName, string> = {
  'black': '#392b20',
  'grey': '#777777',
  'red': '#9e302c',
  'white': '#ffffff',
  'yellow': '#ffff00'
}

class PageWriter {
  private _pageRect:Rect;
  private _context:CanvasRenderingContext2D;
  private _fontSize:FontSize;
  private _cursorPoint:Point; // Units are percentages of pageRect width and height.
  private readonly _imageSet:ImageSet|null;
  private _textFlowObstacleEnd:Point|null = null;

  constructor(pageRect:Rect, imageSet:ImageSet|null, context:CanvasRenderingContext2D) {
    assert(pageRect.width > 0 && pageRect.height > 0);
    assert(!context.isContextLost());
    assert(context.canvas.width > 0 && context.canvas.height > 0);
    this._pageRect = pageRect;
    this._context = context;
    this._fontSize = 'm';
    this._cursorPoint = [0, 0]; // Top-left of page rect.
    this._imageSet = imageSet;
  }

  setFontSize(fontSize:FontSize) {
    this._fontSize = fontSize;
  }

  private _getTextFontSizePixels():number {
    return this._pageRect.height * (this.getLineHeight() / 100 - TEXT_PAD_Y * 2);
  }

  private _getTextY():number {
    return this._pageRect.y + this._pageRect.height * (this._cursorPoint[1] / 100 + TEXT_PAD_Y);
  }

  // Draws text on its own line, based on Y position of cursor and specified justification. (X position of cursor ignored.)
  // Embedded line breaks draw separate lines; each advances the cursor by line height with X reset to 0%.
  addTextLine(text:string, justification:TextJustification = 'center', colorName:ColorName = 'black', alpha:number = 1) {
    // Scope opacity to these lines, preserving the caller's existing canvas opacity.
    assert(Number.isFinite(alpha) && alpha >= 0 && alpha <= 1);
    this._context.save();
    this._context.globalAlpha *= alpha;

    // Place each line normally, even when invisible, so cursor and layout remain stable.
    const xRatio = justification === 'left' ? 0 : justification === 'right' ? 1 : .5;
    const x = this._pageRect.x + this._pageRect.width * xRatio;
    const lines = splitTextToLines(text);
    const fontSizePixels = this._getTextFontSizePixels();
    for (const line of lines) {
      const y = this._getTextY();
      drawPageTextLine(line, x, y, this._pageRect.width, fontSizePixels, justification,
        colorNameToHex[colorName], this._context);
      this.addLineBreak();
    }
    this._context.restore();
  }

  private _writeChunk(text:string, isUnderlined:boolean = false, advanceCursor:boolean = true) {
    const x = this._pageRect.x + this._pageRect.width * this._cursorPoint[0] / 100;
    const y = this._getTextY();
    const width = this._context.measureText(text).width;
    this._context.fillText(text, x, y);
    if (isUnderlined) {
      const fontSizePixels = this._getTextFontSizePixels();
      this._context.fillRect(x, y + fontSizePixels * .98, width, fontSizePixels * .035);
    }
    if (advanceCursor) {
      this._cursorPoint = [this._cursorPoint[0] + width / this._pageRect.width * 100,
        this._cursorPoint[1]];
    }
  }

  private _getLineStartXPercent():number {
    if (this._textFlowObstacleEnd && this._cursorPoint[1] >= this._textFlowObstacleEnd[1]) this._textFlowObstacleEnd = null;
    return this._textFlowObstacleEnd ? this._textFlowObstacleEnd[0] : 0;
  }

  private _getRemainingWidth():number {
    return this._pageRect.width * (1 - this._cursorPoint[0] / 100);
  }

  private _lineFits(bottomYPercent:number):boolean {
    return this._cursorPoint[1] + this.getLineHeight() <= bottomYPercent + PAGE_PERCENT_EPSILON;
  }

  private _writeWord(word:string, isUnderlined:boolean, bottomYPercent:number, uppercase:boolean):number {
    if (word === '' || !this._lineFits(bottomYPercent)) return 0;
    const displayWord = uppercase ? word.toLocaleUpperCase() : word;
    const width = this._context.measureText(displayWord).width;
    if (this._cursorPoint[0] > this._getLineStartXPercent() && width > this._getRemainingWidth()) this.addLineBreak();
    if (!this._lineFits(bottomYPercent)) return 0;
    if (width <= this._getRemainingWidth()) {
      this._writeChunk(displayWord, isUnderlined);
      return word.length;
    }

    // Break oversized words beside obstacles, tracking source length separately from rendered casing.
    let chunk = '';
    let consumed = 0;
    for (const character of word) {
      const displayCharacter = uppercase ? character.toLocaleUpperCase() : character;
      if (chunk !== '' && this._context.measureText(chunk + displayCharacter).width > this._getRemainingWidth()) {
        this._writeChunk(chunk, isUnderlined);
        this.addLineBreak();
        chunk = '';
      }
      while (chunk === '' && this._textFlowObstacleEnd && this._lineFits(bottomYPercent) &&
          this._context.measureText(displayCharacter).width > this._getRemainingWidth()) this.addLineBreak();
      if (!this._lineFits(bottomYPercent)) return consumed;
      chunk += displayCharacter;
      consumed += character.length;
    }
    this._writeChunk(chunk, isUnderlined);
    return consumed;
  }

  private _placeTextFlowObstacle(width:number, height:number):Rect {
    if (this._cursorPoint[0] > this._getLineStartXPercent()) this.addLineBreak();
    const yPercent = this._textFlowObstacleEnd
      ? Math.max(this._cursorPoint[1], this._textFlowObstacleEnd[1]) : this._cursorPoint[1];
    this._textFlowObstacleEnd = [
      width / this._pageRect.width * 100 + TEXT_FLOW_RIGHT_MARGIN_PERCENT,
      yPercent + height / this._pageRect.height * 100
    ];
    this._cursorPoint = [this._textFlowObstacleEnd[0], yPercent];
    return { x:this._pageRect.x, y:this._pageRect.y + yPercent / 100 * this._pageRect.height, width, height };
  }

  addIllumination(letter:string) {
    const width = this._pageRect.height * ILLUMINATION_WIDTH_PERCENT_OF_PAGE_HEIGHT / 100;
    const height = this._pageRect.height * ILLUMINATION_HEIGHT_PERCENT_OF_PAGE_HEIGHT / 100;
    const destination = this._placeTextFlowObstacle(width, height);
    if (this._imageSet) drawIllumination(letter, destination.x, destination.y, width, height, this._imageSet, this._context);
  }

  // Inline images start a line on the left and create a text-flow obstacle. Detached images draw at the cursor without
  // changing layout. lineCount determines height; width preserves the aspect ratio of visible content.
  addImage(url:string, lineCount:number = 3, inline:boolean = true) {
    assert(Number.isFinite(lineCount) && lineCount > 0);
    assertNonNullable(this._imageSet);
    const imageAsset = this._imageSet.findImage(url);
    const height = this._pageRect.height * this.getLineHeight() * lineCount / 100;
    const sourceRect = imageAsset?.visibleSourceRect;
    if (imageAsset && !sourceRect) return;

    const width = sourceRect ? height * sourceRect.width / sourceRect.height : height;
    const destination = inline ? this._placeTextFlowObstacle(width, height) : {
      x:this._pageRect.x + this._pageRect.width * this._cursorPoint[0] / 100,
      y:this._pageRect.y + this._pageRect.height * this._cursorPoint[1] / 100
    };
    if (!imageAsset) {
      drawPageTextLine('?', destination.x + height / 2, destination.y + height * .1,
        height, height * .8, 'center', colorNameToHex.black, this._context);
      return;
    }

    this._imageSet.drawImage(imageAsset, destination.x, destination.y, width, height, this._context);
  }

  private _findNextTabXPercent():number {
    const nextTabColumn = Math.floor(this._cursorPoint[0] / TAB_COLUMN_WIDTH_PERCENT) + 1;
    return Math.min(nextTabColumn * TAB_COLUMN_WIDTH_PERCENT, 100);
  }

  private _writeInlineText(text:string, isUnderlined:boolean, bottomYPercent:number, uppercase:boolean):string {
    // Measure complete words before placing them, keeping whitespace and explicit line breaks.
    let word = '';
    let offset = 0;
    for (const character of text) {
      offset += character.length;
      if (character !== ' ' && character !== '\t' && character !== '\n' && character !== '\r') {
        word += character;
        continue;
      }
      const consumed = this._writeWord(word, isUnderlined, bottomYPercent, uppercase);
      if (consumed < word.length || !this._lineFits(bottomYPercent)) {
        return text.slice(offset - character.length - word.length + consumed);
      }
      word = '';
      if (character === '\n') {
        this.addLineBreak();
      } else if (character === '\t') {
        this._cursorPoint = [this._findNextTabXPercent(), this._cursorPoint[1]];
      } else if (character !== '\r') {
        if (isUnderlined) {
          this._writeChunk(' ', true);
        } else {
          const spaceWidth = this._context.measureText(' ').width;
          this._cursorPoint = [this._cursorPoint[0] + spaceWidth / this._pageRect.width * 100, this._cursorPoint[1]];
        }
      }
    }
    const consumed = this._writeWord(word, isUnderlined, bottomYPercent, uppercase);
    return text.slice(text.length - word.length + consumed);
  }

  private _addText(text:string, colorName:ColorName, isUnderlined:boolean, inline:boolean,
    bottomYPercent:number, uppercase:boolean = false):string {
    this._context.save();
    this._context.fillStyle = colorNameToHex[colorName];
    this._context.font = `${this._getTextFontSizePixels()}px im-fell-english, serif`;
    this._context.textAlign = 'left';
    this._context.textBaseline = 'top';
    if (!inline) this._writeChunk(text, isUnderlined, false);
    const remainder = inline ? this._writeInlineText(text, isUnderlined, bottomYPercent, uppercase) : '';
    this._context.restore();
    return remainder;
  }

  // Appends inline text until the bottom bound and returns the unconsumed source suffix. Detached text ignores the bound and cursor stays put.
  addText(text:string, colorName:ColorName = 'black', isUnderlined:boolean = false, inline:boolean = true,
    bottomYPercent:number = Infinity):string {
    return this._addText(text, colorName, isUnderlined, inline, bottomYPercent);
  }

  addTallyMarks(count:number, colorName:ColorName = 'red', pageNo:number) {
    const lineHeight = this._pageRect.height * this.getLineHeight() / 100;
    let remainingCount = count;
    const MAX_ITERATION_COUNT = 20;
    let iterationCount = 0;
    while(remainingCount && ++iterationCount < MAX_ITERATION_COUNT) {
      const rect:Rect = { x:this._pageRect.x, y:this._pageRect.y + this._pageRect.height * this._cursorPoint[1] / 100,
          width:this._pageRect.width, height:lineHeight };          
      remainingCount = drawTallyMarks(remainingCount, rect, colorNameToHex[colorName], this._context, pageNo*1000+iterationCount);
      this.addLineBreak();
    }
    assert(iterationCount < MAX_ITERATION_COUNT); // Infinite loop guard failed. Debug error in drawTallyMarks() logic probably.
  }

  addPieceSlot(text:string, styleNo:number = -1,
    animation:PieceSlotAnimationState = { offsetX:0, scale:1, glintAngle:null },
    inline:boolean = true):Rect & { readonly metrics:PageTextBoxMetrics } {
    // Measure and wrap using the normal slot dimensions.
    const lineHeight = this._pageRect.height * this.getLineHeight() / 100;
    const metrics = measureBookTextBox(text, this._pageRect.width,
      lineHeight, this._context, this._getTextFontSizePixels());
    const { width, padding, fontSizePixels } = metrics;
    if (inline) {
      if (width > this._getRemainingWidth() && this._cursorPoint[0] > this._getLineStartXPercent()) this.addLineBreak();
      while (this._textFlowObstacleEnd && width > this._getRemainingWidth()) this.addLineBreak();
    }

    // Offset only drawing, leaving cursor advancement and returned geometry normal.
    const x = this._pageRect.x + this._pageRect.width * this._cursorPoint[0] / 100;
    const y = this._pageRect.y + this._pageRect.height * this._cursorPoint[1] / 100;
    this._context.save();
    this._context.translate(x + width / 2 + animation.offsetX, y + lineHeight / 2);
    this._context.scale(animation.scale, animation.scale);
    this._context.translate(-x - width / 2, -y - lineHeight / 2);
    drawPagePieceSlot(text, x, y, width, lineHeight, padding, fontSizePixels,
      colorNameToHex.black, styleNo, this._context, null, animation.glintAngle);
    this._context.restore();
    if (inline) this._cursorPoint = [this._cursorPoint[0] + width / this._pageRect.width * 100, this._cursorPoint[1]];
    return { x, y, width, height:lineHeight, metrics };
  }

  addIlluminatedText(text:string, colorName:ColorName = 'black', bottomYPercent:number = Infinity):string {
    if (!text.length) return '';
    const startsNewLine = this._cursorPoint[0] > this._getLineStartXPercent();
    const startY = Math.max(this._cursorPoint[1] + (startsNewLine ? this.getLineHeight() : 0),
      this._textFlowObstacleEnd?.[1] ?? 0);
    const openingHeight = Math.max(this.getLineHeight(), ILLUMINATION_HEIGHT_PERCENT_OF_PAGE_HEIGHT);
    if (startY + openingHeight > bottomYPercent + PAGE_PERCENT_EPSILON) return text;
    const { firstLetter, firstWord, theRest } = getIlluminatedTextSections(text);
    this.addIllumination(firstLetter);
    this._cursorPoint = [this._cursorPoint[0] - 2, this._cursorPoint[1]]; // Nudge first word slightly to left to visually connect it to illumination.
    const remainingWord = this._addText(firstWord, 'red', false, true, bottomYPercent, true);
    return remainingWord ? remainingWord + theRest : this.addText(theRest, colorName, false, true, bottomYPercent);
  }

  // Advances cursor to start of next line, based on current font height. If already at the start of an empty line, this will
  // leave an empty line when advancing to next line. Lines beside an obstacle start at its right edge.
  addLineBreak() {
    this._cursorPoint = [0, this._cursorPoint[1] + this.getLineHeight()];
    this._cursorPoint = [this._getLineStartXPercent(), this._cursorPoint[1]];
  }

  private _startFullWidthLine():void {
    if (this._cursorPoint[0] !== this._getLineStartXPercent()) this.addLineBreak();
    while (this._textFlowObstacleEnd) this.addLineBreak();
  }

  // Draws a divider on a fresh full-width line, skipping any text flow obstacle, then advances to the next line.
  // Uses the current font size to determine line height and vertically centers the divider within that height.
  addDivider(dividerStyle:DividerStyle = 'rule', colorName:ColorName = 'red') {
    this._startFullWidthLine();
    const lineHeight = this._pageRect.height * this.getLineHeight() / 100;
    drawPageDivider(this._pageRect, this._cursorPoint[1], lineHeight, dividerStyle,
      colorNameToHex[colorName], this._context);
    this.addLineBreak();
  }

  // Draws a single button horizontally centered on a fresh full-width line, skipping any text flow obstacle, 
  // then advances to the next line. Uses the current font size to determine button height.
  addButton(text:string) {
    this._startFullWidthLine();
    const lineHeight = this._pageRect.height * this.getLineHeight() / 100;
    const { width, padding, fontSizePixels } = measureBookTextBox(text, this._pageRect.width,
      lineHeight, this._context, this._getTextFontSizePixels());
    const centerX = this._pageRect.x + this._pageRect.width / 2;
    const y = this._pageRect.y + this._pageRect.height * this._cursorPoint[1] / 100;

    this._context.save();
    this._context.globalAlpha = 1;
    this._context.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this._context.fillRect(centerX - width / 2, y, width, lineHeight);
    drawPageTextLine(text, centerX, y + (lineHeight - fontSizePixels) / 2, width - padding * 2,
      fontSizePixels, 'center', '#ffffff', this._context);
    this._context.restore();
    this.addLineBreak();
  }

  getCursorYPercent():number {
    return this._cursorPoint[1];
  }

  getLineHeight(fontSize:FontSize = this._fontSize):number {
    return getLineHeightForFontSize(fontSize);
  }

  getTextLineHeight(text:string, fontSize:FontSize = this._fontSize):number {
    const lines = splitTextToLines(text);
    return lines.length * this.getLineHeight(fontSize);
  }

  // Moves cursor to a specific place in page rect.
  jump(xPercent:number, yPercent:number):void {
    this._textFlowObstacleEnd = null;
    this._cursorPoint = [xPercent, yPercent];
  }
}

export default PageWriter;