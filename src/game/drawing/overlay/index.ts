import { ImageSet } from "@/imageLoading";
import ControlLayout from "@/canvasControls/types/ControlLayout";
import { createLayout, findControlAtPoint, findControlRect } from "@/canvasControls";
import { drawOverlayIcons, updateOverlayIconsLayout } from "./iconUtil";
import { assert, assertNonNullable } from "decent-portal";
import OverlayControlId from "./types/OverlayControlId";
import GameState from "../../types/GameState";
import { getHeadImageUrl } from "../../characterBody";
import { drawDiscoveryCounters, getPeakDiscoveryIconSize } from "./discoveryCounterDrawUtil";
import { drawTimeSlider } from "./timeSlider/timeSliderDrawUtil";
export { initializeDiscoveryCounterAnimations } from "./discoveryCounterDrawUtil";
export { BOOK_ICON_IMAGE_URL, GEAR_ICON_IMAGE_URL, ROOM_DISCOVERY_ICON_URL, UNKNOWN_CHARACTER_ICON_URL, UNKNOWN_ITEM_ICON_URL } from "./overlayIconUrls";
export { createItineraryMarkerModel } from "./timeSlider/itineraryMarkerUtil";
export { getOrCreateCanvasMarkers } from "./timeSlider/canvasMarkerCache";
export { TIME_SLIDER_BOTTOM_RATIO } from "./timeSlider/timeSliderDrawUtil";

// The singleton is fine as long as the game isn't rendered with multiple instances.
let theLayout:ControlLayout|null = null;

function _updateTheLayoutAsNeeded(canvasWidth:number, canvasHeight:number, imageSet:ImageSet) {
  // If canvas width/height the same, an existing layout can be reused.
  if (theLayout && theLayout.canvasWidth === canvasWidth && theLayout.canvasHeight === canvasHeight) return;
  
  // It is possible for the imageSet instance to change or for its membership of images to change, 
  // but all images currently used for layout are UI assets with fixed dimensions. The moment this changes,
  // (e.g. layout calculation rely on knowing dimensions of character heads for the current level) the check for
  // changes should also check for changes in imageSet to trigger layout recalcs.

  theLayout = createLayout(canvasWidth, canvasHeight);
  updateOverlayIconsLayout(theLayout, imageSet);
}

export function getOverlayBottom(canvasWidth:number, canvasHeight:number, imageSet:ImageSet):number {
  _updateTheLayoutAsNeeded(canvasWidth, canvasHeight, imageSet);
  assertNonNullable(theLayout);
  const { y, height } = findControlRect(theLayout, 'book');
  return Math.ceil(y + (height + Math.max(height, getPeakDiscoveryIconSize(height))) / 2);
}

export function drawOverlay(gameState:GameState, context:CanvasRenderingContext2D, metaTime:number):void {
  const { imageSet } = gameState;
  _updateTheLayoutAsNeeded(context.canvas.width, context.canvas.height, imageSet);
  assertNonNullable(theLayout);
  const { activeCharacter } = gameState.timelineSnapshot;
  const headImageUrl = getHeadImageUrl(activeCharacter.rootBodyPart);
  const headImage = headImageUrl === null ? null : imageSet.findImage(headImageUrl)?.image ?? null;
  assert(headImageUrl === null || headImage !== null);
  drawTimeSlider(context, gameState.time, gameState.timeline.startTime, gameState.timeline.endTime, headImage);
  drawOverlayIcons(theLayout, imageSet, context);
  drawDiscoveryCounters(gameState, findControlRect(theLayout, 'book'), context, metaTime);
}

export function findOverlayControlAtPoint(canvasX:number, canvasY:number):OverlayControlId|null {
  // Not worth adding more handling to cover this edge case. Just wait for drawOverlay() to get called.
  if (!theLayout) return null; 

  // Also not worth handling the edge case where canvas dimensions change immediately before this call.
  // The layout will be stale for a period of time imperceptible to a human.

  const controlId = findControlAtPoint(theLayout, canvasX, canvasY);
  assert(controlId === null || controlId === 'book' || controlId === 'gear');
  return controlId;
}