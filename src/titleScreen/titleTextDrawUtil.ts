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
const FILIGREE_PERIOD_MSECS = 6500;
const DIAGONAL_FILIGREE_PERIOD_MSECS = 11000;
const MAZE_CHANGE_MSECS = 1800;
const MAZE_BLEND_MSECS = 450;
const TITLE_PATTERN = 'layeredFiligree';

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

function _renderFiligreePattern(context:InnerContext, metaTime:number):void {
  const { width, height } = context.canvas;
  const tileWidth = height * .48;
  const rowHeight = height / 3;
  const cycle = (metaTime % FILIGREE_PERIOD_MSECS) / FILIGREE_PERIOD_MSECS;
  const phase = cycle * 2 * Math.PI;
  context.fillStyle = TITLE_COLOR;
  context.fillRect(0, 0, width, height);
  context.lineCap = 'round';
  context.lineJoin = 'round';

  for (let row = 0; row < 3; row++) {
    const rowPhase = phase + row * 2 * Math.PI / 3;
    const offset = ((row / 2 + (row === 1 ? -cycle : cycle)) % 1 + 1) % 1;
    for (let x = (offset - 1) * tileWidth; x < width; x += tileWidth) {
      for (const direction of [-1, 1]) {
        context.save();
        context.translate(x + tileWidth / 2, (row + .5) * rowHeight);
        context.scale(direction * rowHeight, direction * rowHeight);
        const turn = 2 * Math.PI * (1.1 + .14 * Math.sin(rowPhase));
        context.beginPath();
        for (let step = 0; step <= 40; step++) {
          const progress = step / 40;
          const angle = (progress - 1) * turn;
          const radius = .035 + .37 * progress;
          const curlX = .27 - Math.cos(angle) * radius;
          const curlY = -.11 + Math.sin(angle) * radius;
          if (step === 0) context.moveTo(curlX, curlY);
          else context.lineTo(curlX, curlY);
        }
        context.strokeStyle = '#553449b3';
        context.lineWidth = .068;
        context.stroke();
        context.strokeStyle = '#ffe7b9ef';
        context.lineWidth = .029;
        context.stroke();
        context.beginPath();
        context.moveTo(-.04, -.11);
        context.quadraticCurveTo(.04, -.34, .19, -.32);
        context.quadraticCurveTo(.16, -.15, -.04, -.11);
        context.fillStyle = '#ffe7b9c9';
        context.fill();
        context.restore();
      }
    }
  }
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
            const angle = (progress - 1) * turn;
            const radius = .035 + .37 * progress;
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

const mazeRoutes = [
  [[0, 3], [1, 3], [1, 1], [5, 1], [5, 5], [2, 5], [2, 2], [4, 2], [4, 4], [3, 4], [3, 3]],
  [[3, 0], [3, 1], [1, 1], [1, 5], [5, 5], [5, 2], [4, 2], [4, 4], [2, 4], [2, 2], [3, 2], [3, 3]]
] as const;

function _drawMazeTile(context:InnerContext, variant:number, opacity:number):void {
  context.save();
  context.globalAlpha = opacity;
  context.rotate((variant % 4) * Math.PI / 2);
  const route = mazeRoutes[Math.floor(variant / 4) % mazeRoutes.length];
  context.beginPath();
  context.moveTo(route[0][0] - 3, route[0][1] - 3);
  for (const [x, y] of route.slice(1)) context.lineTo(x - 3, y - 3);
  context.lineWidth = .68;
  context.strokeStyle = '#291d34';
  context.stroke();
  context.lineWidth = .35;
  context.strokeStyle = '#f1c58f';
  context.stroke();
  context.fillStyle = '#9ad8ca';
  context.fillRect(-.18, -.18, .36, .36);
  context.restore();
}

function _renderMazePattern(context:InnerContext, metaTime:number):void {
  const { width, height } = context.canvas;
  const tileSize = height / 4;
  const unit = tileSize / 6;
  context.fillStyle = '#584055ed';
  context.fillRect(0, 0, width, height);
  context.lineJoin = 'miter';
  context.lineCap = 'square';

  for (let row = 0; row < 4; row++) {
    const startX = row % 2 ? -tileSize / 2 : 0;
    for (let column = 0, x = startX; x < width; column++, x += tileSize) {
      const tileTime = metaTime + (column * 277 + row * 431) % MAZE_CHANGE_MSECS;
      const generation = Math.floor(tileTime / MAZE_CHANGE_MSECS);
      const blend = Math.min(1, tileTime % MAZE_CHANGE_MSECS / MAZE_BLEND_MSECS);
      const variant = column * 3 + row * 5 + generation * 3;
      context.save();
      context.translate(x + tileSize / 2, (row + .5) * tileSize);
      context.scale(unit, unit);
      if (blend < 1) _drawMazeTile(context, variant - 3 + 8, 1 - blend);
      _drawMazeTile(context, variant, blend);
      context.restore();
    }
  }
}

const riverColors = ['#850285', '#979797', '#9c9c9b', '#aeadab', '#b7b6b4', '#898988'];

function _renderRiverPattern(context:InnerContext, metaTime:number):void {
  const { width, height } = context.canvas;
  const time = metaTime / 1000;
  const sampleCount = Math.max(24, Math.ceil(width / (height * .15)));
  context.globalAlpha = .2;
  context.fillStyle = '#aeadae';
  context.fillRect(0, 0, width, height);

  for (const [band, color] of riverColors.entries()) {
    const phase = band * 1.9;
    const drift = time * (.17 + band * .023);
    const slope = .25 * Math.sin(phase);
    const bandWidth = .075 + (band % 3) * .023;
    const samples = Array.from({ length:sampleCount + 1 }, (_, index) => {
      const across = index / sampleCount;
      const x = across * width;
      const flow = x / height;
      return { x,
        center:height * ((band + .35) / riverColors.length + (across - .5) * slope
          + .135 * Math.sin(flow * .68 - drift + phase)
          + .045 * Math.sin(flow * 1.35 - drift * .65 - phase)),
        halfWidth:height * bandWidth * (1 + .4 * Math.sin(flow * .84 - drift + phase)) };
    });

    context.fillStyle = color;
    for (const feather of [1, .8, .6, .4]) {
      context.globalAlpha = .5;
      context.beginPath();
      context.moveTo(0, samples[0].center - samples[0].halfWidth * feather);
      for (const { x, center, halfWidth } of samples) context.lineTo(x, center - halfWidth * feather);
      for (let index = samples.length - 1; index >= 0; index--) {
        const { x, center, halfWidth } = samples[index];
        context.lineTo(x, center + halfWidth * feather);
      }
      context.closePath();
      context.fill();
    }
  }
}

const titlePatternRenderers = {
  stripes:_renderStripedPattern, filigree:_renderFiligreePattern, layeredFiligree:_renderLayeredFiligreePattern,
  maze:_renderMazePattern, river:_renderRiverPattern
};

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
  titlePatternRenderers[TITLE_PATTERN](patternContext, metaTime);
  patternContext.restore();
  patternContext.save();
  patternContext.globalCompositeOperation = 'destination-in';
  patternContext.drawImage(mask, 0, 0);
  patternContext.restore();
  context.drawImage(patternContext.canvas, 0, 0);
}