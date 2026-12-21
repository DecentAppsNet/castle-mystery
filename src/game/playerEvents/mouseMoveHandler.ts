/* This file handles pointer hover targets, viewed items, and room navigation targets.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import GameState from "../types/GameState";
import MouseMoveEvent from "./types/MouseMoveEvent";
import Room from "../types/Room";
import CharacterWithEffects from "../types/CharacterWithEffects";
import { findFadeOutAmountAtTime } from "../timeline";
import { findActiveVisibleRoom, findVisibleHoveredRoom, findHoveredVisibleContent, findExitAtPosition, findNavigableRoomAtPosition } from "./hoverStateUtil";

function _recordViewedItem(gameState:GameState, item:{ id:string, title:string }) {
  gameState.viewedItemIds.add(item.id);
  gameState.viewedItemIds.add(item.title);
}

export function clearHoverTargets(gameState:GameState) {
  gameState.hoveredItemId = null;
  gameState.hoveredCharacterId = null;
  gameState.hoveredExitKey = null;
  gameState.hoveredRoomId = null;
}

function _findHoverInteractionRoom(gameState:GameState, x:number, y:number):Room|null {
  return gameState.isLevelComplete
    ? findVisibleHoveredRoom(gameState, x, y)
    : findActiveVisibleRoom(gameState);
}

export function updateGameStateForMouseMove(gameState:GameState, snapshotCharacters:CharacterWithEffects[], event:MouseMoveEvent) {
  if (findFadeOutAmountAtTime(gameState.timeline.keyframes, gameState.time) > 0) {
    clearHoverTargets(gameState);
    return;
  }
  const interactionRoom = _findHoverInteractionRoom(gameState, event.x, event.y);
  const hoveredContent = findHoveredVisibleContent(gameState, snapshotCharacters, event.x, event.y);
  const hoveredItem = hoveredContent?.type === 'item' ? hoveredContent.item : null;
  gameState.hoveredItemId = hoveredItem?.id ?? null;
  if (hoveredItem) _recordViewedItem(gameState, hoveredItem);
  gameState.hoveredCharacterId = hoveredContent?.type === 'character' ? hoveredContent.character.id : null;
  const hoveredExit = interactionRoom && !hoveredItem && !gameState.hoveredCharacterId
    ? findExitAtPosition(interactionRoom, event.x, event.y, gameState) : null;
  gameState.hoveredExitKey = hoveredExit?.id ?? null;
  gameState.hoveredRoomId = findNavigableRoomAtPosition(gameState, event.x, event.y)?.id ?? null;
}