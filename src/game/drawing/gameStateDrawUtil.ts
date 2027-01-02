/* This file groups top-level game-state drawing responsibilities, including scaling updates, full-scene rendering, and cursor-related popover drawing.
  See docs/adr-025-rendering-and-gameplay-state.md for the boundary between rendering and gameplay state.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assertNonNullable } from "decent-portal";

import { getPlayerSettings } from '@/settings';
import CanvasLayoutPlanner from "@/game/CanvasLayoutPlanner";
import { isCharacterInteractive, isItemInteractive } from "../interactivityUtil";
import { calcRoomRoofBounds } from "../roomRoofUtil";
import { findCharactersWithEffectsInRoom, findOpenExitConnectingRooms, findRoom, findRoomAtPosition } from "../roomUtil";
import GameState from "../types/GameState";
import TimelineSnapshot from "../types/TimelineSnapshot";
import RoomExit from "../types/RoomExit";
import ScalingFactors from "../types/ScalingFactors";
import Room from "../types/Room";
import Point from "../types/Point";
import { createEmptyRoomShellVariantImages, RoomShellVariantImage } from "../types/RoomShellCache";
import { drawCharacterPopover } from "./characterDrawUtil";
import { COLOR_BLACK, COLOR_DARK_GRAY } from "./drawColorConstants";
import { createScratchCanvas, getScratchCanvasContext2d, watchCachedCanvasContext } from "./canvasSurfaceUtil";
import { drawExitPopover, getProjectedExitCanvasRect } from "./exitDrawUtil";
import { drawObscuredRoom } from "./obscureDrawUtil";
import { drawCacheableRoomShell, drawRoomCharactersAndEffects, drawRoomShellExits, drawRoomTitle } from "./roomDrawUtil";
import { drawRoomRoofs } from "./roomRoofDrawUtil";
import { calcScalingFactorsForRect, canvasToGamePosition, gameToCanvasPosition } from "./drawUtil";
import { drawItemPopover } from "./itemDrawUtil";
import { calcLevelCameraRect, calcRoomCameraRect } from "../cameraUtil";
import { MAP_TILE_SIZE } from "../roomGridUtil";
import { getGroundImageAssetUrl } from "../imageUrlUtil";
import LevelEffectDrawContext from "../effects/types/LevelEffectDrawContext";
import LevelEffectCharacterLocation from "../effects/types/LevelEffectCharacterLocation";
import CharacterWithEffects from "../types/CharacterWithEffects";
import { calcPanelOffset, projectRoomPointWithDepth } from "./roomPanelProjectionUtil";
import { findHoveredItem } from "../playerEvents";
import { findHoveredVisibleContent } from "../playerEvents/hoverStateUtil";
import { handleAfterLevelDrawEffects } from "./levelEffectDispatchUtil";
import CharacterEffectDrawEntry from "./characters/types/CharacterEffectDrawEntry";
import { handleCharacterAfterLevelDrawEffects } from "./characters/characterEffectDispatchUtil";
import FramePresentationIndex from "../effects/types/FramePresentationIndex";
import CanvasBubbleAnchor from "../effects/types/CanvasBubbleAnchor";
import { drawOverlay, getOverlayBottom, TIME_SLIDER_BOTTOM_RATIO } from "./overlay";

const GROUND_HEIGHT_STORIES = 4;
const GROUND_Y_OFFSET = -1.8;
const LEVEL_EFFECT_CEILING_MARGIN_Y = 4.5;

function _drawSceneFade(context:CanvasRenderingContext2D, { fadeOutAmount, intertitle }:TimelineSnapshot):void {
  if (fadeOutAmount === 0) return;
  const { width, height } = context.canvas;
  context.save();
  context.resetTransform();
  context.globalCompositeOperation = 'source-over';
  context.globalAlpha = fadeOutAmount;
  context.fillStyle = COLOR_BLACK;
  context.fillRect(0, 0, width, height);
  if (intertitle !== null) {
    context.fillStyle = '#fff';
    context.font = `${Math.min(width, height) * 0.065}px im-fell-english, serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(intertitle, width / 2, height / 2, width * 0.85);
  }
  context.restore();
}

function _drawReservedRects(layoutPlanner:CanvasLayoutPlanner, context:CanvasRenderingContext2D) {
  if (!getPlayerSettings().drawReservedRects) return;
  context.save();
  context.strokeStyle = '#f00';
  context.lineWidth = 1;
  layoutPlanner.reservedRects.forEach(rect => context.strokeRect(rect.x, rect.y, rect.width, rect.height));
  context.restore();
}

function _drawGround(gameState:GameState, context:CanvasRenderingContext2D) {
  const groundImage = gameState.imageSet.findImage(getGroundImageAssetUrl())?.image ?? null;
  if (!groundImage || groundImage.width <= 0 || groundImage.height <= 0) return;

  const groundHeight = MAP_TILE_SIZE * GROUND_HEIGHT_STORIES;
  const groundWidth = groundHeight * (groundImage.width / groundImage.height);
  const visibleLeftX = gameState.camera.currentRect.x;
  const visibleRightX = gameState.camera.currentRect.x + gameState.camera.currentRect.width;
  const firstTileI = Math.floor(visibleLeftX / groundWidth);
  const lastTileI = Math.ceil(visibleRightX / groundWidth);

  const groundY = gameState.groundFloorY + GROUND_Y_OFFSET;
  for (let tileI = firstTileI; tileI <= lastTileI; ++tileI) {
    const tileLeftX = tileI * groundWidth;
    const tileRightX = tileLeftX + groundWidth;
    const [canvasLeftX, canvasTopY] = gameToCanvasPosition(tileLeftX, groundY, gameState.scalingFactors);
    const [canvasRightX, canvasBottomY] = gameToCanvasPosition(tileRightX, groundY + groundHeight, gameState.scalingFactors);
    context.drawImage(groundImage, canvasLeftX, canvasTopY, canvasRightX - canvasLeftX, canvasBottomY - canvasTopY);
  }

  const [, groundCanvasBottomY] = gameToCanvasPosition(0, groundY + groundHeight, gameState.scalingFactors);
  if (groundCanvasBottomY < context.canvas.height) {
    context.fillStyle = COLOR_BLACK;
    context.fillRect(0, Math.max(0, groundCanvasBottomY), context.canvas.width, context.canvas.height - Math.max(0, groundCanvasBottomY));
  }
}

function _findHoveredExit(gameState:GameState):RoomExit|null {
  if (!gameState.hoveredExitKey) return null;
  for (const room of gameState.baseRooms) {
    const hoveredExit = room.exits.find(exit => exit.id === gameState.hoveredExitKey) || null;
    if (hoveredExit) return hoveredExit;
  }
  return null;
}

function _findHoveredCharacterHighlightId(gameState:GameState, canShowHoverPopovers:boolean):string|null {
  if (!canShowHoverPopovers || !gameState.hoveredCharacterId) return null;
  const hoveredCharacter = gameState.baseCharacters.find(character => character.id === gameState.hoveredCharacterId) || null;
  if (!hoveredCharacter || !isCharacterInteractive(hoveredCharacter)) return null;
  return hoveredCharacter.id;
}

function _findHoveredItemHighlightId(snapshotRooms:Room[], gameState:GameState, canShowHoverPopovers:boolean):string|null {
  if (!canShowHoverPopovers || !gameState.hoveredItemId) return null;
  const hoveredItem = findHoveredItem(snapshotRooms, gameState.hoveredItemId,
    gameState.isLevelComplete, gameState.discoveryState.discoveredRoomIds);
  if (!hoveredItem || !isItemInteractive(hoveredItem.item)) return null;
  return hoveredItem.item.id;
}

function _calcRoomShellCacheKey(destWidth:number, destHeight:number):string {
  return [destWidth, destHeight].join('|');
}

function _adjustRoomLineWidths(scalingFactors:ScalingFactors, cameraRatio:number):ScalingFactors {
  return {
    ...scalingFactors,
    roomLineWidth:Math.max(1, scalingFactors.roomLineWidth * cameraRatio),
    unclampedRoomLineWidth:scalingFactors.unclampedRoomLineWidth * cameraRatio
  };
}

function _calcRoomShellScalingFactors(room:Room, gameState:GameState, destWidth:number, destHeight:number):ScalingFactors {
  const aspectRatio = destHeight > 0 ? destWidth / destHeight : 1;
  const roomCameraRect = calcRoomCameraRect(room, gameState.baseRooms, aspectRatio, gameState.groundFloorY);
  const levelCameraRect = calcLevelCameraRect(gameState.baseRooms, aspectRatio, gameState.groundFloorY,
    TIME_SLIDER_BOTTOM_RATIO);
  const scalingFactors = calcScalingFactorsForRect(roomCameraRect, destWidth, destHeight);
  return _adjustRoomLineWidths(scalingFactors, levelCameraRect.height / roomCameraRect.height);
}

function _calcProjectedRoomShellBounds(room:Room, rooms:ReadonlyArray<Room>, groundFloorY:number,
  scalingFactors:ScalingFactors):{ leftX:number, topY:number, width:number, height:number } {
  const roofBounds = calcRoomRoofBounds(room, rooms, groundFloorY);
  const [leftX, topY] = gameToCanvasPosition(roofBounds.x, roofBounds.y, scalingFactors);
  const [roomRightX, roomBottomY] = gameToCanvasPosition(
    room.rect.x + room.rect.width,
    room.rect.y + room.rect.height,
    scalingFactors
  );
  const [offsetX, offsetY] = calcPanelOffset(scalingFactors);
  const rightX = roomRightX + offsetX;
  const bottomY = roomBottomY + offsetY;
  return {
    leftX,
    topY,
    width:rightX - leftX,
    height:bottomY - topY
  };
}

function _createRoomVisualCanvas(room:Room, gameState:GameState, destWidth:number, destHeight:number,
  variant:'active'|'inactive'|'silhouette'|'roof',
  draw:(scalingFactors:ScalingFactors, context:CanvasRenderingContext2D) => void):RoomShellVariantImage {
  const visualScalingFactors = _calcRoomShellScalingFactors(room, gameState, destWidth, destHeight);
  const visualBounds = _calcProjectedRoomShellBounds(room, gameState.baseRooms, gameState.groundFloorY, visualScalingFactors);
  const padding = Math.max(2, Math.ceil(visualScalingFactors.roomLineWidth));
  const canvasWidth = Math.max(1, Math.ceil(visualBounds.width) + padding * 2);
  const canvasHeight = Math.max(1, Math.ceil(visualBounds.height) + padding * 2);
  const visualCanvas = createScratchCanvas(canvasWidth, canvasHeight);
  const visualContext = getScratchCanvasContext2d(visualCanvas);
  const cacheKey = `${_calcRoomShellCacheKey(destWidth, destHeight)}|${room.id}|${variant}`;
  watchCachedCanvasContext(visualContext, 'room-shell', cacheKey,
    () => gameState.roomShellCacheByRoomId.get(room.id)?.[variant].image === visualCanvas,
    () => gameState.roomShellCacheByRoomId.delete(room.id));

  const localScalingFactors = {
    ...visualScalingFactors,
    translateX:visualScalingFactors.translateX - visualBounds.leftX + padding,
    translateY:visualScalingFactors.translateY - visualBounds.topY + padding,
    destWidth:canvasWidth,
    destHeight:canvasHeight
  };

  visualContext.clearRect(0, 0, canvasWidth, canvasHeight);
  draw(localScalingFactors, visualContext as unknown as CanvasRenderingContext2D);
  return {
    image:visualCanvas,
    width:canvasWidth,
    height:canvasHeight,
    padding
  };
}

function _createRoomShellCanvas(room:Room, gameState:GameState, destWidth:number, destHeight:number,
  isActive:boolean):RoomShellVariantImage {
  return _createRoomVisualCanvas(room, gameState, destWidth, destHeight, isActive ? 'active' : 'inactive', (scalingFactors, context) => {
    drawCacheableRoomShell(room, gameState.baseRooms, isActive, gameState.groundFloorY,
      scalingFactors, context, false, true, gameState.imageSet, false, false, false);
  });
}

function _createRoomSilhouetteCanvas(room:Room, gameState:GameState, destWidth:number, destHeight:number):RoomShellVariantImage {
  return _createRoomVisualCanvas(room, gameState, destWidth, destHeight, 'silhouette', (scalingFactors, context) => {
    drawCacheableRoomShell(room, gameState.baseRooms, false, gameState.groundFloorY,
      scalingFactors, context, false, true, null, true, false, false);
    context.globalCompositeOperation = 'source-in';
    context.fillStyle = COLOR_DARK_GRAY;
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    context.globalCompositeOperation = 'source-over';
  });
}

function _createRoomRoofCanvas(room:Room, gameState:GameState, destWidth:number, destHeight:number):RoomShellVariantImage {
  return _createRoomVisualCanvas(room, gameState, destWidth, destHeight, 'roof', (scalingFactors, context) => {
    drawRoomRoofs(room, gameState.baseRooms, gameState.groundFloorY, scalingFactors, context);
  });
}

/** Prepares size-specific active, inactive, silhouette, and roof images for every base room. */
export function prepareRoomShellCache(gameState:GameState, destWidth:number, destHeight:number) {
  if (destWidth <= 0 || destHeight <= 0) return;

  const cacheKey = _calcRoomShellCacheKey(destWidth, destHeight);
  if (gameState.roomShellCacheKey !== cacheKey) {
    gameState.roomShellCacheKey = cacheKey;
    gameState.roomShellCacheByRoomId.clear();
  }

  for (const room of gameState.baseRooms) {
    if (gameState.roomShellCacheByRoomId.has(room.id)) continue;
    gameState.roomShellCacheByRoomId.set(room.id, {
      ...createEmptyRoomShellVariantImages(),
      active:_createRoomShellCanvas(room, gameState, destWidth, destHeight, true),
      inactive:_createRoomShellCanvas(room, gameState, destWidth, destHeight, false),
      silhouette:_createRoomSilhouetteCanvas(room, gameState, destWidth, destHeight),
      roof:_createRoomRoofCanvas(room, gameState, destWidth, destHeight)
    });
  }
}

