/* This file groups room-focused drawing helpers, including room shells, exits, and in-room contents.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assertNonNullable } from "decent-portal";

import { createVisualBodyLayout, getHandArmPartKind } from "@/game/characterBody";
import CanvasLayoutPlanner from "@/game/CanvasLayoutPlanner";
import { isCharacterInteractive, isItemInteractive } from "@/game/interactivityUtil";
import { roomHeightToLayerCount, roomWidthToColumnCount } from "@/game/roomGridUtil";
import { createCharacterCanvasLayout, drawCharacter, drawObscuredActiveCharacter } from "./characterDrawUtil";
import { getCharacterSpeechAnchor } from "./characterDrawUtil";
import {
  ACTIVE_BACK_WALL_TEXTURE_LIGHTNESS,
  ACTIVE_FLOOR_TEXTURE_LIGHTNESS,
  ACTIVE_RIGHT_WALL_TEXTURE_LIGHTNESS,
  COLOR_ACTIVE_FLOOR_FILL,
  COLOR_ACTIVE_RIGHT_WALL_FILL,
  COLOR_ACTIVE_ROOM_FILL,
  COLOR_BLACK,
  COLOR_DARK_GRAY,
  INACTIVE_BACK_WALL_TEXTURE_LIGHTNESS,
  INACTIVE_FLOOR_TEXTURE_LIGHTNESS,
  INACTIVE_RIGHT_WALL_TEXTURE_LIGHTNESS,
  COLOR_INACTIVE_FLOOR_FILL,
  COLOR_INACTIVE_RIGHT_WALL_FILL,
  COLOR_INACTIVE_ROOM_FILL,
  COLOR_ROOM_TITLE_TEXT
} from "./drawColorConstants";
import { gameToCanvasPosition } from "./drawUtil";
import { drawTemporaryRightWallDoorVectorOverlay, getExitCanvasRect, getProjectedExitCanvasRect } from "./exitDrawUtil";
import { drawRoomItem, findVisibleRoomItems } from "./itemDrawUtil";
import { compareNonStairDrawableContents, mergeStairsWithSortedContents, RoomDrawableContent } from "./roomContentDrawOrderUtil";
import { wrapRoomTitle } from "./roomTitleLayoutUtil";
import { drawFloorPanel, drawRightWallPanel } from "./roomPanelDrawUtil";
import { projectRoomPointWithDepth } from "./roomPanelProjectionUtil";
import { drawRoomRoofs } from "./roomRoofDrawUtil";
import { drawStairPart } from "./stairDrawUtil";
import { createTiledTextureFaceCanvas } from "./textureFaceDrawUtil";
import { findTexturePrimaryImageOperation } from "@/game/textureUtil";
import { getHeldItemBubbleAnchor, hasDrawnUndiscoveredHeldItem } from "./characters/characterHeldItemDrawUtil";
import Character from "../types/Character";
import GameState from "../types/GameState";
import Room from "../types/Room";
import RoomExit from "../types/RoomExit";
import ScalingFactors from "../types/ScalingFactors";
import { ImageSet } from "@/imageLoading";
import ExitType from "../types/ExitType";
import StairPart, { StairPartType } from "../types/StairPart";
import { findRoom } from "../roomUtil";
import { getCharacterCanvasRect } from "./characterDrawUtil";
import { getItemCanvasRectInRoom, getItemCanvasPositionInRoom } from "./itemDrawUtil";
import Point from '../types/Point';
import { calcUndiscoveredMarkerHeightPixels, drawUndiscoveredMarker } from "./undiscoveredMarkerDrawUtil";
import DiscoveryState from "../types/DiscoveryState";
import { createRoomContentDisplayLayout } from "../roomContentDisplayPositionUtil";
import RoomContentDisplayLayout from "../types/RoomContentDisplayLayout";
import CharacterWithEffects from "../types/CharacterWithEffects";
import CharacterEffectDrawContext from "../effects/types/CharacterEffectDrawContext";
import CharacterCanvasAnatomy from "../effects/types/CharacterCanvasAnatomy";
import { handleAfterCharacterDrawEffects, handleBeforeCharacterDrawEffects } from "./characters/characterEffectDispatchUtil";
import RoomDrawResult from "./types/RoomDrawResult";
import { aggregateSpriteOverrides, collectAnatomyOverrides } from '@/game/effects/spriteOverrideUtil';

function _createEmptyRoomDrawResult():RoomDrawResult {
  return {
    characterEffectDrawEntries:[],
    characterBubbleAnchorById:new Map(),
    itemBubbleAnchorById:new Map()
  };
}

const OPEN_DOOR_NEARNESS = 2;
const CX_ROOM_TITLE_MARGIN = 2;
const ROOM_TITLE_OUTLINE_WIDTH_RATIO = 0.15;
const CHARACTER_SWAY_INTERVAL = 3500;
const CHARACTER_SWAY_DEGREES = 1;

function _drawRoomBackWall(room:Room, imageSet:ImageSet|null, scaledTopLeft:[number, number], scaledWidth:number,
  scaledHeight:number, context:CanvasRenderingContext2D, textureLightness:number) {
  const backWallTexture = room.backWallTexture;
  const backWallTextureImageOperation = backWallTexture ? findTexturePrimaryImageOperation(backWallTexture) : null;
  if (!backWallTexture || !backWallTextureImageOperation || !imageSet) {
    context.fillRect(scaledTopLeft[0], scaledTopLeft[1], scaledWidth, scaledHeight);
    return;
  }

  const roomColumnCount = roomWidthToColumnCount(room.rect.width);
  const roomLayerCount = roomHeightToLayerCount(room.rect.height);
  const faceImage = createTiledTextureFaceCanvas(
    imageSet,
    backWallTexture,
    roomColumnCount,
    roomLayerCount,
    textureLightness,
    `${room.id}|backWallTexture`
  );
  if (!faceImage) {
    context.fillRect(scaledTopLeft[0], scaledTopLeft[1], scaledWidth, scaledHeight);
    return;
  }

  context.save();
  context.beginPath();
  context.rect(scaledTopLeft[0], scaledTopLeft[1], scaledWidth, scaledHeight);
  context.clip();
  context.drawImage(faceImage.image, scaledTopLeft[0], scaledTopLeft[1], scaledWidth, scaledHeight);
  context.restore();
}

function _isCharacterNearExit(character:Character, exit:RoomExit):boolean {
  const dx = character.position.x - exit.x;
  const dy = character.position.y - exit.y;
  return dx * dx + dy * dy <= OPEN_DOOR_NEARNESS * OPEN_DOOR_NEARNESS;
}

function _findDisplayedExitType(exit:RoomExit, characters:Character[], showFullContents:boolean):ExitType {
  if (exit.exitType === ExitType.doorway) return exit.exitType;
  if (!showFullContents) return exit.exitType;
  return characters.some(character => _isCharacterNearExit(character, exit)) ? ExitType.doorway : exit.exitType;
}

function _shouldRoomDrawExit(room:Room, exit:RoomExit):boolean {
  return exit.x === room.rect.x + room.rect.width;
}

function _drawRoomExit(room:Room, exit:RoomExit, characters:Character[], showFullContents:boolean,
  rooms:ReadonlyArray<Room>, scalingFactors:ScalingFactors, context:CanvasRenderingContext2D, drawnExitIds:Set<string>,
  isActive:boolean, imageSet:ImageSet|null = null, layoutPlanner:CanvasLayoutPlanner|null = null) {
  if (!_shouldRoomDrawExit(room, exit)) return;
  if (drawnExitIds.has(exit.id)) return;
  drawnExitIds.add(exit.id);
  const room1 = findRoom(rooms as Room[], exit.room1Id);
  const room2 = findRoom(rooms as Room[], exit.room2Id);
  assertNonNullable(room1, `room ${exit.room1Id} not found`);
  assertNonNullable(room2, `room ${exit.room2Id} not found`);
  if (room1.isOutside && room2.isOutside) return;
  if (layoutPlanner) layoutPlanner.reserveRect(getProjectedExitCanvasRect(exit, scalingFactors));
  const displayedExitType = _findDisplayedExitType(exit, characters, showFullContents);
  const { height } = getExitCanvasRect(exit, scalingFactors);
  const rightWallTextureLightness = showFullContents || isActive ? ACTIVE_RIGHT_WALL_TEXTURE_LIGHTNESS : INACTIVE_RIGHT_WALL_TEXTURE_LIGHTNESS;
  drawTemporaryRightWallDoorVectorOverlay(room, exit, displayedExitType, scalingFactors, context, height, imageSet, rightWallTextureLightness);
}

function _calcStairPartSortDepth(stairPart:StairPart):number {
  return stairPart.z;
}

function _calcStairPartSortX(stairPart:StairPart):number {
  switch(stairPart.type) {
    case StairPartType.flight:
      return (stairPart.startPosition.x + stairPart.endPosition.x) / 2;
    case StairPartType.landing:
    case StairPartType.catwalk:
      return stairPart.leftX + stairPart.width / 2;
  }
}

export function drawCacheableRoomShell(room:Room, rooms:ReadonlyArray<Room>, isActive:boolean,
  groundFloorY:number, scalingFactors:ScalingFactors, context:CanvasRenderingContext2D,
  showFullContents:boolean = false, includeUndiscovered:boolean = false, imageSet:ImageSet|null = null,
  includeRoof:boolean = true, isRoomDiscovered:boolean = false, isRoomObscured:boolean = false) {
  if (!includeUndiscovered && !isRoomDiscovered) return;
  isRoomObscured = isRoomObscured && !showFullContents;
  const scaledTopLeft = gameToCanvasPosition(room.rect.x, room.rect.y, scalingFactors);
  const scaledBottomRight = gameToCanvasPosition(room.rect.x + room.rect.width, room.rect.y + room.rect.height, scalingFactors);
  const scaledWidth = scaledBottomRight[0] - scaledTopLeft[0];
  const scaledHeight = scaledBottomRight[1] - scaledTopLeft[1];
  const backWallTextureLightness = showFullContents || isActive ? ACTIVE_BACK_WALL_TEXTURE_LIGHTNESS : INACTIVE_BACK_WALL_TEXTURE_LIGHTNESS;
  const floorTextureLightness = showFullContents || isActive ? ACTIVE_FLOOR_TEXTURE_LIGHTNESS : INACTIVE_FLOOR_TEXTURE_LIGHTNESS;
  const rightWallTextureLightness = showFullContents || isActive ? ACTIVE_RIGHT_WALL_TEXTURE_LIGHTNESS : INACTIVE_RIGHT_WALL_TEXTURE_LIGHTNESS;
  context.lineWidth = scalingFactors.roomLineWidth;
  context.fillStyle = isRoomObscured ? COLOR_BLACK : (showFullContents || isActive ? COLOR_ACTIVE_ROOM_FILL : COLOR_INACTIVE_ROOM_FILL);
  context.strokeStyle = COLOR_DARK_GRAY;
  if (!room.isOutside) {
    _drawRoomBackWall(room, isRoomObscured ? null : imageSet, scaledTopLeft, scaledWidth, scaledHeight, context, backWallTextureLightness);
    context.strokeRect(scaledTopLeft[0], scaledTopLeft[1], scaledWidth, scaledHeight);
  }
  context.fillStyle = isRoomObscured
    ? COLOR_BLACK
    : (showFullContents || isActive ? COLOR_ACTIVE_FLOOR_FILL : COLOR_INACTIVE_FLOOR_FILL);
  drawFloorPanel(room, rooms, scalingFactors, context, isRoomObscured ? null : imageSet, floorTextureLightness);
  context.fillStyle = isRoomObscured
    ? COLOR_BLACK
    : (showFullContents || isActive ? COLOR_ACTIVE_RIGHT_WALL_FILL : COLOR_INACTIVE_RIGHT_WALL_FILL);
  drawRightWallPanel(room, rooms, scalingFactors, context, isRoomObscured ? null : imageSet, rightWallTextureLightness);
  if (includeRoof) drawRoomRoofs(room, rooms, groundFloorY, scalingFactors, context);
}

export function drawRoomShellExits(room:Room, rooms:ReadonlyArray<Room>, characters:Character[], drawnExitIds:Set<string>,
  scalingFactors:ScalingFactors, context:CanvasRenderingContext2D, showFullContents:boolean = false,
  isActive:boolean = false, layoutPlanner:CanvasLayoutPlanner|null = null, imageSet:ImageSet|null = null,
  isRoomDiscovered:boolean = false) {
  if (!isRoomDiscovered) return;
  room.exits.forEach(exit => _drawRoomExit(room, exit, characters, showFullContents, rooms, scalingFactors, context, drawnExitIds, isActive, imageSet, layoutPlanner));
}

function _calcRoomTitleMaxWidth(room:Room, scalingFactors:ScalingFactors):number {
  const titleMargin = Math.min(CX_ROOM_TITLE_MARGIN, room.rect.width / 2);

  const [leftX] = projectRoomPointWithDepth(room.rect.x + titleMargin, room.rect.y + room.rect.height / 2, 1, scalingFactors);
  const [rightX] = projectRoomPointWithDepth(room.rect.x + room.rect.width - titleMargin, room.rect.y + room.rect.height / 2, 1, scalingFactors);
  return Math.max(0, rightX - leftX);
}

function _getWrappedRoomTitleLines(gameState:GameState, room:Room, context:CanvasRenderingContext2D):string[] {
  const cachedLines = gameState.roomTitleWrapsByRoomId.get(room.id);
  if (cachedLines) return cachedLines;

  const wrapScalingFactors = gameState.roomTitleWrapScalingFactors;
  const wrapFont = `${wrapScalingFactors.roomFontHeight}px im-fell-english`;
  const lines = wrapRoomTitle(room.title, _calcRoomTitleMaxWidth(room, wrapScalingFactors), titleText => {
    context.save();
    context.font = wrapFont;
    const measuredWidth = context.measureText(titleText).width;
    context.restore();
    return measuredWidth;
  });
  gameState.roomTitleWrapsByRoomId.set(room.id, lines);
  return lines;
}

function _getRoomTitleCanvasRect(room:Room, gameState:GameState, context:CanvasRenderingContext2D) {
  const scalingFactors = gameState.scalingFactors;
  const [centerX, centerY] = projectRoomPointWithDepth(
    room.rect.x + room.rect.width / 2,
    room.rect.y + room.rect.height / 2,
    1,
    scalingFactors
  );
  const lines = _getWrappedRoomTitleLines(gameState, room, context);
  context.save();
  context.font = `${scalingFactors.roomFontHeight}px im-fell-english`;
  const maxLineWidth = lines.reduce((maxWidth, line) => Math.max(maxWidth, context.measureText(line).width), 0);
  context.restore();
  const totalTextHeight = lines.length * scalingFactors.roomFontHeight;
  return {
    x:centerX - maxLineWidth / 2,
    y:centerY - totalTextHeight / 2,
    width:maxLineWidth,
    height:totalTextHeight
  };
}

export function drawRoomTitle(room:Room, isActive:boolean, gameState:GameState, context:CanvasRenderingContext2D,
    layoutPlanner:CanvasLayoutPlanner|null = null) {
  if (!gameState.discoveryState.discoveredRoomIds.has(room.id)) return;
  if (room.title.length === 0) return;

  if (layoutPlanner) layoutPlanner.reserveRect(_getRoomTitleCanvasRect(room, gameState, context));

  const scalingFactors = gameState.scalingFactors;
  const [centerX, centerY] = projectRoomPointWithDepth(
    room.rect.x + room.rect.width / 2,
    room.rect.y + room.rect.height / 2,
    1,
    scalingFactors
  );
  const font = `${scalingFactors.roomFontHeight}px im-fell-english`;
  const lines = _getWrappedRoomTitleLines(gameState, room, context);
  const lineHeight = scalingFactors.roomFontHeight;
  const totalTextHeight = lines.length * lineHeight;
  const firstLineCenterY = centerY - totalTextHeight / 2 + lineHeight / 2;

  context.save();
  if (!isActive) context.globalAlpha *= 0.5;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = font;
  context.fillStyle = COLOR_ROOM_TITLE_TEXT;
  context.lineWidth = Math.max(1, scalingFactors.roomFontHeight * ROOM_TITLE_OUTLINE_WIDTH_RATIO);
  context.strokeStyle = COLOR_BLACK;

  lines.forEach((line, lineIndex) => {
    const lineCenterY = firstLineCenterY + lineIndex * lineHeight;
    context.strokeText(line, centerX, lineCenterY);
    context.fillText(line, centerX, lineCenterY);
  });
  context.restore();
}

export function createDrawableContents(room:Room, charactersInRoom:CharacterWithEffects[], 
  discoveredItemIds:ReadonlySet<string>, includeUndiscoveredItems:boolean,
  displayLayout:RoomContentDisplayLayout = createRoomContentDisplayLayout(room, charactersInRoom)):RoomDrawableContent[] {
  const stairContents = room.stairParts.map((stairPart, stairIndex) => ({
    type:'stair' as const,
    depth:_calcStairPartSortDepth(stairPart),
    x:_calcStairPartSortX(stairPart),
    sortId:`stair-${stairIndex}`,
    stairPart
  }));
  const sortedNonStairContents = [
    ...charactersInRoom.filter(character => character.isVisible).map(character => {
      const layoutEntry = displayLayout.characterLayoutById.get(character.id);
      assertNonNullable(layoutEntry);
      const { displayPosition, squarePosition:snappedPosition, painterOrderAnchor, stackMemberI } = layoutEntry;
      return {
        type:'character' as const,
        depth:displayPosition.z,
        x:displayPosition.x,
        y:displayPosition.y,
        sortId:character.id,
        character,
        displayPosition,
        snappedPosition,
        painterOrderAnchor,
        stackMemberI
      };
    }),
    ...findVisibleRoomItems(room, discoveredItemIds, includeUndiscoveredItems)
      .map(item => {
        const layoutEntry = displayLayout.itemLayoutById.get(item.id);
        assertNonNullable(layoutEntry);
        const { displayPosition, painterOrderAnchor, stackMemberI } = layoutEntry;
        return {
          type:'item' as const,
          depth:displayPosition.z,
          x:displayPosition.x,
          y:displayPosition.y,
          sortId:item.id,
          item,
          displayPosition,
          painterOrderAnchor,
          stackMemberI
        };
      })
  ].sort(compareNonStairDrawableContents);

  return mergeStairsWithSortedContents(stairContents, sortedNonStairContents);
}

 function _shouldDrawUndiscoveredMarkerForCharacter(character:Character, discoveryState:DiscoveryState):boolean {
    if (!isCharacterInteractive(character)) return false;
    const isSkinDiscovered = discoveryState.discoveredSkinIds.has(character.skinId);
    const hasUndiscoveredHeldItems = hasDrawnUndiscoveredHeldItem(character, discoveryState.discoveredItemIds);
    return !isSkinDiscovered || hasUndiscoveredHeldItems;
  }

function _drawRoomContents(room:Room, charactersInRoom:CharacterWithEffects[], activeCharacter:CharacterWithEffects,
    hoveredCharacterId:string|null, hoveredItemId:string|null, scalingFactors:ScalingFactors,
    context:CanvasRenderingContext2D, gameTime:number, metaTime:number, imageSet:ImageSet, includeUndiscoveredItems:boolean,
    stairTextureLightness:{ top:number, side:number, front:number }, discoveryState:DiscoveryState,
  movingCharacterIds:ReadonlySet<string>, isCharacterInActiveRoom:boolean, isLevelComplete:boolean,
  layoutPlanner:CanvasLayoutPlanner|null = null):RoomDrawResult {

  // Resolve room content placement and drawing order.
  const displayLayout = createRoomContentDisplayLayout(room, charactersInRoom, movingCharacterIds);
  const contents = createDrawableContents(room, charactersInRoom, discoveryState.discoveredItemIds,
    includeUndiscoveredItems, displayLayout);

  // Calculate reusable current-frame layout and anatomy for every drawable character.
  const characterCanvasLayoutById = new Map<string, ReturnType<typeof createCharacterCanvasLayout>>();
  const characterAnatomyById = new Map<string, CharacterCanvasAnatomy>();
  const baseCharacterCenterById = new Map<string, Point>();
  const roomItemCenterOffsetById = new Map<string, Point>();
  contents.forEach(content => {
    if (content.type !== 'character') return;
    const canvasLayout = createCharacterCanvasLayout(
      content.character, content.displayPosition, scalingFactors, gameTime);
    characterCanvasLayoutById.set(content.character.id, canvasLayout);
    baseCharacterCenterById.set(content.character.id, canvasLayout.characterCenterCanvasPoint);
    characterAnatomyById.set(content.character.id, {
      anchorX:canvasLayout.layout.anchorX,
      anchorTopY:canvasLayout.anchorTopY,
      characterCenterCanvasPoint:canvasLayout.characterCenterCanvasPoint,
      headCenterCanvasPoint:[canvasLayout.layout.head.centerX, canvasLayout.layout.head.centerY],
      headRadius:canvasLayout.layout.head.radius
    });
    const [itemAnchorX, itemAnchorY] = getItemCanvasPositionInRoom(content.displayPosition, scalingFactors);
    for (const item of [content.character.leftHandItem, content.character.rightHandItem]) {
      if (!item) continue;
      const rect = getItemCanvasRectInRoom(item, content.displayPosition, scalingFactors, imageSet);
      roomItemCenterOffsetById.set(item.id, rect.width === 0 && rect.height === 0 ? [0, 0]
        : [rect.x + rect.width / 2 - itemAnchorX, rect.y + rect.height / 2 - itemAnchorY]);
    }
  });

  // Prepare completed geometry and defer painting until every character has been resolved.
  const result = _createEmptyRoomDrawResult();
  const drawContents:(() => void)[] = [];
  contents.forEach(content => {
    switch(content.type) {
      case 'stair':
        drawContents.push(() => drawStairPart(content.stairPart, room, scalingFactors, context, imageSet, stairTextureLightness));
        return;
      case 'item':
        drawContents.push(() => {
          if (layoutPlanner && isItemInteractive(content.item)) {
            layoutPlanner.reserveRect(getItemCanvasRectInRoom(content.item, content.displayPosition, scalingFactors, imageSet));
          }
          const itemAnchor = drawRoomItem(content.item, content.displayPosition, scalingFactors, context, imageSet,
            content.item.id === hoveredItemId, metaTime);
          result.itemBubbleAnchorById.set(content.item.id, itemAnchor);
        });
        return;
      case 'character':
        const characterCanvasLayout = characterCanvasLayoutById.get(content.character.id);
        assertNonNullable(characterCanvasLayout);
        const characterAnatomy = characterAnatomyById.get(content.character.id);
        assertNonNullable(characterAnatomy);
        const leftArm = getHandArmPartKind(content.character.rootBodyPart.imageUrl !== null,
          content.character.facingDirection, 'left');
        const characterContext:CharacterEffectDrawContext = {
          bodyOrientation:content.character.bodyOrientation,
          characterAnatomy,
          characterAnatomyById,
          imageSet,
          isActiveCharacter:content.character.id === activeCharacter.id,
          isCharacterInActiveRoom,
          isLevelComplete,
          isNearArmHoldingItem:(leftArm === 'nearArm' ? content.character.leftHandItem : content.character.rightHandItem) !== null,
          isFarArmHoldingItem:(leftArm === 'farArm' ? content.character.leftHandItem : content.character.rightHandItem) !== null,
          roomContentDisplayLayout:displayLayout
        };
        result.characterBubbleAnchorById.set(content.character.id, characterAnatomy);
        const isHighlighted = content.character.id === activeCharacter.id || content.character.id === hoveredCharacterId;
        const anatomyOverrides = collectAnatomyOverrides(content.character.effects, {
          bodyOrientation:characterContext.bodyOrientation,
          isNearArmHoldingItem:characterContext.isNearArmHoldingItem,
          isFarArmHoldingItem:characterContext.isFarArmHoldingItem,
          leftHandPartKind:leftArm === 'nearArm' ? 'nearHand' : 'farHand',
          scalingFactors,
          roomItemCenterOffsetById,
          baseCharacterCenterById,
          roomContentDisplayLayout:displayLayout
        }, gameTime, metaTime);
        const swayPhase = ((gameTime + content.character.randomSalt * CHARACTER_SWAY_INTERVAL) % CHARACTER_SWAY_INTERVAL) / CHARACTER_SWAY_INTERVAL;
        anatomyOverrides.push({
          spriteKind:'torso', transformType:'rotate',
          rotateRadians:Math.sin(swayPhase * 2 * Math.PI) * CHARACTER_SWAY_DEGREES * Math.PI / 180
        });
        const spriteOverrides = aggregateSpriteOverrides(anatomyOverrides, content.character);
        const visualLayout = createVisualBodyLayout(characterCanvasLayout.layout, spriteOverrides, content.character.facingDirection);
        result.characterEffectDrawEntries.push({ character:content.character, characterContext, renderedParts:visualLayout.parts });
        const heldItems = [
          { item:content.character.leftHandItem, hand:'left' as const },
          { item:content.character.rightHandItem, hand:'right' as const }
        ];
        heldItems.forEach(({ item, hand }) => {
          if (!item) return;
          const anchor = getHeldItemBubbleAnchor(
            item, content.character, visualLayout, hand, scalingFactors, imageSet);
          if (anchor) result.itemBubbleAnchorById.set(item.id, anchor);
        });
        drawContents.push(() => {
          if (layoutPlanner && isCharacterInteractive(content.character)) {
            layoutPlanner.reserveRect(getCharacterCanvasRect(
              content.character, content.displayPosition, scalingFactors, gameTime, imageSet, characterCanvasLayout));
          }
          handleBeforeCharacterDrawEffects(
            content.character.effects, scalingFactors, gameTime, metaTime, characterContext, context);
          drawCharacter(content.character, content.displayPosition, scalingFactors, context, gameTime, imageSet,
            isHighlighted, metaTime, { ...characterCanvasLayout, layout:visualLayout });
          handleAfterCharacterDrawEffects(content.character.effects, scalingFactors, gameTime, characterContext, context);
        });
        return;
    }
  });
  drawContents.forEach(draw => draw());

  // Draw discovery markers above the completed room content.
  contents.forEach(content => {
    if (content.type === 'item' && isItemInteractive(content.item) && !discoveryState.discoveredItemIds.has(content.item.id)) {
      const rect = getItemCanvasRectInRoom(content.item, content.displayPosition, scalingFactors, imageSet);
      drawUndiscoveredMarker(rect.x + rect.width / 2, rect.y + rect.height / 2 + calcUndiscoveredMarkerHeightPixels(scalingFactors) / 2, content.item.randomSalt, scalingFactors, context, metaTime);
    }
    if (content.type === 'character' && _shouldDrawUndiscoveredMarkerForCharacter(content.character, discoveryState)) {
      const { centerX, centerY } = getCharacterSpeechAnchor(
        content.character, content.displayPosition, scalingFactors, gameTime);
      drawUndiscoveredMarker(centerX, centerY, content.character.randomSalt, scalingFactors, context, metaTime);
    }
  });
  return result;
}

function _drawRoomStairsOnly(room:Room, scalingFactors:ScalingFactors, context:CanvasRenderingContext2D,
    imageSet:ImageSet, stairTextureLightness:{ top:number, side:number, front:number }) {
  room.stairParts.forEach(stairPart => drawStairPart(stairPart, room, scalingFactors, context, imageSet, stairTextureLightness));
}

export function drawRoomCharactersAndEffects(room:Room, charactersInRoom:CharacterWithEffects[], isActive:boolean, 
    activeCharacter:CharacterWithEffects,hoveredCharacterId:string|null, hoveredItemId:string|null, scalingFactors:ScalingFactors,
    context:CanvasRenderingContext2D, gameTime:number, metaTime:number, imageSet:ImageSet,
    discoveryState:DiscoveryState, movingCharacterIds:ReadonlySet<string>, showFullContents:boolean = false,
    layoutPlanner:CanvasLayoutPlanner|null = null):RoomDrawResult {
  if (!discoveryState.discoveredRoomIds.has(room.id)) return _createEmptyRoomDrawResult();
  const isRoomObscured = discoveryState.obscuredRoomIds.has(room.id) && !showFullContents;
  if (isRoomObscured) {
    if (isActive && activeCharacter) drawObscuredActiveCharacter(room, activeCharacter, scalingFactors, context, imageSet);
    return _createEmptyRoomDrawResult();
  }
  const stairTextureLightness = showFullContents || isActive
    ? { top:ACTIVE_FLOOR_TEXTURE_LIGHTNESS, side:ACTIVE_RIGHT_WALL_TEXTURE_LIGHTNESS, front:ACTIVE_BACK_WALL_TEXTURE_LIGHTNESS }
    : { top:INACTIVE_FLOOR_TEXTURE_LIGHTNESS, side:INACTIVE_RIGHT_WALL_TEXTURE_LIGHTNESS, front:INACTIVE_BACK_WALL_TEXTURE_LIGHTNESS };
  if (showFullContents || (isActive && activeCharacter)) {
    return _drawRoomContents(room, charactersInRoom, activeCharacter, hoveredCharacterId, hoveredItemId,
      scalingFactors, context, gameTime, metaTime, imageSet, true, stairTextureLightness, discoveryState,
      movingCharacterIds, isActive, showFullContents, layoutPlanner);
  }
  _drawRoomStairsOnly(room, scalingFactors, context, imageSet, stairTextureLightness);
  return _createEmptyRoomDrawResult();
}