/* v8 ignore file -- Visual canvas drawing is verified manually. @preserve */

import { assertNonNullable } from "decent-portal";
import { createDiscoveries } from "../../discoveriesUtil";
import { ROOM_DISCOVERY_ICON_URL, UNKNOWN_CHARACTER_ICON_URL, UNKNOWN_ITEM_ICON_URL } from "./overlayIconUrls";
import GameState from "../../types/GameState";
import Point from "../../types/Point";
import Rect from "../../types/Rect";
import { isPositionInRect } from "../../rectUtil";
import { drawTooltip, isTooltipReady } from "../tooltipUtil";

type BookRect = { x:number, y:number, width:number, height:number };
type CounterAnimation = { count:number, startedAt:number };
type CounterTooltip = { category:string, text:string, anchor:Rect };

const DISCOVERY_GROWTH_DURATION_MS = 100;
const DISCOVERY_SHRINK_DURATION_MS = 500;
const DISCOVERY_PEAK_SCALE = 4.5;
const DISCOVERY_ICON_HEIGHT_RATIO = 0.8;
const DISCOVERY_BASE_FILL = '#ffffff40';
const counterAnimationsByGameState = new WeakMap<GameState, CounterAnimation[]>();
const counterHoverByGameState = new WeakMap<GameState, { category:string, startedAt:number }>();

export function getPeakDiscoveryIconSize(bookHeight:number):number {
  return bookHeight * DISCOVERY_ICON_HEIGHT_RATIO * DISCOVERY_PEAK_SCALE;
}

function _getDiscoveryCounts(gameState:GameState):number[] {
  const { discoveredSkinIds, discoveredRoomIds, discoveredItemIds } = gameState.discoveryState;
  return [discoveredSkinIds.size, discoveredRoomIds.size, discoveredItemIds.size];
}

export function initializeDiscoveryCounterAnimations(gameState:GameState):void {
  if (counterAnimationsByGameState.has(gameState)) return;
  counterAnimationsByGameState.set(gameState, _getDiscoveryCounts(gameState).map(count => ({ count, startedAt:-Infinity })));
}

function _getIconScale(elapsed:number):number {
  const progress = elapsed < DISCOVERY_GROWTH_DURATION_MS
    ? elapsed / DISCOVERY_GROWTH_DURATION_MS
    : Math.max(0, 1 - (elapsed - DISCOVERY_GROWTH_DURATION_MS) / DISCOVERY_SHRINK_DURATION_MS);
  return 1 + (DISCOVERY_PEAK_SCALE - 1) * progress;
}

function _drawCounterTooltip(gameState:GameState, tooltip:CounterTooltip|null, metaTime:number, context:CanvasRenderingContext2D) {
  if (!tooltip) {
    counterHoverByGameState.delete(gameState);
    return;
  }
  const hover = counterHoverByGameState.get(gameState);
  if (hover?.category !== tooltip.category) {
    counterHoverByGameState.set(gameState, { category:tooltip.category, startedAt:metaTime });
  } else if (isTooltipReady(hover.startedAt, metaTime)) {
    drawTooltip(tooltip.text, tooltip.anchor, context);
  }
}

