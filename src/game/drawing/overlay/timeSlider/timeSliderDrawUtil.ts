/* This file draws the timeline overlay in canvas coordinates.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { hatchRect } from "@/common/drawing/hatchUtil";
import { getPlayerSettings } from '@/settings';
import { COLOR_BLACK, COLOR_SPEECH_BUBBLE_FILL } from "@/game/drawing/drawColorConstants";
import { drawPlayPauseGlyph } from "@/game/effects/playPauseEffectUtil";
import Rect from "@/game/types/Rect";
import Point from "@/game/types/Point";
import { isPositionInRect } from "@/game/rectUtil";
import { drawTooltip, isTooltipReady } from "../../tooltipUtil";
import Timeline from "@/game/types/Timeline";
import { formatMsecsAsTimestamp } from "@/levelLoading/activityLoading/timestampUtil";
import { BOTTOM_CONTROL_STROKE_RATIO, calcBottomControlGeometry } from "./bottomControlGeometry";
import CanvasTimeSlider from "./CanvasTimeSlider";
import CanvasMarkerModel from "./types/CanvasMarkerModel";
import ItineraryEncounter from "./types/ItineraryEncounter";
import { layoutEncounterPortraits } from "./itineraryMarkerUtil";

const PLAY_PAUSE_Y_OFFSET_RATIO = .10;
const GROOVE_END_DOT_RADIUS_CHR = .005;
const THUMB_HEIGHT_CHR = .05;
const ENCOUNTER_HEIGHT_CHR = .03;
const ENCOUNTER_OUTLINE_CHR = .002;
const ENCOUNTER_PORTRAIT_BRIGHTNESS = .5;
const ROOM_ENTRY_HEIGHT_CHR = .04;
const ROOM_ENTRY_WIDTH_CHR = .002;
const RANGE_HEIGHT_CHR = .015;
const RANGE_GAP_CHR = .002;
const SPEECH_BORDER_CHR = .002;
const SPEECH_CORNER_RADIUS_CHR = .01;
const BASE_FILL = '#ffffff80';
const GROOVE_COLOR = '#3a2518';
const SCENE_HATCH_STYLE = {
  lineStyles:[{ angle:Math.PI / 4, spacing:.008, lineWeightStart:.0007, lineWeightEnd:.0007, color:GROOVE_COLOR }]
};

type FindEncounterHead = (characterId:string, skinId:string) => ImageBitmap|null;
type CheckTooltip = (rect:Rect, id:string, label:string) => void;
type SliderTooltip = { rect:Rect, id:string, label:string };
const sliderHover = new WeakMap<CanvasTimeSlider, { id:string, startedAt:number }>();

function _drawSliderTooltip(slider:CanvasTimeSlider, target:SliderTooltip|null, metaTime:number, context:CanvasRenderingContext2D) {
  const hover = sliderHover.get(slider);
  if (!target) sliderHover.delete(slider);
  else if (hover?.id !== target.id) sliderHover.set(slider, { id:target.id, startedAt:metaTime });
  else if (isTooltipReady(hover.startedAt, metaTime)) drawTooltip(target.label, target.rect, context);
}

type SliderTimeline = Pick<Timeline, 'startTime'|'endTime'|'fadeMarkerTimes'>;
const encounterLayouts = new WeakMap<CanvasMarkerModel, {
  width:number, height:number, startTime:number, endTime:number, encounters:ItineraryEncounter[]
}>();

function _timeToGrooveX(time:number, startTime:number, endTime:number, startX:number, endX:number):number {
  if (endTime === startTime) return startX;
  const fraction = Math.min(1, Math.max(0, (time - startTime) / (endTime - startTime)));
  return startX + fraction * (endX - startX);
}

function _drawHead(context:CanvasRenderingContext2D, headImage:ImageBitmap|null,
  centerX:number, centerY:number, height:number, fallbackStroke:number, brightness = 1):void {
  if (headImage) {
    const width = height * headImage.width / headImage.height;
    context.save();
    if (brightness !== 1) context.filter = `brightness(${brightness})`;
    context.drawImage(headImage, centerX - width / 2, centerY - height / 2, width, height);
    context.restore();
  } else {
    const outline = new Path2D();
    outline.arc(centerX, centerY, (height - fallbackStroke) / 2, 0, 2 * Math.PI);
    context.lineWidth = fallbackStroke;
    context.stroke(outline);
  }
}

function _drawMarkers(context:CanvasRenderingContext2D, markers:CanvasMarkerModel,
  timeToX:(time:number) => number, centerY:number, grooveStroke:number, unit:number,
  timelineStartTime:number, timelineEndTime:number, checkTooltip:CheckTooltip|undefined):void {
  const tickHeight = ROOM_ENTRY_HEIGHT_CHR * unit;
  const tickWidth = ROOM_ENTRY_WIDTH_CHR * unit;
  context.fillStyle = GROOVE_COLOR;
  for (const time of markers.roomEntryTimes) {
    if (time <= timelineStartTime || time >= timelineEndTime) continue;
    const rect = { x:timeToX(time) - tickWidth / 2, y:centerY - tickHeight / 2, width:tickWidth, height:tickHeight };
    context.fillRect(rect.x, rect.y, rect.width, rect.height);
    checkTooltip?.(rect, `room:${time}`, 'Enters a room.');
  }

  const rangeHeight = RANGE_HEIGHT_CHR * unit;
  const rangeTop = centerY - grooveStroke / 2 - RANGE_GAP_CHR * unit - rangeHeight;
  const border = SPEECH_BORDER_CHR * unit;
  for (const { startTime, endTime } of markers.speechRanges) {
    const left = timeToX(startTime);
    const width = timeToX(endTime) - left;
    checkTooltip?.({ x:left, y:rangeTop, width, height:rangeHeight }, `speech:${startTime}`, 'Speaks, thinks, or hears.');
    const radius = Math.min(SPEECH_CORNER_RADIUS_CHR * unit, width / 2);
    const outline = new Path2D();
    outline.roundRect(left, rangeTop, width, rangeHeight, radius);
    context.fillStyle = GROOVE_COLOR;
    context.fill(outline);
    if (width > 2 * border) {
      const interior = new Path2D();
      interior.roundRect(left + border, rangeTop + border, width - 2 * border, rangeHeight - 2 * border,
        radius - border);
      context.fillStyle = COLOR_SPEECH_BUBBLE_FILL;
      context.fill(interior);
    }
  }

  context.fillStyle = COLOR_BLACK;
  for (const { startTime, endTime } of markers.obscuredRanges) {
    const left = timeToX(startTime);
    context.fillRect(left, rangeTop, timeToX(endTime) - left, rangeHeight);
  }
}

function _drawEncounterPortraits(context:CanvasRenderingContext2D, encounters:ItineraryEncounter[],
  timeToX:(time:number) => number, findHead:FindEncounterHead, grooveBottom:number, baseBottom:number, unit:number,
  checkTooltip:CheckTooltip|undefined):void {
  const height = ENCOUNTER_HEIGHT_CHR * unit;
  const nearestCenterY = grooveBottom + height / 2;
  const centerYSpan = baseBottom - height / 2 - nearestCenterY;

  for (let groupStartI = 0; groupStartI < encounters.length;) {
    const { time } = encounters[groupStartI];
    let groupEndI = groupStartI + 1;
    while (groupEndI < encounters.length && encounters[groupEndI].time === time) ++groupEndI;

    const count = groupEndI - groupStartI;
    const centerX = timeToX(time);
    const lastI = groupEndI - 1;
    const stepY = centerYSpan / Math.max(1, lastI - groupStartI);
    for (let encounterI = groupStartI; encounterI < groupEndI; ++encounterI) {
      const { characterId, skinId } = encounters[encounterI];
      const head = findHead(characterId, skinId);
      const centerY = nearestCenterY + (lastI - encounterI) * stepY;
      _drawHead(context, head, centerX, centerY, height, ENCOUNTER_OUTLINE_CHR * unit, ENCOUNTER_PORTRAIT_BRIGHTNESS);
      const width = head ? height * head.width / head.height : height;
      checkTooltip?.({ x:centerX - width / 2, y:centerY - height / 2, width, height }, `encounter:${time}`,
        count === 1 ? 'Encounters this person.' : `Encounters ${count} people.`);
    }
    groupStartI = groupEndI;
  }
}

function _drawSliderTime(context:CanvasRenderingContext2D, time:number, centerX:number,
  grooveBottom:number, baseBottom:number, baseWidth:number, grooveStroke:number):void {
  const timestamp = formatMsecsAsTimestamp(time);
  const outlineWidth = grooveStroke / 4;
  context.font = `${baseBottom - grooveBottom - outlineWidth}px sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  const { actualBoundingBoxAscent, actualBoundingBoxDescent } = context.measureText(timestamp);
  const baselineY = (grooveBottom + baseBottom + actualBoundingBoxAscent - actualBoundingBoxDescent) / 2;
  context.lineJoin = 'round';
  context.lineWidth = outlineWidth;
  context.strokeStyle = COLOR_BLACK;
  context.fillStyle = '#ffffff';
  context.strokeText(timestamp, centerX, baselineY, baseWidth - grooveStroke);
  context.fillText(timestamp, centerX, baselineY, baseWidth - grooveStroke);
}

export function drawCanvasPlaybackButton(context:CanvasRenderingContext2D, rect:Readonly<Rect>, isPlaying:boolean):void {
  const { x, y, width, height } = rect;
  if (height === 0) return;
  const radius = height / 2;
  const centerX = x + width / 2;
  const centerY = y + radius;
  const stroke = height * BOTTOM_CONTROL_STROKE_RATIO;

  const base = new Path2D();
  base.arc(centerX, centerY, radius, 0, 2 * Math.PI);
  const ring = new Path2D();
  ring.arc(centerX, centerY, radius - stroke, 0, 2 * Math.PI);

  context.save();
  context.resetTransform();
  context.fillStyle = BASE_FILL;
  context.fill(base);
  context.strokeStyle = GROOVE_COLOR;
  context.lineWidth = stroke;
  context.stroke(ring);
  drawPlayPauseGlyph(context, isPlaying ? 'pause' : 'play', centerX, centerY + height * PLAY_PAUSE_Y_OFFSET_RATIO,
    height * .55, stroke);
  context.restore();
}

export function drawTimeSlider(context:CanvasRenderingContext2D, time:number, { startTime, endTime, fadeMarkerTimes }:SliderTimeline,
  headImage:ImageBitmap|null, nimbusImage:ImageBitmap, markers:CanvasMarkerModel,
  findEncounterHead:FindEncounterHead, slider:CanvasTimeSlider, metaTime:number, pointer:Point|null):void {
  const { width, height } = context.canvas;
  const { sliderRect, grooveStartX, grooveEndX, centerY, unit, grooveStroke } = calcBottomControlGeometry(width, height);
  const { x:baseLeft, y:baseTop, width:baseWidth, height:baseHeight } = sliderRect;
  if (baseHeight === 0) {
    sliderHover.delete(slider);
    return;
  }
  const baseRadius = baseHeight / 2;
  const capRadius = baseRadius - grooveStroke;
  const timeToX = (markerTime:number) => _timeToGrooveX(markerTime, startTime, endTime, grooveStartX, grooveEndX);
  const thumbX = timeToX(time);
  const pullOffset = slider.samplePullOffset(grooveEndX - grooveStartX, unit, metaTime);
  let tooltip:SliderTooltip|null = null;
  const hoverPoint:Point|null = pointer && !slider.isScrubbing ? [pointer[0] - pullOffset, pointer[1]] : null;
  const checkTooltip:CheckTooltip|undefined = hoverPoint ? (rect, id, label) => {
    if (isPositionInRect(...hoverPoint, rect)) tooltip = { rect:{ ...rect, x:rect.x + pullOffset }, id, label };
  } : undefined;
  if (hoverPoint && Math.hypot(hoverPoint[0] - Math.max(grooveStartX, Math.min(grooveEndX, hoverPoint[0])),
    hoverPoint[1] - centerY) <= baseRadius) {
    tooltip = { rect:{ ...sliderRect, x:hoverPoint[0] + pullOffset, width:0 }, id:'groove',
      label:hoverPoint[0] < thumbX ? 'Move to this earlier point in time.' : 'Move to this later point in time.' };
  }
  let layout = encounterLayouts.get(markers);
  if (!layout || layout.width !== width || layout.height !== height || layout.startTime !== startTime || layout.endTime !== endTime) {
    const encounters = layoutEncounterPortraits(markers.encounters, timeToX, ({ characterId, skinId }) => {
      const head = findEncounterHead(characterId, skinId);
      return ENCOUNTER_HEIGHT_CHR * unit * (head ? head.width / head.height : 1);
    });
    layout = { width, height, startTime, endTime, encounters };
    encounterLayouts.set(markers, layout);
  }

  const base = new Path2D();
  base.roundRect(baseLeft, baseTop, baseWidth, baseHeight, baseRadius);

  const straightGroove = new Path2D();
  straightGroove.moveTo(grooveStartX, centerY);
  straightGroove.lineTo(grooveEndX, centerY);
  const grooveEnds = new Path2D();
  if (grooveStartX === grooveEndX) {
    grooveEnds.arc(grooveStartX, centerY, capRadius, 0, 2 * Math.PI);
    grooveEnds.closePath();
  } else {
    grooveEnds.moveTo(grooveStartX, centerY + capRadius);
    grooveEnds.arc(grooveStartX, centerY, capRadius, Math.PI / 2, 3 * Math.PI / 2);
    grooveEnds.moveTo(grooveEndX, centerY - capRadius);
    grooveEnds.arc(grooveEndX, centerY, capRadius, -Math.PI / 2, Math.PI / 2);
  }

  const endDots = new Path2D();
  const dotRadius = GROOVE_END_DOT_RADIUS_CHR * unit;
  for (const centerX of [grooveStartX, grooveEndX]) {
    endDots.moveTo(centerX + dotRadius, centerY);
    endDots.arc(centerX, centerY, dotRadius, 0, 2 * Math.PI);
  }

  context.save();
  context.resetTransform();
  context.globalAlpha *= slider.sampleOpacity(metaTime);
  context.translate(pullOffset, 0);
  context.fillStyle = BASE_FILL;
  context.fill(base);

  context.strokeStyle = GROOVE_COLOR;
  context.lineWidth = grooveStroke;
  context.lineCap = 'butt';
  context.stroke(straightGroove);
  context.stroke(grooveEnds);

  context.fillStyle = GROOVE_COLOR;
  context.fill(endDots);
  for (let markerI = 0; markerI < fadeMarkerTimes.length; markerI += 2) {
    const left = timeToX(fadeMarkerTimes[markerI]);
    const right = timeToX(fadeMarkerTimes[markerI + 1] ?? endTime);
    hatchRect({ x:left, y:baseTop, width:right - left, height:baseHeight }, SCENE_HATCH_STYLE, context);
  }
  _drawMarkers(context, markers, timeToX, centerY, grooveStroke, unit, startTime, endTime, checkTooltip);
  _drawEncounterPortraits(context, layout.encounters, timeToX, findEncounterHead,
    centerY + grooveStroke / 2, baseTop + baseHeight, unit, checkTooltip);
  checkTooltip?.({ x:thumbX - baseRadius, y:baseTop, width:baseHeight, height:baseHeight }, 'thumb',
    'The current point in time.');

  context.save();
  context.translate(thumbX, centerY);
  context.rotate(slider.updateThumbRotation((thumbX - grooveStartX) / baseRadius, metaTime));
  context.drawImage(nimbusImage, -baseRadius, -baseRadius, baseHeight, baseHeight);
  _drawHead(context, headImage, 0, 0, THUMB_HEIGHT_CHR * unit, grooveStroke);
  context.restore();

  if (getPlayerSettings().showTimeOnSlider) {
    _drawSliderTime(context, time, baseLeft + baseWidth / 2, centerY + grooveStroke / 2,
      baseTop + baseHeight, baseWidth, grooveStroke);
  }
  context.restore();
  _drawSliderTooltip(slider, tooltip, metaTime, context);
}