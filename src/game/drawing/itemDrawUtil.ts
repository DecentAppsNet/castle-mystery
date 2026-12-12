/* v8 ignore file -- @preserve visual canvas drawing module with low contract-test value. */
/* This module groups item-focused drawing helpers, including item hit-testing and item popovers.
  If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

import { assertNonNullable } from "decent-portal";

import CanvasLayoutPlanner from "@/game/CanvasLayoutPlanner";
import { calcItemCuboidHeightPixels, calcItemCuboidWidthPixels } from "@/game/itemSizeUtil";
import { isItemInteractive } from "@/game/interactivityUtil";
import { COLUMN_WIDTH } from "../roomGridUtil";
import Rect from "../types/Rect";
import { canvasToGamePosition } from "./drawUtil";
import { COLOR_ITEM_POPOVER_HIGHLIGHT } from "./drawColorConstants";
import Item from "../types/Item";
import Room from "../types/Room";
import ScalingFactors from "../types/ScalingFactors";
import { ImageSet } from "@/imageLoading";
import { drawPopover } from "./popoverDrawUtil";
import { calcItemSpritePanelOffset, calcPanelOffset, projectRoomPointWithDepth } from "./roomPanelProjectionUtil";
import { UNKNOWN_ITEM_ICON_URL } from "./overlay";
import ImageAsset from "@/imageLoading/types/ImageAsset";
import { createRoomContentDisplayLayout } from "@/game/roomContentDisplayPositionUtil";
import Position from "../types/Position";
import CanvasBubbleAnchor from "../effects/types/CanvasBubbleAnchor";

const ITEM_SIZING_RATIO = 0.21;
const PULSE_CADENCE_MS = 1000;
const PULSE_SCALE_PEAK = 1.08;
const ITEM_IMAGE_HIGHLIGHT_ALPHA_THRESHOLD = 16;
const ITEM_IMAGE_HIGHLIGHT_OUTSET_LINE_WIDTHS = .5;

const _itemImageHighlightSilhouetteCanvasCache = new WeakMap<ImageBitmap, Map<string, HTMLCanvasElement>>();

type ItemImageRect = {
  leftOffsetPixels:number,
  topOffsetPixels:number,
  widthPixels:number,
  heightPixels:number
}

type ItemHighlightGlowMetrics = {
  glowWidth:number,
  glowBlur:number
}

// Converts shared image layout metrics into the final rectangle for one decoded image.
const IMAGE_PIXELS_PER_COLUMN = 256;
function _calcItemImageRect(itemDrawRect:ItemImageRect, imageAsset:ImageAsset, imageScale:number):ItemImageRect {
  const image = imageAsset.visibleSourceRect ?? imageAsset.image;
  /* Item images imply the number of columns that will be used to render them by their image width.
    In case some image is not exactly aligned with the pixel count per column, round up or down to nearest 
    column count. */
  const imageColumnCount = Math.max(1, Math.round(imageAsset.image.width / IMAGE_PIXELS_PER_COLUMN));

  const fullWidthPixels = itemDrawRect.widthPixels * imageColumnCount; // Quantized to nearest column-aligned width.
  const croppedWidthPixels = fullWidthPixels * image.width / imageAsset.image.width;
  const widthPixels = croppedWidthPixels * imageScale;
  const leftOffsetPixels = itemDrawRect.leftOffsetPixels - (widthPixels - itemDrawRect.widthPixels) / 2;
  const heightPixels = widthPixels * image.height / image.width;
  return {
    leftOffsetPixels,
    topOffsetPixels:-heightPixels,
    widthPixels,
    heightPixels
  };
}

// Converts base item dimensions plus projection outsets into the canvas draw rect shape used by item images.
export function createItemDrawRect(baseWidthPixels:number, baseHeightPixels:number,
  projectionOutsetXPixels:number, projectionOutsetYPixels:number):ItemImageRect {
  return {
    leftOffsetPixels: -(baseWidthPixels / 2 + projectionOutsetXPixels),
    topOffsetPixels: -(baseHeightPixels + projectionOutsetYPixels),
    widthPixels: baseWidthPixels + projectionOutsetXPixels,
    heightPixels: baseHeightPixels + projectionOutsetYPixels
  };
}

