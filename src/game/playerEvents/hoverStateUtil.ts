/* This file groups shared pointer-hit testing and room visibility helpers for player events.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assertNonNullable } from "decent-portal";
import { getExitHoverRect } from "../drawing/exitDrawUtil";
import { gameToCanvasPosition } from "../drawing/drawUtil";
import { isRoomItemPositionOccupied } from "../drawing/itemDrawUtil";
import { createDrawableContents } from "../drawing/roomDrawUtil";
import { isCharacterInteractive, isItemInteractive } from "../interactivityUtil";
import { isPositionInOrOnRect } from "../rectUtil";
import GameState from "../types/GameState";
import Room from "../types/Room";
import RoomExit from "../types/RoomExit";
import ExitType from "../types/ExitType";
import { findCharactersWithEffectsInRoom, findRoom, findRoomAtPosition } from "../roomUtil";
import CharacterWithEffects from "../types/CharacterWithEffects";
import { createRoomContentDisplayLayout } from "../roomContentDisplayPositionUtil";
import Item from "../types/Item";
import Point from "../types/Point";
import { isCharacterPositionOccupied } from "./characterHitUtil";

export function findHoveredItem(rooms:ReadonlyArray<Room>, hoveredItemId:string|null,
    isLevelComplete:boolean, discoveredRoomIds:ReadonlySet<string>):{room:Room, item:Item}|null {
  if (!hoveredItemId) return null;
  const candidateRooms = isLevelComplete
    ? rooms.filter(room => discoveredRoomIds.has(room.id))
    : rooms;
  for (const room of candidateRooms) {
    const item = room.items.find(item => item.id === hoveredItemId && item.isVisible) || null;
    if (item) return { room, item };
  }
  return null;
}

function _findHoveredRoomContent(gameState:GameState, room:Room, characters:CharacterWithEffects[], canvasPoint:Point) {
  // Resolve the same movement-aware geometry used by room drawing.
  const charactersInRoom = findCharactersWithEffectsInRoom(room, characters);
  const displayLayout = createRoomContentDisplayLayout(room, charactersInRoom,
    gameState.timelineSnapshot.movingCharacterIds);
  const contents = createDrawableContents(room, charactersInRoom,
    gameState.discoveryState.discoveredItemIds, true, displayLayout);

  // Hit-test from front to back using the resolved drawable ordering.
  const [canvasX, canvasY] = canvasPoint;
  for (let i = contents.length - 1; i >= 0; --i) {
    const content = contents[i];
    if (content.type === 'item' && isItemInteractive(content.item) && isRoomItemPositionOccupied(
      content.item, content.displayPosition, canvasX, canvasY, gameState.scalingFactors, gameState.imageSet)) return content;
    if (content.type === 'character' && isCharacterInteractive(content.character)) {
      const parts = gameState.renderedCharacterPartsById.get(content.character.id);
      if (parts && isCharacterPositionOccupied(parts, canvasPoint, gameState.imageSet)) return content;
    }
  }
  return null;
}

export function findExitAtPosition(room:Room, x:number, y:number, gameState:GameState):RoomExit|null {
  for (let i = room.exits.length - 1; i >= 0; --i) {
    const exit = room.exits[i];
    const room1 = findRoom(gameState.baseRooms, exit.room1Id);
    const room2 = findRoom(gameState.baseRooms, exit.room2Id);
    assertNonNullable(room1, `room ${exit.room1Id} not found`);
    assertNonNullable(room2, `room ${exit.room2Id} not found`);
    if (exit.exitType === ExitType.doorway
      && room1.isOutside
      && room2.isOutside) continue;
    const rect = getExitHoverRect(exit, gameState.scalingFactors);
    const isInside = isPositionInOrOnRect(x, y, rect);
    if (isInside) return exit;
  }
  return null;
}

export function findActiveVisibleRoom(gameState:GameState):Room|null {
  const activeRoom = gameState.timelineSnapshot.activeRoom;
  if (!gameState.isLevelComplete && gameState.discoveryState.obscuredRoomIds.has(activeRoom.id)) return null;
  return activeRoom;
}

export function findHoveredVisibleContent(gameState:GameState, characters:CharacterWithEffects[], x:number, y:number) {
  const canvasPoint = gameToCanvasPosition(x, y, gameState.scalingFactors);
  if (!gameState.isLevelComplete) {
    const room = findActiveVisibleRoom(gameState);
    return room ? _findHoveredRoomContent(gameState, room, characters, canvasPoint) : null;
  }

  const { rooms } = gameState.timelineSnapshot;
  for (let roomI = rooms.length - 1; roomI >= 0; --roomI) {
    const room = rooms[roomI];
    if (!gameState.discoveryState.discoveredRoomIds.has(room.id)) continue;
    const content = _findHoveredRoomContent(gameState, room, characters, canvasPoint);
    if (content) return content;
  }
  return null;
}

export function findVisibleHoveredRoom(gameState:GameState, x:number, y:number):Room|null {
  const hoveredRoom = findRoomAtPosition(gameState.baseRooms, x, y);
  if (!hoveredRoom || !gameState.discoveryState.discoveredRoomIds.has(hoveredRoom.id)
    || (!gameState.isLevelComplete && gameState.discoveryState.obscuredRoomIds.has(hoveredRoom.id))) return null;
  return hoveredRoom;
}

export function findNavigableRoomAtPosition(gameState:GameState, x:number, y:number):Room|null {
  const hoveredRoom = findVisibleHoveredRoom(gameState, x, y);
  if (!hoveredRoom) return null;
  if (gameState.timelineSnapshot.activeRoom.id === hoveredRoom.id) return null;
  return hoveredRoom;
}