function _drawCachedRoomVariant(cachedVariant:RoomShellVariantImage|null, room:Room, gameState:GameState,
  context:CanvasRenderingContext2D, includeUndiscovered:boolean = false):boolean {
  if (!includeUndiscovered && !gameState.discoveryState.discoveredRoomIds.has(room.id)) return false;
  if (!cachedVariant?.image || cachedVariant.width <= 0 || cachedVariant.height <= 0) return false;

  const shellBounds = _calcProjectedRoomShellBounds(room, gameState.baseRooms, gameState.groundFloorY, gameState.scalingFactors);
  const logicalDestWidth = Math.max(1, shellBounds.width);
  const logicalDestHeight = Math.max(1, shellBounds.height);
  const logicalSourceWidth = Math.max(1, cachedVariant.width - cachedVariant.padding * 2);
  const logicalSourceHeight = Math.max(1, cachedVariant.height - cachedVariant.padding * 2);
  const horizontalPaddingRatio = cachedVariant.padding / logicalSourceWidth;
  const verticalPaddingRatio = cachedVariant.padding / logicalSourceHeight;
  const destX = shellBounds.leftX - logicalDestWidth * horizontalPaddingRatio;
  const destY = shellBounds.topY - logicalDestHeight * verticalPaddingRatio;
  const destWidth = logicalDestWidth * (cachedVariant.width / logicalSourceWidth);
  const destHeight = logicalDestHeight * (cachedVariant.height / logicalSourceHeight);
  context.drawImage(cachedVariant.image, destX, destY, destWidth, destHeight);
  return true;
}

