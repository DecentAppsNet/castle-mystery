/* This file draws the title screen's lettering.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */
/* v8 ignore file -- Title canvas appearance is verified visually. @preserve */

import { createScratchCanvas, getScratchCanvasContext2d } from '@/game/drawing/canvasSurfaceUtil';

const TITLE_COLOR = '#ccc6';
const STRIPE_COLOR = '#fffB';
const TITLE_TEXT = 'Castle Mystery';
const TITLE_HEIGHT_CHR = .3;
const STRIPE_HEIGHT_RATIO = 1 / 12;
const STRIPE_SCROLL_PERIOD_MSECS = 800;

type ScratchCanvas = HTMLCanvasElement|OffscreenCanvas;
type InnerContext = CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D;
let titleLayers:{ width:number; height:number; mask:ScratchCanvas; patternContext:InnerContext }|null = null;

function _createTitleMask(width:number, height:number):ScratchCanvas {
  const targetHeight = height * TITLE_HEIGHT_CHR;
  const mask = createScratchCanvas(width, Math.ceil(targetHeight));
  const context = getScratchCanvasContext2d(mask);
  context.font = `${targetHeight}px im-fell-english, serif`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  const { actualBoundingBoxAscent:ascent, actualBoundingBoxDescent:descent,
    actualBoundingBoxLeft:left, actualBoundingBoxRight:right } = context.measureText(TITLE_TEXT);
  const scale = Math.min(targetHeight / (ascent + descent), width / (2 * Math.max(left, right)));
  context.translate(width / 2, 0);
  context.scale(scale, scale);
  context.fillStyle = '#fff';
  context.fillText(TITLE_TEXT, 0, ascent);
  return mask;
}

function _renderStripedPattern(context:InnerContext, metaTime:number):void {
  const { width, height } = context.canvas;
  const stripeHeight = Math.max(1, Math.round(height * STRIPE_HEIGHT_RATIO));
  const repeatHeight = 2 * stripeHeight;
  const offset = Math.floor(metaTime % STRIPE_SCROLL_PERIOD_MSECS / STRIPE_SCROLL_PERIOD_MSECS * repeatHeight);
  context.fillStyle = TITLE_COLOR;
  context.fillRect(0, 0, width, height);
  context.fillStyle = STRIPE_COLOR;
  for (let y = offset - repeatHeight; y < height; y += repeatHeight) {
    context.clearRect(0, y, width, stripeHeight);
    context.fillRect(0, y, width, stripeHeight);
  }
}

export function drawTitleText(context:CanvasRenderingContext2D, metaTime:number):void {
  const { width, height } = context.canvas;
  if (!width || !height) return;
  if (titleLayers?.width !== width || titleLayers.height !== height) {
    const mask = _createTitleMask(width, height);
    const patternContext = getScratchCanvasContext2d(createScratchCanvas(mask.width, mask.height));
    titleLayers = { width, height, mask, patternContext };
  }
  const { mask, patternContext } = titleLayers;
  patternContext.clearRect(0, 0, mask.width, mask.height);
  patternContext.save();
  _renderStripedPattern(patternContext, metaTime);
  patternContext.restore();
  patternContext.save();
  patternContext.globalCompositeOperation = 'destination-in';
  patternContext.drawImage(mask, 0, 0);
  patternContext.restore();
  context.drawImage(patternContext.canvas, 0, 0);
}