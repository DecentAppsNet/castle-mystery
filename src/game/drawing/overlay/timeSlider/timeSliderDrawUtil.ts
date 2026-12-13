/* This file draws the read-only timeline overlay in canvas coordinates.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

const BASE_HEIGHT_CHR = .05;
const BASE_MARGIN_CHR = .01;
const GROOVE_INSET_CHR = .025;
const GROOVE_STROKE_CHR = .005;
const GROOVE_END_DOT_RADIUS_CHR = .005;
const THUMB_HEIGHT_CHR = .045;
const BASE_FILL = '#ffffff80';
const GROOVE_COLOR = '#3a2518';

export const TIME_SLIDER_BOTTOM_RATIO = BASE_HEIGHT_CHR + BASE_MARGIN_CHR;

function _timeToGrooveX(time:number, startTime:number, endTime:number, startX:number, endX:number):number {
  if (endTime === startTime) return startX;
  const fraction = Math.min(1, Math.max(0, (time - startTime) / (endTime - startTime)));
  return startX + fraction * (endX - startX);
}

function _drawThumb(context:CanvasRenderingContext2D, headImage:ImageBitmap|null,
  centerX:number, centerY:number, height:number, fallbackStroke:number):void {
  if (headImage) {
    const width = height * headImage.width / headImage.height;
    context.drawImage(headImage, centerX - width / 2, centerY - height / 2, width, height);
  } else {
    const outline = new Path2D();
    outline.arc(centerX, centerY, (height - fallbackStroke) / 2, 0, 2 * Math.PI);
    context.stroke(outline);
  }
}

export function drawTimeSlider(context:CanvasRenderingContext2D, time:number, startTime:number, endTime:number,
  headImage:ImageBitmap|null):void {
  const { width, height } = context.canvas;
  const minimumWidthChr = 2 * (BASE_MARGIN_CHR + GROOVE_INSET_CHR) + GROOVE_STROKE_CHR;
  const unit = Math.min(height, width / minimumWidthChr);
  const margin = BASE_MARGIN_CHR * unit;
  const baseHeight = BASE_HEIGHT_CHR * unit;
  const baseRadius = baseHeight / 2;
  const baseTop = height - margin - baseHeight;
  const centerY = baseTop + baseRadius;
  const grooveStartX = margin + GROOVE_INSET_CHR * unit;
  const grooveEndX = width - grooveStartX;
  const grooveStroke = GROOVE_STROKE_CHR * unit;
  const capRadius = baseRadius - grooveStroke;

  const base = new Path2D();
  base.roundRect(margin, baseTop, width - 2 * margin, baseHeight, baseRadius);

  const groove = new Path2D();
  groove.moveTo(grooveStartX, centerY);
  groove.lineTo(grooveEndX, centerY);
  groove.moveTo(grooveStartX, centerY + capRadius);
  groove.arc(grooveStartX, centerY, capRadius, Math.PI / 2, 3 * Math.PI / 2);
  groove.moveTo(grooveEndX, centerY - capRadius);
  groove.arc(grooveEndX, centerY, capRadius, -Math.PI / 2, Math.PI / 2);

  const endDots = new Path2D();
  const dotRadius = GROOVE_END_DOT_RADIUS_CHR * unit;
  for (const centerX of [grooveStartX, grooveEndX]) {
    endDots.moveTo(centerX + dotRadius, centerY);
    endDots.arc(centerX, centerY, dotRadius, 0, 2 * Math.PI);
  }

  context.save();
  context.resetTransform();
  context.fillStyle = BASE_FILL;
  context.fill(base);
  context.strokeStyle = GROOVE_COLOR;
  context.lineWidth = grooveStroke;
  context.lineCap = 'butt';
  context.stroke(groove);
  context.fillStyle = GROOVE_COLOR;
  context.fill(endDots);
  const thumbX = _timeToGrooveX(time, startTime, endTime, grooveStartX, grooveEndX);
  _drawThumb(context, headImage, thumbX, centerY, THUMB_HEIGHT_CHR * unit, grooveStroke);
  context.restore();
}