function _calcItemDrawRect(scalingFactors:ScalingFactors):ItemImageRect {
  const columnWidthPixels = COLUMN_WIDTH * scalingFactors.scaleX;
  const baseWidthPixels = calcItemCuboidWidthPixels(columnWidthPixels);
  const baseHeightPixels = calcItemCuboidHeightPixels(baseWidthPixels);

  const [spritePanelOffsetX, spritePanelOffsetY] = calcItemSpritePanelOffset(scalingFactors);
  const projectionOutsetXPixels = spritePanelOffsetX * ITEM_SIZING_RATIO;
  const projectionOutsetYPixels = spritePanelOffsetY * ITEM_SIZING_RATIO;

  const drawRect = createItemDrawRect(baseWidthPixels, baseHeightPixels, projectionOutsetXPixels, projectionOutsetYPixels);
  const [panelOffsetX] = calcPanelOffset(scalingFactors);
  const centerAdjustmentXPixels = (projectionOutsetXPixels - panelOffsetX * ITEM_SIZING_RATIO) / 2;
  return { ...drawRect, leftOffsetPixels:drawRect.leftOffsetPixels + centerAdjustmentXPixels };
}

// Converts the item's projected canvas anchor back into game-space coordinates for hover math.
function _getRoomItemGamePosition(displayPosition:Position, scalingFactors:ScalingFactors):[number, number] {
  return canvasToGamePosition(...getItemCanvasPositionInRoom(displayPosition, scalingFactors), scalingFactors);
}

export function getItemCanvasPositionInRoom(displayPosition:Position, scalingFactors:ScalingFactors):[number, number] {
  return projectRoomPointWithDepth(displayPosition.x, displayPosition.y, displayPosition.z, scalingFactors);
}

// Returns the canvas-space rectangle occupied by an item image at a caller-supplied anchor.
export function getItemCanvasRectAtCanvasPosition(item:Item, x:number, y:number,
    itemDrawRect:ItemImageRect, imageSet:ImageSet):Rect {
  const image = _findItemImage(item, imageSet);
  if (!image) return { x:0, y:0, width:0, height:0 }; // Headless.
  const imageRect = _calcItemImageRect(itemDrawRect, image, item.imageScale);
  return {
    x:x + imageRect.leftOffsetPixels,
    y:y + imageRect.topOffsetPixels,
    width:imageRect.widthPixels,
    height:imageRect.heightPixels
  };
}

// Returns the canvas-space rectangle occupied by the item's image in a room.
export function getItemCanvasRectInRoom(item:Item, displayPosition:Position,
    scalingFactors:ScalingFactors, imageSet:ImageSet):Rect {
  const itemDrawRect = _calcItemDrawRect(scalingFactors);
  const [x, y] = getItemCanvasPositionInRoom(displayPosition, scalingFactors);
  return getItemCanvasRectAtCanvasPosition(item, x, y, itemDrawRect, imageSet);
}

function _getItemBubbleAnchorInRoom(item:Item, displayPosition:Position,
    scalingFactors:ScalingFactors, imageSet:ImageSet):CanvasBubbleAnchor {
  const rect = getItemCanvasRectInRoom(item, displayPosition, scalingFactors, imageSet);
  return { anchorX:rect.x + rect.width / 2, anchorTopY:rect.y };
}

// Returns the game-space hover rectangle for item hit-testing.
export function getItemHoverRect(item:Item, displayPosition:Position,
  scalingFactors:ScalingFactors, imageSet:ImageSet):Rect {
  const image = _findItemImage(item, imageSet);
  if (!image) return {x:0, y:0, width:0, height:0}; // Headless call.
  const itemDrawRect = _calcItemDrawRect(scalingFactors);
  const [x, y] = _getRoomItemGamePosition(displayPosition, scalingFactors);
  const imageRect = _calcItemImageRect(itemDrawRect, image, item.imageScale);
  return {
    x: x + (imageRect.leftOffsetPixels ?? itemDrawRect.leftOffsetPixels) / scalingFactors.scaleX,
    y: y + (imageRect.topOffsetPixels ?? itemDrawRect.topOffsetPixels) / scalingFactors.scaleY,
    width: (imageRect.widthPixels ?? itemDrawRect.widthPixels) / scalingFactors.scaleX,
    height: (imageRect.heightPixels ?? itemDrawRect.heightPixels) / scalingFactors.scaleY
  };
}

// Resolves the image to draw for an item, falling back to the unknown-item asset.
function _findItemImage(item:Item, imageSet:ImageSet):ImageAsset|null {
  if (!item.imageUrl) return imageSet.findImage(UNKNOWN_ITEM_ICON_URL);
  const image = imageSet.findImage(item.imageUrl);
  if (imageSet.size > 0) {
    assertNonNullable(image, `missing loaded image asset for item ${item.id} (${item.imageUrl})`);
  }
  return image;
}

