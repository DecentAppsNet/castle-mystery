/* This file advances game simulation state from player events and explicit frame timestamps without drawing.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { botch } from "decent-portal";
import GameState from "./types/GameState";
import ChangeTimeEvent from "./playerEvents/types/ChangeTimeEvent";
import PlayerEvent from "./playerEvents/types/PlayerEvent";
import PlayerEventType from "./playerEvents/types/PlayerEventType";
import PlayPauseEvent from "./playerEvents/types/PlayPauseEvent";
import MouseDownEvent from "./playerEvents/types/MouseDownEvent";
import MouseMoveEvent from "./playerEvents/types/MouseMoveEvent";
import MouseWheelEvent from "./playerEvents/types/MouseWheelEvent";
import { syncCameraTargetToActiveRoom, updateCamera } from "./cameraUtil";
import {
  clearHoverTargets,
  updateGameStateForChangeTime,
  updateGameStateForPlayPause,
  updateGameStateForMouseWheel,
  updateGameStateForMouseDown,
  updateGameStateForMouseMove,
  updateGameStateForNextCharacter
} from './playerEvents';
import { createTimelineSnapshot } from "./timeline";
import { findMetaTimeNow } from "./metaTimeUtil";
import { removeExpiredCharacterMetaTimeEffects, removeExpiredMetaTimeEffects } from "./effects/metaTimeEffectUtil";
import { createPauseEffect } from "./effects/playPauseEffectUtil";
import { prepareCanvasTimeSlider, TIME_SLIDER_BOTTOM_RATIO } from "./drawing/overlay";
import { isCharacterInteractive } from "./interactivityUtil";
import { discardCanvasScrubEvents } from "./playerEventUtil";

function _pauseGameState(gameState:GameState, metaTime:number) {
  const wasPlaying = gameState.isPlaying;
  gameState.isPlaying = false;
  gameState.metaTimeToGameTimeOffset = 0;
  if (wasPlaying) gameState.metaTimeEffects.push(createPauseEffect(metaTime));
}

// Use only when playback must stop synchronously because the RAF update loop is about to be suspended.
// Normal gameplay changes must use player events so game state remains owned by the RAF update loop.
export function pauseGameState(gameState:GameState, onStateChanged?:(gameState:GameState) => void) {
  _pauseGameState(gameState, findMetaTimeNow());
  onStateChanged?.(gameState);
}

/** Ends a scrub when the input lifecycle cannot wait for another frame. */
export function cancelCanvasScrub(gameState:GameState) {
  discardCanvasScrubEvents();
  if (gameState.canvasTimeSlider.scrubCharacterId === null) return;
  gameState.canvasTimeSlider.finishScrub();
  gameState.canvasTimeSlider.updateCharacterHover(null, findMetaTimeNow());
}

function _removeExpiredEffects(gameState:GameState, metaTime:number) {
  removeExpiredMetaTimeEffects(gameState.metaTimeEffects, metaTime);
  removeExpiredCharacterMetaTimeEffects(gameState.characterMetaTimeEffectsByCharacterId, metaTime);
}

function _updateCanvasTimeSlider(gameState:GameState, metaTime:number, canPreviewCharacterTimeline:boolean) {
  const { scrubCharacterId } = gameState.canvasTimeSlider;
  if (gameState.canvasTimeSlider.state === 'Active' && scrubCharacterId !== null) {
    prepareCanvasTimeSlider(gameState, scrubCharacterId === gameState.activeCharacterId ? null : scrubCharacterId);
    return;
  }
  const { activeRoom, characters } = gameState.timelineSnapshot;
  const canShowHover = gameState.isLevelComplete || !gameState.discoveryState.obscuredRoomIds.has(activeRoom.id);
  const hoveredCharacter = canPreviewCharacterTimeline && canShowHover
    ? characters.find(character => character.id === gameState.hoveredCharacterId && isCharacterInteractive(character)) : null;
  const previewCharacterId = gameState.canvasTimeSlider.updateCharacterHover(hoveredCharacter?.id ?? null, metaTime);
  prepareCanvasTimeSlider(gameState, previewCharacterId);
}

function _activateCanvasScrub(gameState:GameState, metaTime:number, hasDrag = false) {
  if (!gameState.canvasTimeSlider.activateScrub(gameState.time, metaTime, hasDrag)) return;
  clearHoverTargets(gameState);
  _pauseGameState(gameState, metaTime);
}

