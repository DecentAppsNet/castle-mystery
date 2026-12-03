/* This file draws the title screen's canvas scene.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */
/* v8 ignore file -- Title canvas appearance is verified visually. @preserve */

import { assertNonNullable } from 'decent-portal';
import { PageWriter } from '@/book';
import { rand } from '@/common/randUtil';
import { ImageSet } from '@/imageLoading';
import { COLOR_MEDIUM_GREY } from '@/game/drawing/drawColorConstants';
import Rect from '@/game/types/Rect';
import { CASTLE_URL, CLOUD_URLS } from './titleImageUrls';

const SKY_BOTTOM_COLOR = '#000000';
const TITLE_COLOR = '#ffffff';
const TITLE_TEXT = 'Castle Mystery';
const TITLE_HEIGHT_CHR = .2;
const CASTLE_TOP_CHR = .2;
const CASTLE_HEIGHT_CHR = .8;
const MENU_TOP_PERCENT = 18;
const MENU_LABELS = ['Continue', 'New Game', 'Tutorial', 'About', 'Settings'];
const CLOUD_1_HEIGHT_CHR = .11;
const CLOUD_2_HEIGHT_CHR = .22;
const CLOUD_3_HEIGHT_CHR = .27;
const CLOUD_4_HEIGHT_CHR = .13;
const CLOUD_5_HEIGHT_CHR = .17;
const CLOUD_6_HEIGHT_CHR = .22;
const CLOUD_HEIGHTS_CHR = [CLOUD_1_HEIGHT_CHR, CLOUD_2_HEIGHT_CHR, CLOUD_3_HEIGHT_CHR,
  CLOUD_4_HEIGHT_CHR, CLOUD_5_HEIGHT_CHR, CLOUD_6_HEIGHT_CHR];
const CLOUD_TOPS_CHR = [.5, .6, .7, .7, .8, .8];

let clouds:ReturnType<typeof _placeClouds>|null = null;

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

function _drawCastle(context:CanvasRenderingContext2D, imageSet:ImageSet):Rect {
  const castle = imageSet.findImage(CASTLE_URL);
  assertNonNullable(castle);
  const { width, height } = context.canvas;
  const castleHeight = height * CASTLE_HEIGHT_CHR;
  const castleWidth = castleHeight * castle.image.width / castle.image.height;
  const rect = { x:(width - castleWidth) / 2, y:height * CASTLE_TOP_CHR, width:castleWidth, height:castleHeight };
  context.drawImage(castle.image, rect.x, rect.y, rect.width, rect.height);
  return rect;
}

function _drawMenu(context:CanvasRenderingContext2D, imageSet:ImageSet, castleRect:Rect):void {
  const writer = new PageWriter(castleRect, imageSet, context);
  writer.setFontSize('l');
  writer.jump(0, MENU_TOP_PERCENT);
  MENU_LABELS.forEach((label, index) => writer.addTextLine(label, 'center', index === 0 ? 'yellow' : 'white'));
}

function _placePair(first:Rect, second:Rect, widthChr:number):void {
  const spareWidth = widthChr - first.width - second.width;
  if (spareWidth < 0) return;
  const [left, right] = rand() < .5 ? [first, second] : [second, first];
  const firstOffset = rand() * spareWidth;
  const secondOffset = rand() * spareWidth;
  left.x = Math.min(firstOffset, secondOffset);
  right.x = left.width + Math.max(firstOffset, secondOffset);
}

function _placeClouds(imageSet:ImageSet, widthChr:number) {
  const clouds = CLOUD_URLS.map((url, index) => {
    const asset = imageSet.findImage(url);
    assertNonNullable(asset);
    const { image } = asset;
    const height = CLOUD_HEIGHTS_CHR[index];
    const width = height * image.width / image.height;
    const slack = widthChr - width;
    return { image, rect:{ x:slack < 0 ? slack / 2 : rand() * slack, y:CLOUD_TOPS_CHR[index], width, height } };
  });
  _placePair(clouds[2].rect, clouds[3].rect, widthChr);
  _placePair(clouds[4].rect, clouds[5].rect, widthChr);
  return clouds;
}

function _drawCloudLayer(context:CanvasRenderingContext2D, clouds:ReturnType<typeof _placeClouds>, firstIndex:number):void {
  const scale = context.canvas.height;
  for (let index = firstIndex; index < clouds.length; index += 2) {
    const { image, rect } = clouds[index];
    context.drawImage(image, rect.x * scale, rect.y * scale, rect.width * scale, rect.height * scale);
  }
}

export function resetTitleClouds():void {
  clouds = null;
}

export function drawTitleScene(context:CanvasRenderingContext2D, imageSet:ImageSet|null):void {
  _drawSky(context);
  const { width, height } = context.canvas;
  if (!imageSet || !width || !height) return;

  clouds ??= _placeClouds(imageSet, width / height);
  _drawTitle(context);
  _drawCloudLayer(context, clouds, 0);
  const castleRect = _drawCastle(context, imageSet);
  _drawMenu(context, imageSet, castleRect);
  _drawCloudLayer(context, clouds, 1);
}