/* This file draws the read-only timeline overlay in canvas coordinates.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

const BASE_HEIGHT_CHR = .05;
const BASE_MARGIN_CHR = .01;
const GROOVE_INSET_CHR = .025;
const GROOVE_STROKE_CHR = .005;
const GROOVE_END_DOT_RADIUS_CHR = .005;
const BASE_FILL = '#ffffff80';
const GROOVE_COLOR = '#3a2518';

export function drawTimeSlider(context:CanvasRenderingContext2D):void {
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
  context.restore();
}