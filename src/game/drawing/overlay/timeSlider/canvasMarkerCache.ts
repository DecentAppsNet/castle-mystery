/* This file prepares the canvas timeline subject and caches its itinerary markers.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import GameState from "@/game/types/GameState";
import { getHeadImageUrl } from "@/game/characterBody";
import { assertNonNullable } from "decent-portal";
import { createCanvasMarkerModel } from "./itineraryMarkerUtil";
import CanvasMarkerModel from "./types/CanvasMarkerModel";

type SliderContent = { readonly thumbImageUrl:string|null, readonly markers:CanvasMarkerModel };
type CacheEntry = { inputs:readonly unknown[], obscuredRooms:string[], content:SliderContent };

const markerCache = new WeakMap<GameState, CacheEntry>();

/** Returns the content already prepared for drawing. The caller must prepare it first. */
export function getPreparedCanvasTimeSlider(gameState:GameState):SliderContent {
  const cached = markerCache.get(gameState);
  assertNonNullable(cached);
  return cached.content;
}

function _prepareCanvasMarkers(gameState:GameState, subjectId:string, subjectSkinId:string, thumbImageUrl:string|null):SliderContent {
  const { timeline, baseCharacters, baseRooms, discoveryState } = gameState;
  const { revealedSkinLinkages, obscuredRoomIds } = discoveryState;
  const inputs = [timeline, baseCharacters, subjectId, subjectSkinId, baseRooms, revealedSkinLinkages];
  const cached = markerCache.get(gameState);
  if (cached && inputs.every((input, index) => input === cached.inputs[index])
    && obscuredRoomIds.size === cached.obscuredRooms.length
    && cached.obscuredRooms.every(roomId => obscuredRoomIds.has(roomId))) {
    if (cached.content.thumbImageUrl !== thumbImageUrl) cached.content = { ...cached.content, thumbImageUrl };
    return cached.content;
  }

  const markers = createCanvasMarkerModel(timeline, baseCharacters, subjectId, subjectSkinId,
    baseRooms, revealedSkinLinkages, obscuredRoomIds);
  markers.roomEntryTimes.sort((first, second) => first - second);
  markers.speechRanges.sort((first, second) => first.startTime - second.startTime);
  markers.obscuredRanges.sort((first, second) => first.startTime - second.startTime);
  const content = { thumbImageUrl, markers };
  markerCache.set(gameState, { inputs, obscuredRooms:[...obscuredRoomIds], content });
  return content;
}

/**
 * Prepares the thumb image URL and itinerary markers from the current snapshot before drawing.
 * A preview ID must identify a character in that snapshot. Its current resolved skin supplies
 * both the thumb artwork and the marker context. With no preview ID, the selected character's
 * current snapshot supplies the artwork, but its skin at selection supplies the marker context.
 * Reuses markers while their inputs are unchanged. Does not change selection, effects, or discovery.
 */
export function prepareCanvasTimeSlider(gameState:GameState, previewCharacterId:string|null = null):SliderContent {
  const { activeCharacter, characters } = gameState.timelineSnapshot;
  const subject = previewCharacterId === null ? activeCharacter : characters.find(character => character.id === previewCharacterId);
  assertNonNullable(subject);
  const subjectSkinId = previewCharacterId === null ? gameState.activeSkinIdAtSelection : subject.skinId;
  return _prepareCanvasMarkers(gameState, subject.id, subjectSkinId, getHeadImageUrl(subject.rootBodyPart));
}