// Draws an item image at the supplied projected anchor point.
function _drawItemImage(image:ImageAsset, x:number, y:number, imageRect:ItemImageRect,
    context:CanvasRenderingContext2D, imageSet:ImageSet) {
  if (!image.image.width || !image.image.height) return;
  const drawX = x + imageRect.leftOffsetPixels;
  const drawY = y + imageRect.topOffsetPixels;
  imageSet.drawImage(image, drawX, drawY, imageRect.widthPixels, imageRect.heightPixels, context);
}

// Computes the animated glow size used for hovered-item highlighting.
function _calcItemHighlightGlowMetrics(roomLineWidth:number, time:number):ItemHighlightGlowMetrics {
  const phase = (time % PULSE_CADENCE_MS) / PULSE_CADENCE_MS;
  const pulse = phase <= 0.5 ? phase * 2 : 2 * (1 - phase);
  const glowScale = 1 + (PULSE_SCALE_PEAK - 1) * pulse;
  const glowWidth = Math.max(2, roomLineWidth * glowScale);
  return {
    glowWidth,
    glowBlur:glowWidth * 1.2
  };
}

// Produces the cache key for a resized highlight silhouette canvas.
function _calcItemImageHighlightCanvasKey(widthPixels:number, heightPixels:number):string {
  return `${Math.max(1, Math.round(widthPixels))}x${Math.max(1, Math.round(heightPixels))}`;
}

// Allocates a canvas used to cache a single item-image highlight silhouette.
function _createItemImageHighlightSilhouetteCanvas(widthPixels:number, heightPixels:number):HTMLCanvasElement|null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(widthPixels));
  canvas.height = Math.max(1, Math.round(heightPixels));
  return canvas;
}

// Rasterizes a solid silhouette of an item image for glow highlighting.
function _renderItemImageHighlightSilhouetteCanvas(image:ImageAsset, silhouetteCanvas:HTMLCanvasElement, imageSet:ImageSet) {
  const context = silhouetteCanvas.getContext("2d", { willReadFrequently:true });
  if (!context) return;
  context.clearRect(0, 0, silhouetteCanvas.width, silhouetteCanvas.height);
  imageSet.drawImage(image, 0, 0, silhouetteCanvas.width, silhouetteCanvas.height, context);

  const imageData = context.getImageData(0, 0, silhouetteCanvas.width, silhouetteCanvas.height);
  for (let i = 0; i < imageData.data.length; i += 4) {
    imageData.data[i + 3] = imageData.data[i + 3] >= ITEM_IMAGE_HIGHLIGHT_ALPHA_THRESHOLD ? 255 : 0;
  }
  context.putImageData(imageData, 0, 0);
  context.globalCompositeOperation = "source-in";
  context.fillStyle = COLOR_ITEM_POPOVER_HIGHLIGHT;
  context.fillRect(0, 0, silhouetteCanvas.width, silhouetteCanvas.height);
  context.globalCompositeOperation = "source-over";
}

// Looks up or creates the cached highlight silhouette for an item image size.
function _findItemImageHighlightSilhouetteCanvas(image:ImageAsset, imageRect:ItemImageRect,
  imageSet:ImageSet):HTMLCanvasElement|null {
  const cacheKey = _calcItemImageHighlightCanvasKey(imageRect.widthPixels, imageRect.heightPixels);
  const cachedCanvasesBySize = _itemImageHighlightSilhouetteCanvasCache.get(image.image) ?? new Map<string, HTMLCanvasElement>();
  const cachedCanvas = cachedCanvasesBySize.get(cacheKey) || null;
  if (cachedCanvas) return cachedCanvas;

  const silhouetteCanvas = _createItemImageHighlightSilhouetteCanvas(imageRect.widthPixels, imageRect.heightPixels);
  if (!silhouetteCanvas) return null;
  _renderItemImageHighlightSilhouetteCanvas(image, silhouetteCanvas, imageSet);
  cachedCanvasesBySize.set(cacheKey, silhouetteCanvas);
  _itemImageHighlightSilhouetteCanvasCache.set(image.image, cachedCanvasesBySize);
  return silhouetteCanvas;
}