export function drawDiscoveryCounters(gameState:GameState, bookRect:BookRect, context:CanvasRenderingContext2D,
    metaTime:number, canvasPointer:Point|null):void {
  const animations = counterAnimationsByGameState.get(gameState);
  assertNonNullable(animations);
  _getDiscoveryCounts(gameState).forEach((count, counterIndex) => {
    const animation = animations[counterIndex];
    if (count > animation.count) animation.startedAt = metaTime;
    animation.count = count;
  });

  const { width:canvasWidth, height:canvasHeight } = context.canvas;
  const slotWidth = canvasHeight * 0.18;
  const gap = canvasHeight * 0.02;
  const groupWidth = 3 * slotWidth + 2 * gap;
  const groupX = (canvasWidth - groupWidth) / 2;
  const { y, height } = bookRect;
  if (height <= 0 || y < 0 || y + height > canvasHeight || groupX < 0 ||
      groupX + groupWidth > canvasWidth || groupX < bookRect.x + bookRect.width) {
    counterHoverByGameState.delete(gameState);
    return;
  }

  const discoveries = createDiscoveries(gameState);
  const counters = [
    [discoveries.discoveredCharacterIconUrls.at(-1), UNKNOWN_CHARACTER_ICON_URL,
      discoveries.discoveredCharacterIconUrls.length, discoveries.characterCount, 'character'],
    [undefined, ROOM_DISCOVERY_ICON_URL, discoveries.discoveredRoomCount, discoveries.roomCount, 'room'],
    [discoveries.discoveredItemIconUrls.at(-1), UNKNOWN_ITEM_ICON_URL,
      discoveries.discoveredItemIconUrls.length, discoveries.itemCount, 'item']
  ] as const;
  const { imageSet } = gameState;
  const iconSize = height * DISCOVERY_ICON_HEIGHT_RATIO;
  const peakIconSize = getPeakDiscoveryIconSize(height);
  const padding = height * 0.08;
  const centerY = y + height / 2;
  const fontSize = height * 0.3;

  context.save();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = height * 0.04;
  context.strokeStyle = '#35271c';

  const labelWidth = slotWidth - peakIconSize - 2 * padding;
  const labels = counters.map(([, , count, total], counterIndex) => {
    const text = `${count} of ${total}`;
    const x = groupX + counterIndex * (slotWidth + gap) + peakIconSize + padding + labelWidth / 2;
    context.font = `bold ${fontSize}px Georgia, serif`;
    const measuredWidth = context.measureText(text).width;
    if (labelWidth > 0 && measuredWidth > labelWidth) {
      context.font = `bold ${fontSize * labelWidth / measuredWidth}px Georgia, serif`;
    }
    return { text, x, font:context.font, width:labelWidth > 0 ? Math.min(measuredWidth, labelWidth) : measuredWidth };
  });
  const iconLeft = groupX + (peakIconSize - iconSize) / 2;
  const iconRight = iconLeft + 2 * (slotWidth + gap) + iconSize;
  const capRadius = height / 2;
  const baseInset = capRadius + padding;
  const baseLeft = Math.min(iconLeft, ...labels.map(label => label.x - label.width / 2)) - baseInset;
  const baseRight = Math.max(iconRight, ...labels.map(label => label.x + label.width / 2)) + baseInset;
  const base = new Path2D();
  base.roundRect(baseLeft, y, baseRight - baseLeft, height, capRadius);
  context.fillStyle = DISCOVERY_BASE_FILL;
  context.fill(base);
  context.fillStyle = '#fff5db';

  let tooltip:CounterTooltip|null = null;
  counters.forEach(([iconUrl, fallbackUrl, count, total, category], counterIndex) => {
    const slotX = groupX + counterIndex * (slotWidth + gap);
    const icon = (iconUrl && imageSet.findImage(iconUrl)) || imageSet.findImage(fallbackUrl);
    assertNonNullable(icon, `Missing discovery icon asset ${fallbackUrl}`);
    const { width, height:sourceHeight } = icon.visibleSourceRect ?? icon.image;
    const animationScale = _getIconScale(metaTime - animations[counterIndex].startedAt);
    const scale = iconSize * animationScale / Math.max(width, sourceHeight);
    const iconWidth = width * scale;
    const iconHeight = sourceHeight * scale;
    imageSet.drawImage(icon, slotX + (peakIconSize - iconWidth) / 2, centerY - iconHeight / 2,
      iconWidth, iconHeight, context);
    const { text, x, font, width:labelWidth } = labels[counterIndex];
    context.font = font;
    context.strokeText(text, x, centerY);
    context.fillText(text, x, centerY);

    if (canvasPointer) {
      const iconCenter = slotX + peakIconSize / 2;
      const iconHalfWidth = iconSize * width / Math.max(width, sourceHeight) / 2;
      const left = Math.min(iconCenter - iconHalfWidth, x - labelWidth / 2) - padding;
      const right = Math.max(iconCenter + iconHalfWidth, x + labelWidth / 2) + padding;
      const anchor = { x:left, y, width:right - left, height };
      if (isPositionInRect(...canvasPointer, anchor)) {
        const remaining = total - count;
        const text = remaining <= 0 ? `All ${category}s discovered!`
          : `${remaining} more ${remaining === 1 ? category : `${category}s`} left to discover.`;
        tooltip = { category, text, anchor };
      }
    }
  });
  context.restore();
  _drawCounterTooltip(gameState, tooltip, metaTime, context);
}