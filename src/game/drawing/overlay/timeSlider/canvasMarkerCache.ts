/* This file owns the canvas timeline marker cache and its invalidation inputs.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import GameState from "@/game/types/GameState";
import { createCanvasMarkerModel } from "./itineraryMarkerUtil";
import CanvasMarkerModel from "./types/CanvasMarkerModel";

type CacheEntry = { inputs:readonly unknown[], obscuredRooms:string[], markers:CanvasMarkerModel };

const markerCache = new WeakMap<GameState, CacheEntry>();

export function getOrCreateCanvasMarkers(gameState:GameState):CanvasMarkerModel {
  const { timeline, baseCharacters, activeCharacterId, activeSkinIdAtSelection, baseRooms, discoveryState } = gameState;
  const { revealedSkinLinkages, obscuredRoomIds } = discoveryState;
  const inputs = [timeline, baseCharacters, activeCharacterId, activeSkinIdAtSelection, baseRooms, revealedSkinLinkages];
  const cached = markerCache.get(gameState);
  if (cached && inputs.every((input, index) => input === cached.inputs[index])
    && obscuredRoomIds.size === cached.obscuredRooms.length
    && cached.obscuredRooms.every(roomId => obscuredRoomIds.has(roomId))) return cached.markers;

  const markers = createCanvasMarkerModel(timeline, baseCharacters, activeCharacterId, activeSkinIdAtSelection,
    baseRooms, revealedSkinLinkages, obscuredRoomIds);
  markerCache.set(gameState, { inputs, obscuredRooms:[...obscuredRoomIds], markers });
  return markers;
}