function _drawCachedRoomShell(room:Room, gameState:GameState, isActive:boolean, context:CanvasRenderingContext2D):boolean {
  const roomShellVariants = gameState.roomShellCacheByRoomId.get(room.id);
  const cachedVariant = roomShellVariants
    ? ((gameState.isLevelComplete || isActive) ? roomShellVariants.active : roomShellVariants.inactive)
    : null;
  return _drawCachedRoomVariant(cachedVariant, room, gameState, context);
}

function _drawCachedRoomRoof(room:Room, gameState:GameState, context:CanvasRenderingContext2D):boolean {
  const roomShellVariants = gameState.roomShellCacheByRoomId.get(room.id) || null;
  return _drawCachedRoomVariant(roomShellVariants?.roof || null, room, gameState, context);
}

function _drawRoomSilhouettes(gameState:GameState, context:CanvasRenderingContext2D) {
  for (const room of gameState.baseRooms) {
    if (gameState.discoveryState.discoveredRoomIds.has(room.id)) continue;
    const roomShellVariants = gameState.roomShellCacheByRoomId.get(room.id) || null;
    _drawCachedRoomVariant(roomShellVariants?.silhouette || null, room, gameState, context, true);
  }
}

function _createRoomLocationById(rooms:Room[], activeRoom:Room,
    scalingFactors:ScalingFactors):ReadonlyMap<string, LevelEffectCharacterLocation> {
  const locationByRoomId = new Map<string, LevelEffectCharacterLocation>();
  const activeRoomInteriorCanvasPoint = projectRoomPointWithDepth(
    activeRoom.rect.x + activeRoom.rect.width / 2,
    activeRoom.rect.y + activeRoom.rect.height / 2,
    0,
    scalingFactors
  );
  rooms.forEach(room => {
    const openExit = findOpenExitConnectingRooms(room, activeRoom);
    const exitRect = openExit ? getProjectedExitCanvasRect(openExit, scalingFactors) : null;
    const location:LevelEffectCharacterLocation = room.id === activeRoom.id
      ? { kind:'activeRoom', roomId:room.id, roomRect:room.rect }
      : exitRect
        ? {
            kind:'adjacentOpenExit', roomId:room.id, roomRect:room.rect,
            exitTargetCanvasPoint:[exitRect.x + exitRect.width / 2, exitRect.y + exitRect.height / 2],
            activeRoomInteriorCanvasPoint
          }
        : { kind:'outsideLocalAudibleRange', roomId:room.id, roomRect:room.rect };
    locationByRoomId.set(room.id, location);
  });
  return locationByRoomId;
}

