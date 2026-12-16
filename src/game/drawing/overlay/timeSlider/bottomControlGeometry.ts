/* This file calculates bottom overlay control geometry in canvas coordinates.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { interpolateNumber } from "@/common/numberUtil";
import Rect from "@/game/types/Rect";

const BASE_HEIGHT_CHR = .07;
const BASE_MARGIN_CHR = .01;
const CONTROL_GAP_CHR = .01;
const GROOVE_STROKE_CHR = .005;

export const TIME_SLIDER_BOTTOM_RATIO = BASE_HEIGHT_CHR + BASE_MARGIN_CHR;
export const BOTTOM_CONTROL_STROKE_RATIO = GROOVE_STROKE_CHR / BASE_HEIGHT_CHR;

export function calcBottomControlGeometry(width:number, height:number, legacyWidth = 1) {
  const minimumWidthChr = 2 * BASE_MARGIN_CHR + 2 * BASE_HEIGHT_CHR + CONTROL_GAP_CHR + GROOVE_STROKE_CHR;
  const unit = Math.min(height, width / minimumWidthChr);
  const baseHeight = BASE_HEIGHT_CHR * unit;
  const margin = BASE_MARGIN_CHR * unit;
  const baseTop = height - margin - baseHeight;
  const centerY = baseTop + baseHeight / 2;
  const playbackRect:Rect = { x:margin, y:baseTop, width:baseHeight, height:baseHeight };

  const expandedLeft = margin + baseHeight + CONTROL_GAP_CHR * unit;
  const expandedRight = width - margin;
  const expandedGrooveStartX = expandedLeft + baseHeight / 2;
  const inset = (expandedRight - expandedLeft - baseHeight) / 2;
  const sliderLeft = interpolateNumber(expandedLeft + inset, expandedLeft, legacyWidth);
  const sliderWidth = interpolateNumber(baseHeight, expandedRight - expandedLeft, legacyWidth);
  const sliderRect:Rect = { x:sliderLeft, y:baseTop, width:sliderWidth, height:baseHeight };
  const grooveStartX = sliderLeft + baseHeight / 2;
  const grooveEndX = grooveStartX + Math.max(0, sliderWidth - baseHeight);
  return { playbackRect, sliderRect, grooveStartX, grooveEndX, centerY, unit,
    grooveStroke:GROOVE_STROKE_CHR * unit, expandedGrooveStartX };
}