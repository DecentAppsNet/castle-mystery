/* This file draws the title screen's canvas scene.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */
/* v8 ignore file -- Title canvas appearance is verified visually. @preserve */

import { assertNonNullable } from 'decent-portal';
import { ImageSet } from '@/imageLoading';
import { COLOR_MEDIUM_GREY } from '@/game/drawing/drawColorConstants';
import { CASTLE_URL } from './titleImageUrls';

const SKY_BOTTOM_COLOR = '#000000';
const TITLE_COLOR = '#ffffff';
const TITLE_TEXT = 'Castle Mystery';
const TITLE_HEIGHT_CHR = .2;
const CASTLE_TOP_CHR = .2;
const CASTLE_HEIGHT_CHR = .8;

function _drawSky(context:CanvasRenderingContext2D):void {
  const { width, height } = context.canvas;
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, COLOR_MEDIUM_GREY);
  sky.addColorStop(1, SKY_BOTTOM_COLOR);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
}

function _drawTitle(context:CanvasRenderingContext2D):void {
  const { width, height } = context.canvas;
  const targetHeight = height * TITLE_HEIGHT_CHR;
  context.save();
  context.font = `${targetHeight}px im-fell-english, serif`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  const { actualBoundingBoxAscent:ascent, actualBoundingBoxDescent:descent,
    actualBoundingBoxLeft:left, actualBoundingBoxRight:right } = context.measureText(TITLE_TEXT);
  const scale = Math.min(targetHeight / (ascent + descent), width / (2 * Math.max(left, right)));
  context.translate(width / 2, 0);
  context.scale(scale, scale);
  context.fillStyle = TITLE_COLOR;
  context.fillText(TITLE_TEXT, 0, ascent);
  context.restore();
}

function _drawCastle(context:CanvasRenderingContext2D, imageSet:ImageSet):void {
  const castle = imageSet.findImage(CASTLE_URL);
  assertNonNullable(castle);
  const { width, height } = context.canvas;
  const castleHeight = height * CASTLE_HEIGHT_CHR;
  const castleWidth = castleHeight * castle.image.width / castle.image.height;
  context.drawImage(castle.image, (width - castleWidth) / 2, height * CASTLE_TOP_CHR, castleWidth, castleHeight);
}

export function drawTitleScene(context:CanvasRenderingContext2D, imageSet:ImageSet|null):void {
  _drawSky(context);
  if (!imageSet) return;
  _drawTitle(context);
  _drawCastle(context, imageSet);
}