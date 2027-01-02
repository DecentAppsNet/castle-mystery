import { afterEach, describe, expect, it, vi } from 'vitest';

import { createGameState, updateAndDraw } from '@/game/gameUtil';
import { placeRenderedCharacterForTest } from '@/game/test/renderedCharacterTestUtil';
import { calcScalingFactorsForRect } from '@/game/drawing/drawUtil';
import * as gameStateDraw from '@/game/drawing/gameStateDrawUtil';
import * as overlay from '@/game/drawing/overlay';
import * as metaTime from '@/game/metaTimeUtil';
import { ImageSet } from '@/imageLoading';
import { pauseGameState, updateGameState } from '@/game/gameStateUpdateUtil';
import PlayerEventType from '@/game/playerEvents/types/PlayerEventType';
import { loadValidLevelForTest, replaceSection } from '@/levelLoading/__tests__/testLevelUtil';
import { createDefaultPlayerSettings } from '@/settings/types/PlayerSettings';
import levelTimesBaseText from '@/levelLoading/__tests__/fixtures/level-times-base.md?raw';
import discoveryStateText from './fixtures/discovery-state.md?raw';
import fadePlaytestText from './fixtures/fade-playtest.md?raw';

vi.mock('@/settings', () => ({ getPlayerSettings:() => createDefaultPlayerSettings() }));