// Draws the pulsing hover highlight around an item image.
function _drawItemImageHighlight(image:ImageAsset, x:number, y:number, imageRect:ItemImageRect,
  scalingFactors:ScalingFactors, context:CanvasRenderingContext2D, metaTime:number, imageSet:ImageSet) {
  if (!image.visibleSourceRect) return;
  const silhouetteCanvas = _findItemImageHighlightSilhouetteCanvas(image, imageRect, imageSet);
  if (!silhouetteCanvas) return;
  const { glowWidth, glowBlur } = _calcItemHighlightGlowMetrics(scalingFactors.roomLineWidth, metaTime);
  const outsetPixels = scalingFactors.roomLineWidth * ITEM_IMAGE_HIGHLIGHT_OUTSET_LINE_WIDTHS;
  const highlightLeft = x + imageRect.leftOffsetPixels - outsetPixels;
  const highlightTop = y + imageRect.topOffsetPixels - outsetPixels;
  const highlightWidth = imageRect.widthPixels + outsetPixels * 2;
  const highlightHeight = imageRect.heightPixels + outsetPixels * 2;

  context.save();
  context.shadowColor = COLOR_ITEM_POPOVER_HIGHLIGHT;
  context.shadowBlur = glowBlur;
  context.drawImage(
    silhouetteCanvas,
    highlightLeft,
    highlightTop,
    highlightWidth,
    highlightHeight
  );

  context.shadowBlur = 0;
  context.globalAlpha = Math.min(1, Math.max(0.35, glowWidth / 10));
  context.drawImage(
    silhouetteCanvas,
    highlightLeft,
    highlightTop,
    highlightWidth,
    highlightHeight
  );
  context.restore();
}

// Draws one room item, including its optional highlight effect.
function drawItem(item:Item, displayPosition:Position, scalingFactors:ScalingFactors, context:CanvasRenderingContext2D,
  imageSet:ImageSet, isHighlighted:boolean = false, metaTime:number = 0) {
  const image = _findItemImage(item, imageSet);
  if (!image) return; // Headless - no drawing needed.
  const [x, y] = getItemCanvasPositionInRoom(displayPosition, scalingFactors);
  const imageRect = _calcItemImageRect(_calcItemDrawRect(scalingFactors), image, item.imageScale);
  context.save();
  if (isHighlighted) _drawItemImageHighlight(image, x, y, imageRect, scalingFactors, context, metaTime, imageSet);
  _drawItemImage(image, x, y, imageRect, context, imageSet);
  context.restore();
}

// Public room-item draw entry point used by room rendering.
export function drawRoomItem(item:Item, displayPosition:Position, scalingFactors:ScalingFactors, context:CanvasRenderingContext2D,
  imageSet:ImageSet, isHighlighted:boolean, metaTime:number):CanvasBubbleAnchor {
  drawItem(item, displayPosition, scalingFactors, context, imageSet, isHighlighted, metaTime);
  return _getItemBubbleAnchorInRoom(item, displayPosition, scalingFactors, imageSet);
}

// Draws an item at a caller-supplied canvas anchor using precomputed metrics.
export function drawItemAtCanvasPosition(item:Item, x:number, y:number, itemDrawRect:ItemImageRect,
  context:CanvasRenderingContext2D, imageSet:ImageSet) {
  const image = _findItemImage(item, imageSet);
  if (!image) return; // Headless/test code call - no drawing needed.
  const imageRect = _calcItemImageRect(itemDrawRect, image, item.imageScale);
  context.save();
  _drawItemImage(image, x, y, imageRect, context, imageSet);
  context.restore();
}

// Draws an item at a caller-supplied canvas anchor using room-derived draw metrics.
export function drawItemAtCanvasPositionInRoom(item:Item, x:number, y:number, scalingFactors:ScalingFactors,
  context:CanvasRenderingContext2D, imageSet:ImageSet) {
  drawItemAtCanvasPosition(item, x, y, _calcItemDrawRect(scalingFactors), context, imageSet);
}

function _findVisibleRoomItems(room:Room, discoveredItemIds:ReadonlySet<string>, includeUndiscovered:boolean):Item[] {
  return room.items
    .filter(item => item.isVisible && (includeUndiscovered || discoveredItemIds.has(item.id)));
}

export function findVisibleRoomItems(room:Room, discoveredItemIds:ReadonlySet<string>, includeUndiscovered:boolean):Item[] {
  return _findVisibleRoomItems(room, discoveredItemIds, includeUndiscovered);
}

// Draws the item popover anchored to the item's current image rectangle.
export function drawItemPopover(room:Room, item:Item, scalingFactors:ScalingFactors, context:CanvasRenderingContext2D,
  imageSet:ImageSet, layoutPlanner:CanvasLayoutPlanner|null = null) {
  if (!isItemInteractive(item)) return;
  const displayLayout = createRoomContentDisplayLayout(room, []);
  const layoutEntry = displayLayout.itemLayoutById.get(item.id);
  assertNonNullable(layoutEntry);
  drawPopover({
    targetRect:getItemCanvasRectInRoom(item, layoutEntry.displayPosition, scalingFactors, imageSet),
    title:item.title,
    bodyEntries:[{ type:'imageTextRow', imageUrl:item.imageUrl || UNKNOWN_ITEM_ICON_URL, text:item.description, isDescriptionOnly:true }],
    scalingFactors,
    context,
    imageSet,
    layoutPlanner
  });
}