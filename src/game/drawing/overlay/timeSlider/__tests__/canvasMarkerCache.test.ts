// Follow test conventions from CONTRIBUTING.md when editing this file.
import { describe, expect, it } from 'vitest';

import { createGameState } from '@/game/gameUtil';
import { updateGameState } from '@/game/gameStateUpdateUtil';
import PlayerEventType from '@/game/playerEvents/types/PlayerEventType';
import { revealRooms } from '@/game/worldProgressUtil';
import { loadValidLevelForTest, replaceSection } from '@/levelLoading/__tests__/testLevelUtil';
import cyclingText from '@/game/__tests__/fixtures/character-cycling.md?raw';
import discoveryText from '@/game/__tests__/fixtures/discovery-state.md?raw';
import appearanceText from '@/levelLoading/__tests__/fixtures/initial-appearance.md?raw';
import timesText from '@/levelLoading/__tests__/fixtures/level-times-base.md?raw';
import { getPreparedCanvasTimeSlider, prepareCanvasTimeSlider } from '..';

describe('prepareCanvasTimeSlider()', () => {
  it('reuses markers through scrubbing, playback, and a canvas aspect change', () => {
    const text = replaceSection(timesText, 'itinerary', ['0:00:03 Sam sits', '0:00:05 Sam stands']);
    const gameState = createGameState(loadValidLevelForTest(text));
    const initialMarkers = getPreparedCanvasTimeSlider(gameState).markers;

    updateGameState(gameState, [{ type:PlayerEventType.CHANGE_TIME, time:3_500 }], 100, 1);
    expect(gameState.time).toBe(3_500);
    expect(getPreparedCanvasTimeSlider(gameState).markers).toBe(initialMarkers);

    updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 200, 1);
    updateGameState(gameState, [], 700, 2);
    expect(gameState.time).toBe(4_000);
    expect(gameState.camera.aspectRatio).toBe(2);
    expect(getPreparedCanvasTimeSlider(gameState).markers).toBe(initialMarkers);
  });

  it('rebuilds markers when the active character changes', () => {
    const gameState = createGameState(loadValidLevelForTest(cyclingText));
    const initialMarkers = getPreparedCanvasTimeSlider(gameState).markers;

    updateGameState(gameState, [{ type:PlayerEventType.NEXT_CHARACTER }], 100, 1);

    expect(gameState.activeCharacterId).toBe('pat');
    expect(getPreparedCanvasTimeSlider(gameState).markers).not.toBe(initialMarkers);
  });

  it('switches preview subjects without changing selection, effects, or discovery', () => {
    const text = cyclingText.replace('* description=Hall attendant.', '* description=Hall attendant.\n* headImage=pat.png');
    const gameState = createGameState(loadValidLevelForTest(text));
    const { activeCharacterId, activeSkinIdAtSelection, discoveryState } = gameState;
    const discoveryBefore = structuredClone(discoveryState);
    const selected = getPreparedCanvasTimeSlider(gameState);

    const pat = prepareCanvasTimeSlider(gameState, 'pat');
    expect(selected.thumbImageUrl).toBeNull();
    expect(pat.thumbImageUrl).toBe('/assets/bodies/pat.png');
    expect(pat.markers.encounters.map(encounter => encounter.characterId)).toContain('sam');
    expect(prepareCanvasTimeSlider(gameState, 'pat')).toBe(pat);
    const robin = prepareCanvasTimeSlider(gameState, 'robin');
    expect(robin.markers.encounters).toEqual([]);
    expect(getPreparedCanvasTimeSlider(gameState)).toBe(robin);
    expect(prepareCanvasTimeSlider(gameState)).toEqual(selected);

    expect(gameState.activeCharacterId).toBe(activeCharacterId);
    expect(gameState.activeSkinIdAtSelection).toBe(activeSkinIdAtSelection);
    expect(gameState.characterMetaTimeEffectsByCharacterId.size).toBe(0);
    expect(gameState.metaTimeEffects).toEqual([]);
    expect(discoveryState).toEqual(discoveryBefore);
  });

  it('uses the current snapshot skin for previews and the selection skin for selected markers', () => {
    const level = loadValidLevelForTest(appearanceText);
    const gameState = createGameState({ ...level, initialTime:0 });
    const selected = getPreparedCanvasTimeSlider(gameState);
    const { activeSkinIdAtSelection } = gameState;
    expect(selected.thumbImageUrl).toBe('/assets/bodies/detective.png');
    expect(selected.markers.obscuredRanges).not.toEqual([]);

    updateGameState(gameState, [{ type:PlayerEventType.CHANGE_TIME, time:5_000 }], 100, 2);

    const changedSelection = getPreparedCanvasTimeSlider(gameState);
    expect(changedSelection.thumbImageUrl).toBe('/assets/bodies/samBase.png');
    expect(changedSelection.markers).toBe(selected.markers);
    const preview = prepareCanvasTimeSlider(gameState, 'sam');
    expect(preview.thumbImageUrl).toBe('/assets/bodies/samBase.png');
    expect(preview.markers.obscuredRanges).toEqual([]);
    expect(gameState.activeSkinIdAtSelection).toBe(activeSkinIdAtSelection);
  });

  it('rebuilds markers when the selection skin changes for the same character', () => {
    const gameState = createGameState(loadValidLevelForTest(cyclingText));
    const { activeCharacterId, activeSkinIdAtSelection, discoveryState } = gameState;
    const otherSkinId = `${activeCharacterId}-alternate`;
    discoveryState.revealedSkinLinkages[otherSkinId] = new Set([activeSkinIdAtSelection, otherSkinId]);
    const initialMarkers = prepareCanvasTimeSlider(gameState).markers;

    gameState.activeSkinIdAtSelection = otherSkinId;

    expect(prepareCanvasTimeSlider(gameState).markers).not.toBe(initialMarkers);
  });

  it('rebuilds markers when revealed skin linkages are replaced', () => {
    const gameState = createGameState(loadValidLevelForTest(discoveryText));
    const initialMarkers = prepareCanvasTimeSlider(gameState).markers;
    const { discoveryState } = gameState;

    discoveryState.revealedSkinLinkages = { ...discoveryState.revealedSkinLinkages };

    expect(prepareCanvasTimeSlider(gameState).markers).not.toBe(initialMarkers);
  });

  it('uses the new timeline when a replacement level is loaded', () => {
    const gameState = createGameState(loadValidLevelForTest(timesText));
    const initialMarkers = getPreparedCanvasTimeSlider(gameState).markers;
    const replacementText = replaceSection(timesText, 'itinerary', ['0:00:04 Sam sits']);
    const replacementState = createGameState(loadValidLevelForTest(replacementText));

    expect(initialMarkers.roomEntryTimes).toEqual([3_000]);
    expect(getPreparedCanvasTimeSlider(replacementState).markers.roomEntryTimes).toEqual([4_000]);
  });

  it('rebuilds markers after a room reveal mutates the obscured-room set', () => {
    const gameState = createGameState(loadValidLevelForTest(discoveryText));
    const initialMarkers = getPreparedCanvasTimeSlider(gameState).markers;
    const { obscuredRoomIds } = gameState.discoveryState;
    expect(obscuredRoomIds.has('study')).toBe(true);

    revealRooms(gameState, ['study']);
    updateGameState(gameState, [], 100, 1);

    expect(gameState.discoveryState.obscuredRoomIds).toBe(obscuredRoomIds);
    expect(obscuredRoomIds.has('study')).toBe(false);
    const revealedMarkers = getPreparedCanvasTimeSlider(gameState).markers;
    expect(revealedMarkers).not.toBe(initialMarkers);
    expect(prepareCanvasTimeSlider(gameState).markers).toBe(revealedMarkers);
  });

  it('rebuilds markers when obscured-room membership changes without changing set size or linkages', () => {
    const gameState = createGameState(loadValidLevelForTest(discoveryText));
    const initialMarkers = prepareCanvasTimeSlider(gameState).markers;
    const { obscuredRoomIds } = gameState.discoveryState;

    expect(obscuredRoomIds.delete('study')).toBe(true);
    obscuredRoomIds.add('hall');

    expect(prepareCanvasTimeSlider(gameState).markers).not.toBe(initialMarkers);
  });
});