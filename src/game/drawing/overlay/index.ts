import { ImageSet } from "@/imageLoading";
import ControlLayout from "@/canvasControls/types/ControlLayout";
import { createLayout, findControlAtPoint, findControlRect, updateControlRect } from "@/canvasControls";
import { drawOverlayIcons, updateOverlayIconsLayout } from "./iconUtil";
import { assert, assertNonNullable } from "decent-portal";
import OverlayControlId from "./types/OverlayControlId";
import GameState from "@/game/types/GameState";
import Point from "@/game/types/Point";
import { getHeadImageUrlForSkin } from "@/game/characterBody";
import { drawDiscoveryCounters, getPeakDiscoveryIconSize } from "./discoveryCounterDrawUtil";
import { calcBottomControlGeometry, drawCanvasPlaybackButton, drawTimeSlider, getPreparedCanvasTimeSlider } from "./timeSlider";
import { CHARACTER_SELECTION_NIMBUS_IMAGE_URL } from "@/common/builtInImageUrls";
import { drawTooltip, isTooltipReady } from "../tooltipUtil";
export { initializeDiscoveryCounterAnimations } from "./discoveryCounterDrawUtil";
export { BOOK_ICON_IMAGE_URL, GEAR_ICON_IMAGE_URL, ROOM_DISCOVERY_ICON_URL, UNKNOWN_CHARACTER_ICON_URL, UNKNOWN_ITEM_ICON_URL } from "./overlayIconUrls";
export { calcBottomControlGeometry, CanvasTimeSlider, prepareCanvasTimeSlider, TIME_SLIDER_BOTTOM_RATIO } from "./timeSlider";

// The singleton is fine as long as the game isn't rendered with multiple instances.
let theLayout:ControlLayout|null = null;
const buttonHoverByGameState = new WeakMap<GameState, { id:OverlayControlId, startedAt:number }>();

function _updateTheLayoutAsNeeded(canvasWidth:number, canvasHeight:number, imageSet:ImageSet) {
  // If canvas width/height the same, an existing layout can be reused.
  if (theLayout && theLayout.canvasWidth === canvasWidth && theLayout.canvasHeight === canvasHeight) return;
  
  // It is possible for the imageSet instance to change or for its membership of images to change, 
  // but all images currently used for layout are UI assets with fixed dimensions. The moment this changes,
  // (e.g. layout calculation rely on knowing dimensions of character heads for the current level) the check for
  // changes should also check for changes in imageSet to trigger layout recalcs.

  theLayout = createLayout(canvasWidth, canvasHeight);
  const { playbackRect } = calcBottomControlGeometry(canvasWidth, canvasHeight);
  updateControlRect('playPause', playbackRect, theLayout);
  updateOverlayIconsLayout(theLayout, imageSet);
}

export function getOverlayBottom(canvasWidth:number, canvasHeight:number, imageSet:ImageSet):number {
  _updateTheLayoutAsNeeded(canvasWidth, canvasHeight, imageSet);
  assertNonNullable(theLayout);
  const { y, height } = findControlRect(theLayout, 'book');
  return Math.ceil(y + (height + Math.max(height, getPeakDiscoveryIconSize(height))) / 2);
}

function _findHeadImage(imageSet:ImageSet, url:string|null):ImageBitmap|null {
  if (url === null) return null;
  const asset = imageSet.findImage(url);
  assertNonNullable(asset);
  return asset.image;
}

function _drawButtonTooltip(gameState:GameState, layout:ControlLayout, pointer:Point|null, metaTime:number,
  context:CanvasRenderingContext2D):void {
  const id = pointer && findOverlayControlAtPoint(...pointer);
  if (!id) {
    buttonHoverByGameState.delete(gameState);
    return;
  }
  const hover = buttonHoverByGameState.get(gameState);
  if (hover?.id !== id) {
    buttonHoverByGameState.set(gameState, { id, startedAt:metaTime });
    return;
  }
  if (!isTooltipReady(hover.startedAt, metaTime)) return;
  const label = id === 'book' ? 'Solve mysteries, uncover secrets, and travel between unlocked areas.'
    : id === 'gear' ? 'Return to main menu and settings.'
    : gameState.isPlaying ? 'Pause time.' : 'Set time in motion.';
  drawTooltip(label, findControlRect(layout, id), context);
}

export function drawOverlay(gameState:GameState, context:CanvasRenderingContext2D, metaTime:number,
  canvasPointer:Point|null, overlayPointer:Point|null):void {
  const { imageSet } = gameState;
  _updateTheLayoutAsNeeded(context.canvas.width, context.canvas.height, imageSet);
  assertNonNullable(theLayout);
  const { thumbImageUrl, markers } = getPreparedCanvasTimeSlider(gameState);
  const headImage = _findHeadImage(imageSet, thumbImageUrl);
  const nimbus = imageSet.findImage(CHARACTER_SELECTION_NIMBUS_IMAGE_URL);
  assertNonNullable(nimbus);
  const findEncounterHead = (characterId:string, skinId:string) => {
    const character = gameState.baseCharacters.find(candidate => candidate.id === characterId);
    assertNonNullable(character);
    return _findHeadImage(imageSet, getHeadImageUrlForSkin(character, skinId));
  };
  drawTimeSlider(context, gameState.time, gameState.timeline, headImage,
    nimbus.image, markers, findEncounterHead, gameState.canvasTimeSlider, metaTime, overlayPointer);
  drawCanvasPlaybackButton(context, findControlRect(theLayout, 'playPause'), gameState.isPlaying);
  drawOverlayIcons(theLayout, imageSet, context);
  drawDiscoveryCounters(gameState, findControlRect(theLayout, 'book'), context, metaTime,
    gameState.canvasTimeSlider.isScrubbing ? null : canvasPointer);
  _drawButtonTooltip(gameState, theLayout, gameState.canvasTimeSlider.isScrubbing ? null : overlayPointer, metaTime, context);
}

export function findOverlayControlAtPoint(canvasX:number, canvasY:number):OverlayControlId|null {
  // Not worth adding more handling to cover this edge case. Just wait for drawOverlay() to get called.
  if (!theLayout) return null; 

  // Also not worth handling the edge case where canvas dimensions change immediately before this call.
  // The layout will be stale for a period of time imperceptible to a human.

  const controlId = findControlAtPoint(theLayout, canvasX, canvasY);
  assert(controlId === null || controlId === 'book' || controlId === 'gear' || controlId === 'playPause');
  return controlId;
}