function _createCharacterLocationById(characters:CharacterWithEffects[], rooms:Room[],
    locationByRoomId:ReadonlyMap<string, LevelEffectCharacterLocation>):ReadonlyMap<string, LevelEffectCharacterLocation> {
  const locationByCharacterId = new Map<string, LevelEffectCharacterLocation>();
  characters.forEach(character => {
    const characterRoom = findRoomAtPosition(rooms, character.position.x, character.position.y);
    if (!characterRoom) {
      locationByCharacterId.set(character.id, { kind:'outsideLocalAudibleRange', roomId:null, roomRect:null });
      return;
    }
    const location = locationByRoomId.get(characterRoom.id);
    assertNonNullable(location);
    locationByCharacterId.set(character.id, location);
  });
  return locationByCharacterId;
}

function _createLevelEffectDrawContext(characters:CharacterWithEffects[], rooms:Room[], activeRoom:Room,
    isActiveRoomObscured:boolean, isLevelComplete:boolean, scalingFactors:ScalingFactors,
    framePresentationIndex:FramePresentationIndex):LevelEffectDrawContext {
  const roomLocationById = _createRoomLocationById(rooms, activeRoom, scalingFactors);
  return {
    characterLocationById:_createCharacterLocationById(characters, rooms, roomLocationById),
    roomLocationById,
    framePresentationIndex,
    roomRectById:new Map(rooms.map(room => [room.id, room.rect])),
    activeRoomId:activeRoom.id,
    activeRoomRect:activeRoom.rect,
    isActiveRoomObscured,
    isLevelComplete,
    activeRoomTopCenterCanvasPoint:projectRoomPointWithDepth(
      activeRoom.rect.x + activeRoom.rect.width / 2,
      activeRoom.rect.y + LEVEL_EFFECT_CEILING_MARGIN_Y,
      0,
      scalingFactors
    )
  };
}