describe('gameUtil', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('createGameState()', () => {
    it('starts each game state with independent empty rendered character geometry', () => {
      const level = loadValidLevelForTest(levelTimesBaseText);
      const firstState = createGameState(level);
      const secondState = createGameState(level);

      expect(firstState.renderedCharacterPartsById.size).toBe(0);
      expect(secondState.renderedCharacterPartsById.size).toBe(0);
      expect(secondState.renderedCharacterPartsById).not.toBe(firstState.renderedCharacterPartsById);
    });

    it('synchronously creates independent empty image sets without image I/O', () => {
      vi.stubGlobal('fetch', vi.fn());
      vi.stubGlobal('createImageBitmap', vi.fn());
      const level = loadValidLevelForTest(levelTimesBaseText);

      const firstState = createGameState(level);
      const secondState = createGameState(level);

      expect(firstState.imageSet).toBeInstanceOf(ImageSet);
      expect(firstState.imageSet.size).toBe(0);
      expect(secondState.imageSet).toBeInstanceOf(ImageSet);
      expect(secondState.imageSet).not.toBe(firstState.imageSet);
      expect(fetch).not.toHaveBeenCalled();
      expect(createImageBitmap).not.toHaveBeenCalled();
    });

    it('shares a supplied image-set instance across game states', () => {
      const level = loadValidLevelForTest(levelTimesBaseText);
      const imageSet = new ImageSet();

      const firstState = createGameState(level, imageSet);
      const secondState = createGameState(level, imageSet);

      expect(firstState.imageSet).toBe(imageSet);
      expect(secondState.imageSet).toBe(imageSet);
    });

    it('shares the completed timeline without storing duplicate timing bounds', () => {
      const level = loadValidLevelForTest(levelTimesBaseText);
      const gameState = createGameState(level);

      expect(gameState.timeline).toBe(level.timeline);
      expect(gameState.time).toBe(level.initialTime);
      expect(gameState).not.toHaveProperty('startTime');
      expect(gameState).not.toHaveProperty('duration');
    });
  });

  describe('updateAndDraw()', () => {
    it('observes hover discovery in the frame that earns it', () => {
      const gameState = createGameState(loadValidLevelForTest(discoveryStateText));
      const itemId = 'brass key';
      const item = gameState.baseItemsById.get(itemId)!;
      const context = {
        canvas:{ width:800, height:600, style:{} }, fillRect:vi.fn()
      } as unknown as CanvasRenderingContext2D;
      vi.spyOn(metaTime, 'findMetaTimeNow').mockReturnValueOnce(100).mockReturnValueOnce(600);
      const discoveriesAtDraw:boolean[] = [];
      vi.spyOn(gameStateDraw, 'drawGameState').mockImplementation(state => {
        discoveriesAtDraw.push(state.discoveryState.discoveredItemIds.has(itemId));
        return { item, character:null };
      });
      const discoveriesAtNotification:boolean[] = [];
      const observe = (state:typeof gameState) => {
        discoveriesAtNotification.push(state.discoveryState.discoveredItemIds.has(itemId));
      };

      updateAndDraw(gameState, context, observe);
      updateAndDraw(gameState, context, observe);

      expect(discoveriesAtDraw).toEqual([false, false]);
      expect(discoveriesAtNotification).toEqual([false, true]);
    });
  });

  describe('updateGameState()', () => {
    it('observes final snapshot and immediate room discovery after frame updates', () => {
      const gameState = createGameState(loadValidLevelForTest(levelTimesBaseText));
      gameState.discoveryState.discoveredRoomIds.clear();
      let observations = 0;
      updateGameState(gameState, [], 100, 1, state => {
        observations += 1;
        expect(state).toBe(gameState);
        expect(state.discoveryState.discoveredRoomIds.has(state.timelineSnapshot.activeRoom.id)).toBe(true);
      });
      expect(observations).toBe(1);
    });

    it('advances within a nonzero-start range using the playback clock offset', () => {
      const text = replaceSection(levelTimesBaseText, 'itinerary', ['0:00:03 Sam sits', '0:00:05 Sam stands']);
      const level = loadValidLevelForTest(text);
      const gameState = createGameState(level);

      updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 100, 1);
      updateGameState(gameState, [], 600, 1);

      expect(gameState.timeline.startTime).toBe(3_000);
      expect(gameState.timeline.endTime).toBe(5_000);
      expect(gameState.time).toBe(3_500);
      expect(gameState.isPlaying).toBe(true);
      expect(gameState.metaTimeToGameTimeOffset).toBe(2_900);
      expect(gameState.timelineSnapshot.activeCharacter.bodyOrientation).toBe('sitting');
      expect(gameState.timeline).toBe(level.timeline);
    });

    it('clamps an overshoot to the timeline endpoint and pauses', () => {
      const text = replaceSection(levelTimesBaseText, 'itinerary', ['0:00:03 Sam sits', '0:00:05 Sam stands']);
      const gameState = createGameState(loadValidLevelForTest(text));

      updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 100, 1);
      updateGameState(gameState, [], 2_600, 1);

      expect(gameState.time).toBe(5_000);
      expect(gameState.isPlaying).toBe(false);
      expect(gameState.metaTimeToGameTimeOffset).toBe(0);
      expect(gameState.metaTimeEffects).toEqual([
        expect.objectContaining({ kind:'pause', startTime:2_600 })
      ]);
      expect(gameState.timelineSnapshot.activeCharacter.bodyOrientation).toBe('standing');
    });

    it('pauses at the exact endpoint without repeating pause feedback on a later frame', () => {
      const text = replaceSection(levelTimesBaseText, 'itinerary', ['0:00:03 Sam sits', '0:00:05 Sam stands']);
      const gameState = createGameState(loadValidLevelForTest(text));

      updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 100, 1);
      updateGameState(gameState, [], 2_100, 1);

      expect(gameState.time).toBe(5_000);
      expect(gameState.isPlaying).toBe(false);
      expect(gameState.metaTimeToGameTimeOffset).toBe(0);
      const pauseEffect = gameState.metaTimeEffects[0];
      expect(pauseEffect).toMatchObject({ kind:'pause', startTime:2_100 });

      updateGameState(gameState, [], 2_200, 1);

      expect(gameState.time).toBe(5_000);
      expect(gameState.isPlaying).toBe(false);
      expect(gameState.metaTimeEffects).toEqual([pauseEffect]);
    });

    it('immediately pauses a zero-length range with a nonzero start', () => {
      const gameState = createGameState(loadValidLevelForTest(levelTimesBaseText));

      updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 100, 1);

      expect(gameState.timeline.startTime).toBe(3_000);
      expect(gameState.timeline.endTime).toBe(3_000);
      expect(gameState.time).toBe(3_000);
      expect(gameState.isPlaying).toBe(false);
      expect(gameState.metaTimeToGameTimeOffset).toBe(0);
      expect(gameState.metaTimeEffects.map(effect => effect.kind)).toEqual(['play', 'pause']);
    });

    it('preserves zero-length playback for an empty itinerary', () => {
      const text = replaceSection(levelTimesBaseText, 'itinerary', []);
      const gameState = createGameState(loadValidLevelForTest(text));

      updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 100, 1);

      expect(gameState.timeline.startTime).toBe(0);
      expect(gameState.timeline.endTime).toBe(0);
      expect(gameState.time).toBe(0);
      expect(gameState.isPlaying).toBe(false);
      expect(gameState.metaTimeToGameTimeOffset).toBe(0);
    });
  });

  describe('scene fades', () => {
    it.each([false, true])('dismisses hover on a seek and suppresses new hover while faded (complete: %s)', isComplete => {
      const gameState = createGameState(loadValidLevelForTest(fadePlaytestText));
      gameState.isLevelComplete = isComplete;
      gameState.scalingFactors = calcScalingFactorsForRect({ x:0, y:0, width:40, height:40 }, 1000, 1000);
      const seek = (time:number) => ({ type:PlayerEventType.CHANGE_TIME, time });
      updateGameState(gameState, [seek(4_000)], 100, 1);
      const pat = gameState.timelineSnapshot.characters.find(character => character.id === 'pat')!;
      const move = { type:PlayerEventType.MOUSEMOVE, ...placeRenderedCharacterForTest(gameState, pat) };
      updateGameState(gameState, [move], 200, 1);
      expect(gameState.hoveredCharacterId).toBe('pat');

      updateGameState(gameState, [seek(6_000)], 300, 1);
      expect(gameState.timelineSnapshot.fadeOutAmount).toBeGreaterThan(0);
      expect(gameState).toMatchObject({ hoveredCharacterId:null, hoveredItemId:null, hoveredExitKey:null, hoveredRoomId:null });
      updateGameState(gameState, [move], 400, 1);
      expect(gameState.hoveredCharacterId).toBeNull();
      updateGameState(gameState, [seek(4_000)], 500, 1);
      expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:0, intertitle:null });
      expect(gameState.hoveredCharacterId).toBeNull();
      updateGameState(gameState, [move], 600, 1);
      expect(gameState.hoveredCharacterId).toBe('pat');
    });

    it('allows playback and scrubbing while black', () => {
      const level = loadValidLevelForTest(fadePlaytestText);
      const gameState = createGameState({ ...level, initialTime:7_500 });
      updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 100, 1);
      updateGameState(gameState, [], 200, 1);
      expect(gameState.isPlaying).toBe(true);
      expect(gameState.time).toBe(7_600);
      expect(gameState.timelineSnapshot).toMatchObject({ fadeOutAmount:1, intertitle:'Later that day' });

      updateGameState(gameState, [
        { type:PlayerEventType.MOUSEDOWN, x:0, y:0, scrubFraction:0.5 }
      ], 300, 1, undefined, true);
      expect(gameState.canvasTimeSlider.isScrubbing).toBe(true);
      expect(gameState.isPlaying).toBe(false);
      expect(gameState.time).toBe(7_500);
      expect(gameState.timelineSnapshot.fadeOutAmount).toBe(1);
    });

    it('draws the overlay after the blackout and restores canvas state first', () => {
      const gameState = createGameState(loadValidLevelForTest(fadePlaytestText));
      const context = {
        canvas:{ width:800, height:600 }, save:vi.fn(), restore:vi.fn(), resetTransform:vi.fn(),
        fillRect:vi.fn(), fillText:vi.fn()
      };
      const drawOverlay = vi.spyOn(overlay, 'drawOverlay').mockImplementation(() => {});
      vi.spyOn(overlay, 'getOverlayBottom').mockReturnValue(0);
      const drawingState = { ...gameState, baseRooms:[], timelineSnapshot:{ ...gameState.timelineSnapshot, rooms:[] } };

      gameStateDraw.drawGameState(drawingState, context as unknown as CanvasRenderingContext2D, 100);

      expect(context.fillRect).toHaveBeenCalledOnce();
      expect(context.fillText).toHaveBeenCalledWith('Morning in the hall', expect.any(Number), expect.any(Number), expect.any(Number));
      expect(context.fillRect.mock.invocationCallOrder[0]).toBeLessThan(context.fillText.mock.invocationCallOrder[0]);
      expect(context.restore.mock.invocationCallOrder[0]).toBeLessThan(drawOverlay.mock.invocationCallOrder[0]);
      expect(drawOverlay).toHaveBeenCalledOnce();
    });
  });

  describe('pauseGameState()', () => {
    it('observes a synchronous pause without waiting for another frame', () => {
      const gameState = createGameState(loadValidLevelForTest(levelTimesBaseText));
      gameState.isPlaying = true;
      let observations = 0;
      pauseGameState(gameState, state => {
        observations += 1;
        expect(state.isPlaying).toBe(false);
        expect(state.metaTimeToGameTimeOffset).toBe(0);
      });
      expect(observations).toBe(1);
    });
  });
});