function _applyScrubMove(gameState:GameState, event:MouseMoveEvent, metaTime:number) {
  if (event.dragCanvasX === undefined) return;
  const { startTime, endTime } = gameState.timeline;
  const time = gameState.canvasTimeSlider.findScrubTime(event.dragCanvasX, startTime, endTime);
  if (time !== null) updateGameStateForChangeTime(gameState, { type:PlayerEventType.CHANGE_TIME, time }, metaTime);
}

function _finishScrub(gameState:GameState, event:MouseMoveEvent, metaTime:number) {
  if (gameState.canvasTimeSlider.scrubCharacterId === null) return;
  gameState.canvasTimeSlider.finishScrub();
  gameState.canvasTimeSlider.updateCharacterHover(null, metaTime);
  if (event.outsideCanvas) return;
  gameState.timelineSnapshot = createTimelineSnapshot(gameState, gameState.time);
  updateGameStateForMouseMove(gameState, gameState.timelineSnapshot.characters, event);
}

/** Applies a frame and observes final authoritative state independently of UI notifications. */
export function updateGameState(gameState:GameState, events:PlayerEvent[], metaTime:number, cameraAspectRatio:number,
  onStateChanged?:(gameState:GameState) => void, canPreviewCharacterTimeline = false) {
  // Remove ended effects before events can create effects at the current meta-time.
  _removeExpiredEffects(gameState, metaTime);

  // Apply current-frame player events.
  events.forEach(event => {
    if (event.type === PlayerEventType.MOUSEMOVE && (event as MouseMoveEvent).dragCanvasX !== undefined) {
      _activateCanvasScrub(gameState, metaTime, true);
    }
    if (gameState.canvasTimeSlider.state === 'Active' && event.type !== PlayerEventType.MOUSEUP) {
      if (event.type === PlayerEventType.MOUSEMOVE) _applyScrubMove(gameState, event as MouseMoveEvent, metaTime);
      return;
    }
    const snapshotCharacters = gameState.timelineSnapshot.characters;
    switch(event.type) {
      case PlayerEventType.CHANGE_TIME: updateGameStateForChangeTime(gameState, event as ChangeTimeEvent, metaTime); break;
      case PlayerEventType.NEXT_CHARACTER: updateGameStateForNextCharacter(gameState, snapshotCharacters, metaTime); break;
      case PlayerEventType.PLAY_PAUSE: updateGameStateForPlayPause(gameState, event as PlayPauseEvent, metaTime); break;
      case PlayerEventType.MOUSEDOWN: updateGameStateForMouseDown(gameState, snapshotCharacters, event as MouseDownEvent, metaTime); break;
      case PlayerEventType.MOUSEMOVE:
        if (!(event as MouseMoveEvent).outsideCanvas) updateGameStateForMouseMove(gameState, snapshotCharacters, event as MouseMoveEvent);
        break;
      case PlayerEventType.MOUSEUP:
        _finishScrub(gameState, event as MouseMoveEvent, metaTime);
        if ((event as MouseMoveEvent).outsideCanvas) canPreviewCharacterTimeline = false;
        break;
      case PlayerEventType.MOUSEWHEEL: updateGameStateForMouseWheel(gameState, event as MouseWheelEvent); break;
      default: botch();
    }
  });

  _activateCanvasScrub(gameState, metaTime);

  // Advance timeline playback and pause at its end.
  if (gameState.isPlaying) {
    const endTime = gameState.timeline.endTime;
    const nextTime = Math.min(endTime, metaTime + gameState.metaTimeToGameTimeOffset);
    gameState.time = nextTime;
    if (nextTime >= endTime) _pauseGameState(gameState, metaTime);
  }

  // Create the frame's final snapshot, then update world state derived from it.
  gameState.timelineSnapshot = createTimelineSnapshot(gameState, gameState.time);
  const cameraZoomAmount = gameState.canvasTimeSlider.state === 'Active' ? 0 : gameState.camera.zoomAmount;
  syncCameraTargetToActiveRoom(gameState.camera, gameState.baseRooms, gameState.timelineSnapshot.activeRoom,
    cameraAspectRatio, metaTime, gameState.groundFloorY, TIME_SLIDER_BOTTOM_RATIO, cameraZoomAmount);
  updateCamera(gameState.camera, metaTime);
  gameState.discoveryState.discoveredRoomIds.add(gameState.timelineSnapshot.activeRoom.id);
  _updateCanvasTimeSlider(gameState, metaTime, canPreviewCharacterTimeline);

  onStateChanged?.(gameState);
}