/** Updates scaling for canvas or camera changes and returns the current factors. */
export function updateScalingFactorsAsNeeded(gameState:GameState, context:CanvasRenderingContext2D):ScalingFactors {
  const destW = context.canvas.width;
  const destH = context.canvas.height;
  let scalingFactors = gameState.scalingFactors;
  assertNonNullable(scalingFactors);
  const destSizeChanged = scalingFactors.destWidth !== destW || scalingFactors.destHeight !== destH;
  if (destSizeChanged
    || scalingFactors.sourceX !== gameState.camera.currentRect.x || scalingFactors.sourceY !== gameState.camera.currentRect.y
    || scalingFactors.sourceWidth !== gameState.camera.currentRect.width || scalingFactors.sourceHeight !== gameState.camera.currentRect.height) {
    scalingFactors = calcScalingFactorsForRect(gameState.camera.currentRect, destW, destH);
    const levelCameraRect = calcLevelCameraRect(gameState.baseRooms, destW / destH, gameState.groundFloorY,
      TIME_SLIDER_BOTTOM_RATIO);
    gameState.roomTitleWrapScalingFactors = calcScalingFactorsForRect(levelCameraRect, destW, destH);
    if (destSizeChanged) gameState.roomTitleWrapsByRoomId.clear();
    scalingFactors = _adjustRoomLineWidths(scalingFactors, levelCameraRect.height / gameState.camera.currentRect.height);
    gameState.scalingFactors = scalingFactors;
  }
  return scalingFactors;
}

