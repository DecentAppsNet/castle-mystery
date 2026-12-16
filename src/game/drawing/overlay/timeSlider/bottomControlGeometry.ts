/* This file calculates bottom overlay control geometry in canvas coordinates.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { interpolateNumber } from "@/common/numberUtil";
import Rect from "@/game/types/Rect";

const BASE_HEIGHT_CHR = .07;
const BASE_MARGIN_CHR = .01;
const CONTROL_GAP_CHR = .01;
const GROOVE_STROKE_CHR = .005;

export const TIME_SLIDER_BOTTOM_RATIO = BASE_HEIGHT_CHR + BASE_MARGIN_CHR;

export function calcBottomControlGeometry(width:number, height:number, legacyWidth?:number) {
  const isLegacy = legacyWidth !== undefined;
  const minimumWidthChr = 2 * BASE_MARGIN_CHR + BASE_HEIGHT_CHR + GROOVE_STROKE_CHR
    + (isLegacy ? 0 : BASE_HEIGHT_CHR + CONTROL_GAP_CHR);
  const unit = Math.min(height, width / minimumWidthChr);
  const baseHeight = BASE_HEIGHT_CHR * unit;
  const margin = BASE_MARGIN_CHR * unit;
  const baseTop = height - margin - baseHeight;
  const centerX = width / 2;
  const centerY = baseTop + baseHeight / 2;
  const playbackLeft = isLegacy ? (width - baseHeight) / 2 : margin;
  const playbackRect:Rect = { x:playbackLeft, y:baseTop, width:baseHeight, height:baseHeight };

  const sliderLeft = isLegacy ? interpolateNumber(playbackLeft, margin, legacyWidth)
    : playbackLeft + baseHeight + CONTROL_GAP_CHR * unit;
  const sliderWidth = isLegacy ? width - 2 * sliderLeft : width - margin - sliderLeft;
  const sliderRect:Rect = { x:sliderLeft, y:baseTop, width:sliderWidth, height:baseHeight };
  const grooveStartX = legacyWidth === 0 ? centerX : sliderLeft + Math.min(baseHeight, sliderWidth) / 2;
  const grooveEndX = isLegacy ? width - grooveStartX : Math.max(grooveStartX, width - margin - baseHeight / 2);
  return { playbackRect, sliderRect, grooveStartX, grooveEndX, centerY, unit,
    grooveStroke:GROOVE_STROKE_CHR * unit, expandedGrooveStartX:isLegacy ? margin + baseHeight / 2 : grooveStartX };
}