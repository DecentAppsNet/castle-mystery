/* This file draws the title screen's lettering.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */
/* v8 ignore file -- Title canvas appearance is verified visually. @preserve */

import { createScratchCanvas, getScratchCanvasContext2d } from '@/game/drawing/canvasSurfaceUtil';

const TITLE_TEXT = 'Castle Mystery';
const TITLE_HEIGHT_CHR = .3;
const FILIGREE_PERIOD_MSECS = 8500;
const DIAGONAL_FILIGREE_PERIOD_MSECS = 13000;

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

function _renderLayeredFiligreePattern(context:InnerContext, metaTime:number):void {
  const { width, height } = context.canvas;
  context.globalAlpha = .5;
  context.fillStyle = '#97899dae';
  context.fillRect(0, 0, width, height);
  context.globalAlpha = 1;
  context.lineCap = 'round';
  context.lineJoin = 'round';

  const layers = [
    { period:FILIGREE_PERIOD_MSECS, rowHeight:height / 3, rise:0,
      outline:'#45354d99', highlight:'#e1dcd5bc' },
    { period:DIAGONAL_FILIGREE_PERIOD_MSECS, rowHeight:height / 2.6, rise:2,
      outline:'#3f355366', highlight:'#dadbf199' }
  ];
  for (const { period, rowHeight, rise, outline, highlight } of layers) {
    const cycle = (metaTime % period) / period;
    const sinePulse = Math.sin(cycle * 2 * Math.PI);
    const tileWidth = rowHeight * 1.44;
    for (let row = -1; ; row++) {
      const y = (row + .5 - rise * cycle) * rowHeight;
      if (y > height + rowHeight) break;
      const phase = 2 * Math.PI * (cycle + y / height);
      const turn = 2 * Math.PI * (1.1 + .14 * Math.sin(phase));
      const offset = (cycle + (row % 2 === 0 ? 0 : .5)) % 1;
      for (let x = (offset - 1) * tileWidth; x < width; x += tileWidth) {
        for (const direction of [-1, 1]) {
          context.save();
          context.translate(x + tileWidth / 2, y);
          context.scale(direction * rowHeight, direction * rowHeight);
          context.beginPath();
          for (let step = 0; step <= 40; step++) {
            const progress = step / 40;
            const angle = (progress - 1) * turn + sinePulse;
            const radius = .035 + .37 * progress + ((sinePulse + 1) * .1);
            const curlX = .27 - Math.cos(angle) * radius;
            const curlY = -.11 + Math.sin(angle) * radius;
            if (step === 0) context.moveTo(curlX, curlY);
            else context.lineTo(curlX, curlY);
          }
          context.strokeStyle = outline;
          context.lineWidth = .16;
          context.stroke();
          context.strokeStyle = highlight;
          context.lineWidth = .324;
          context.stroke();
          context.restore();
        }
      }
    }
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
  _renderLayeredFiligreePattern(patternContext, metaTime);
  patternContext.restore();
  patternContext.save();
  patternContext.globalCompositeOperation = 'destination-in';
  patternContext.drawImage(mask, 0, 0);
  patternContext.restore();
  context.drawImage(patternContext.canvas, 0, 0);
}