/** Renders the current frame and returns the confirmed item or character hover (both null if neither).
 * May update presentation state, but not gameplay or saved progress. See ADR 025.
 */
export function drawGameState(gameState:GameState, context:CanvasRenderingContext2D, metaTime:number,
  canvasPointer:Point|null = null, overlayPointer:Point|null = canvasPointer) {
  // Prepare shared frame state and hover eligibility.
  prepareRoomShellCache(gameState, context.canvas.width, context.canvas.height);
  const { activeCharacter, activeRoom, characters, rooms, movingCharacterIds, fadeOutAmount } = gameState.timelineSnapshot;
  const isActiveRoomObscured = gameState.discoveryState.obscuredRoomIds.has(activeRoom.id);
  const canShowHoverPopovers = fadeOutAmount === 0 && gameState.canvasTimeSlider.state !== 'Active'
    && (gameState.isLevelComplete || !isActiveRoomObscured);
  const hoveredCharacterHighlightId = _findHoveredCharacterHighlightId(gameState, canShowHoverPopovers);
  const hoveredItemHighlightId = _findHoveredItemHighlightId(rooms, gameState, canShowHoverPopovers);

  // Draw the scene background and prepare per-room content.
  const drawnExitIds = new Set<string>();
  const { width:canvasWidth, height:canvasHeight } = context.canvas;
  const layoutPlanner = new CanvasLayoutPlanner(canvasWidth, canvasHeight,
    getOverlayBottom(canvasWidth, canvasHeight, gameState.imageSet));
  _drawGround(gameState, context);
  _drawRoomSilhouettes(gameState, context);
  const roomRenderStates = rooms.map(room => {
    const charactersInRoom = findCharactersWithEffectsInRoom(room, characters);
    const isActive = activeRoom.id === room.id;
    return { room, charactersInRoom, isActive };
  });

  // Draw rooms and collect presentation data for deferred effects.
  const characterEffectDrawEntries:CharacterEffectDrawEntry[] = [];
  const characterBubbleAnchorById = new Map<string, CanvasBubbleAnchor>();
  const itemBubbleAnchorById = new Map<string, CanvasBubbleAnchor>();
  for (const { room, charactersInRoom, isActive } of roomRenderStates) {
    // Draw the room shell, obscurity, and exits.
    const drewCachedRoomShell = _drawCachedRoomShell(room, gameState, isActive, context);
    if (drewCachedRoomShell) {
      if (gameState.discoveryState.obscuredRoomIds.has(room.id) && !gameState.isLevelComplete
        && gameState.discoveryState.discoveredRoomIds.has(room.id)) {
        drawObscuredRoom(room, gameState.scalingFactors, context, metaTime);
      }
      drawRoomShellExits(room, rooms, characters, drawnExitIds,
        gameState.scalingFactors, context, gameState.isLevelComplete, isActive, layoutPlanner, gameState.imageSet,
        gameState.discoveryState.discoveredRoomIds.has(room.id));
    } else {
      drawCacheableRoomShell(room, rooms, isActive, gameState.groundFloorY, gameState.scalingFactors,
        context, gameState.isLevelComplete, false, gameState.imageSet, false,
        gameState.discoveryState.discoveredRoomIds.has(room.id), gameState.discoveryState.obscuredRoomIds.has(room.id));
      if (gameState.discoveryState.obscuredRoomIds.has(room.id) && !gameState.isLevelComplete
        && gameState.discoveryState.discoveredRoomIds.has(room.id)) {
        drawObscuredRoom(room, gameState.scalingFactors, context, metaTime);
      }
      drawRoomShellExits(room, rooms, characters, drawnExitIds,
        gameState.scalingFactors, context, gameState.isLevelComplete, isActive, layoutPlanner, gameState.imageSet,
        gameState.discoveryState.discoveredRoomIds.has(room.id));
    }

      // Draw discovered contents and collect effect anchors.
    if (!gameState.discoveryState.discoveredRoomIds.has(room.id)) continue;
    const roomDrawResult = drawRoomCharactersAndEffects(
      room, charactersInRoom, isActive, activeCharacter, hoveredCharacterHighlightId,
      hoveredItemHighlightId, gameState.scalingFactors, context, gameState.time, metaTime,
      gameState.imageSet, gameState.discoveryState, movingCharacterIds, gameState.isLevelComplete, layoutPlanner);
    characterEffectDrawEntries.push(...roomDrawResult.characterEffectDrawEntries);
    roomDrawResult.characterBubbleAnchorById.forEach((anchor, id) => characterBubbleAnchorById.set(id, anchor));
    roomDrawResult.itemBubbleAnchorById.forEach((anchor, id) => itemBubbleAnchorById.set(id, anchor));
    drawRoomTitle(room, isActive, gameState, context, layoutPlanner);
    if (!_drawCachedRoomRoof(room, gameState, context)) {
      drawRoomRoofs(room, gameState.baseRooms, gameState.groundFloorY, gameState.scalingFactors, context);
    }
  }

  // Dispatch effects that require complete room presentation data.
  handleCharacterAfterLevelDrawEffects(
    characterEffectDrawEntries, gameState.scalingFactors, gameState.time, metaTime, context);
  handleAfterLevelDrawEffects(
    characters,
    gameState.metaTimeEffects,
    gameState.scalingFactors,
    gameState.time,
    _createLevelEffectDrawContext(characters, rooms, activeRoom, isActiveRoomObscured,
      gameState.isLevelComplete, gameState.scalingFactors,
      { characterBubbleAnchorById, itemBubbleAnchorById }),
    metaTime,
    context
  );

  gameState.renderedCharacterPartsById.clear();
  for (const { character, renderedParts } of characterEffectDrawEntries) {
    gameState.renderedCharacterPartsById.set(character.id, renderedParts);
  }

  // Confirm the hover using the displayed frame, even when the pointer has not moved.
  const hoveredContent = canShowHoverPopovers && canvasPointer && (gameState.hoveredItemId || gameState.hoveredCharacterId)
    ? findHoveredVisibleContent(gameState, characters, ...canvasToGamePosition(...canvasPointer, gameState.scalingFactors))
    : null;
  const item = hoveredContent?.type === 'item' && hoveredContent.item.id === gameState.hoveredItemId
    ? hoveredContent.item : null;
  const character = hoveredContent?.type === 'character' && hoveredContent.character.id === gameState.hoveredCharacterId
    ? hoveredContent.character : null;
  if (canShowHoverPopovers && gameState.hoveredItemId) {
    const hoveredItem = item && findHoveredItem(rooms, item.id,
      gameState.isLevelComplete, gameState.discoveryState.discoveredRoomIds);
    if (hoveredItem) {
      drawItemPopover(hoveredItem.room, hoveredItem.item, gameState.scalingFactors, context, gameState.imageSet, layoutPlanner);
    }
  } else if (canShowHoverPopovers && gameState.hoveredCharacterId) {
    const hoveredCharacter = character;
    if (hoveredCharacter) {
      const hoveredCharacterRoom = findRoomAtPosition(gameState.baseRooms, hoveredCharacter.position.x, hoveredCharacter.position.y);
      drawCharacterPopover(hoveredCharacter, gameState.scalingFactors, context, gameState.time, gameState.imageSet,
        gameState.discoveryState.titleKnownCharacterIds.has(hoveredCharacter.id), movingCharacterIds,
        layoutPlanner, hoveredCharacterRoom);
    }
  } else if (canShowHoverPopovers && canvasPointer && gameState.hoveredExitKey) {
    const hoveredExit = _findHoveredExit(gameState);
    if (hoveredExit) {
      const room1 = findRoom(gameState.baseRooms, hoveredExit.room1Id);
      const room2 = findRoom(gameState.baseRooms, hoveredExit.room2Id);
      assertNonNullable(room1, `room ${hoveredExit.room1Id} not found`);
      assertNonNullable(room2, `room ${hoveredExit.room2Id} not found`);
      drawExitPopover(hoveredExit, room1, room2, gameState.baseItemsById, gameState.discoveryState.discoveredRoomIds,
        gameState.scalingFactors, context, layoutPlanner);
    }
  }

  _drawSceneFade(context, gameState.timelineSnapshot);
  drawOverlay(gameState, context, metaTime, canvasPointer, overlayPointer);

  // Draw optional developer layout diagnostics last.
  _drawReservedRects(layoutPlanner, context);
  return { item, character };
}
