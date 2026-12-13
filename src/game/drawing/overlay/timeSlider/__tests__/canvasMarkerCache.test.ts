// Follow test conventions from CONTRIBUTING.md when editing this file.
import { describe, expect, it } from 'vitest';

import { createGameState } from '@/game/gameUtil';
import { updateGameState } from '@/game/gameStateUpdateUtil';
import PlayerEventType from '@/game/playerEvents/types/PlayerEventType';
import { revealRooms } from '@/game/worldProgressUtil';
import { loadValidLevelForTest, replaceSection } from '@/levelLoading/__tests__/testLevelUtil';
import cyclingText from '@/game/__tests__/fixtures/character-cycling.md?raw';
import discoveryText from '@/game/__tests__/fixtures/discovery-state.md?raw';
import timesText from '@/levelLoading/__tests__/fixtures/level-times-base.md?raw';
import { getOrCreateCanvasMarkers } from '../canvasMarkerCache';

describe('getOrCreateCanvasMarkers()', () => {
  it('reuses markers through scrubbing, playback, and a canvas aspect change', () => {
    const text = replaceSection(timesText, 'itinerary', ['0:00:03 Sam sits', '0:00:05 Sam stands']);
    const gameState = createGameState(loadValidLevelForTest(text));
    const initialMarkers = getOrCreateCanvasMarkers(gameState);

    updateGameState(gameState, [{ type:PlayerEventType.CHANGE_TIME, time:3_500 }], 100, 1);
    expect(gameState.time).toBe(3_500);
    expect(getOrCreateCanvasMarkers(gameState)).toBe(initialMarkers);

    updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 200, 1);
    updateGameState(gameState, [], 700, 2);
    expect(gameState.time).toBe(4_000);
    expect(gameState.camera.aspectRatio).toBe(2);
    expect(getOrCreateCanvasMarkers(gameState)).toBe(initialMarkers);
  });

  it('rebuilds markers when the active character changes', () => {
    const gameState = createGameState(loadValidLevelForTest(cyclingText));
    const initialMarkers = getOrCreateCanvasMarkers(gameState);

    updateGameState(gameState, [{ type:PlayerEventType.NEXT_CHARACTER }], 100, 1);

    expect(gameState.activeCharacterId).toBe('pat');
    expect(getOrCreateCanvasMarkers(gameState)).not.toBe(initialMarkers);
  });

  it('rebuilds markers when the selection skin changes for the same character', () => {
    const gameState = createGameState(loadValidLevelForTest(cyclingText));
    const { activeCharacterId, activeSkinIdAtSelection, discoveryState } = gameState;
    const otherSkinId = `${activeCharacterId}-alternate`;
    discoveryState.revealedSkinLinkages[otherSkinId] = new Set([activeSkinIdAtSelection, otherSkinId]);
    const initialMarkers = getOrCreateCanvasMarkers(gameState);

    gameState.activeSkinIdAtSelection = otherSkinId;

    expect(getOrCreateCanvasMarkers(gameState)).not.toBe(initialMarkers);
  });

  it('rebuilds markers when revealed skin linkages are replaced', () => {
    const gameState = createGameState(loadValidLevelForTest(discoveryText));
    const initialMarkers = getOrCreateCanvasMarkers(gameState);
    const { discoveryState } = gameState;

    discoveryState.revealedSkinLinkages = { ...discoveryState.revealedSkinLinkages };

    expect(getOrCreateCanvasMarkers(gameState)).not.toBe(initialMarkers);
  });

  it('uses the new timeline when a replacement level is loaded', () => {
    const gameState = createGameState(loadValidLevelForTest(timesText));
    const initialMarkers = getOrCreateCanvasMarkers(gameState);
    const replacementText = replaceSection(timesText, 'itinerary', ['0:00:04 Sam sits']);
    const replacementState = createGameState(loadValidLevelForTest(replacementText));

    expect(initialMarkers.roomEntryTimes).toEqual([3_000]);
    expect(getOrCreateCanvasMarkers(replacementState).roomEntryTimes).toEqual([4_000]);
  });

  it('rebuilds markers after a room reveal mutates the obscured-room set', () => {
    const gameState = createGameState(loadValidLevelForTest(discoveryText));
    const initialMarkers = getOrCreateCanvasMarkers(gameState);
    const { obscuredRoomIds } = gameState.discoveryState;
    expect(obscuredRoomIds.has('study')).toBe(true);

    revealRooms(gameState, ['study']);
    updateGameState(gameState, [], 100, 1);

    expect(gameState.discoveryState.obscuredRoomIds).toBe(obscuredRoomIds);
    expect(obscuredRoomIds.has('study')).toBe(false);
    const revealedMarkers = getOrCreateCanvasMarkers(gameState);
    expect(revealedMarkers).not.toBe(initialMarkers);
    expect(getOrCreateCanvasMarkers(gameState)).toBe(revealedMarkers);
  });

  it('rebuilds markers when obscured-room membership changes without changing set size or linkages', () => {
    const gameState = createGameState(loadValidLevelForTest(discoveryText));
    const initialMarkers = getOrCreateCanvasMarkers(gameState);
    const { obscuredRoomIds } = gameState.discoveryState;

    expect(obscuredRoomIds.delete('study')).toBe(true);
    obscuredRoomIds.add('hall');

    expect(getOrCreateCanvasMarkers(gameState)).not.toBe(initialMarkers);
  });
});