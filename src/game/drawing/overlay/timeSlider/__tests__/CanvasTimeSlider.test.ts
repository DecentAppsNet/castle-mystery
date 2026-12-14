import { describe, expect, it, vi } from 'vitest';
import { createGameState } from '@/game/gameUtil';
import { calcLevelCameraRect } from '@/game/cameraUtil';
import { cancelCanvasScrub, updateGameState } from '@/game/gameStateUpdateUtil';
import { getCharacterHoverRect } from '@/game/drawing/characterDrawUtil';
import { calcScalingFactorsForRect } from '@/game/drawing/drawUtil';
import { changeTime, mouseDown, mouseMove, mouseUp, mouseWheel, nextCharacter, playPause, popPlayerEvents } from '@/game/playerEventUtil';
import PlayerEventType from '@/game/playerEvents/types/PlayerEventType';
import { loadValidLevelForTest, replaceSection } from '@/levelLoading/__tests__/testLevelUtil';
import cyclingText from '@/game/__tests__/fixtures/character-cycling.md?raw';
import { CanvasTimeSlider, getPreparedCanvasTimeSlider } from '..';

describe('CanvasTimeSlider', () => {
  it('starts Closed with all presentation tracks settled', () => {
    const slider = new CanvasTimeSlider();

    expect(slider.state).toBe('Closed');
    expect(slider.sample(5_000)).toEqual({ baseWidth:0, playPauseOpacity:1, timelineDetailOpacity:0, nimbusOpacity:0 });
  });

  it('changes logical state before any presentation track moves', () => {
    const slider = new CanvasTimeSlider();
    const closed = slider.sample(1_000);

    slider.setState('Open', 1_000);
    expect(slider.state).toBe('Open');
    expect(slider.sample(1_000)).toEqual(closed);
    expect(slider.sample(1_100)).toEqual({ baseWidth:.5, playPauseOpacity:.5, timelineDetailOpacity:.5, nimbusOpacity:0 });
    expect(slider.sample(1_200)).toEqual({ baseWidth:1, playPauseOpacity:0, timelineDetailOpacity:1, nimbusOpacity:0 });
  });

  it('reverses from the sampled values at the closing speed', () => {
    const slider = new CanvasTimeSlider();
    slider.setState('Open', 1_000);
    const interrupted = slider.sample(1_100);

    slider.setState('Closed', 1_100);
    expect(slider.state).toBe('Closed');
    expect(slider.sample(1_100)).toEqual(interrupted);
    expect(slider.sample(1_350)).toEqual({ baseWidth:.25, playPauseOpacity:.75, timelineDetailOpacity:.25, nimbusOpacity:0 });
    expect(slider.sample(1_600)).toEqual({ baseWidth:0, playPauseOpacity:1, timelineDetailOpacity:0, nimbusOpacity:0 });
  });

  it('retargets each track independently when interrupted', () => {
    const slider = new CanvasTimeSlider();
    slider.setState('Open', 1_000);
    slider.setState('Active', 1_100);

    expect(slider.state).toBe('Active');
    expect(slider.sample(1_200)).toEqual({ baseWidth:1, playPauseOpacity:0, timelineDetailOpacity:1, nimbusOpacity:.5 });

    slider.setState('Open', 1_200);
    expect(slider.sample(1_250)).toEqual({ baseWidth:1, playPauseOpacity:0, timelineDetailOpacity:1, nimbusOpacity:.25 });
    expect(slider.sample(1_300)).toEqual({ baseWidth:1, playPauseOpacity:0, timelineDetailOpacity:1, nimbusOpacity:0 });
  });

  it('keeps presentation on schedule when the logical state is unchanged', () => {
    const slider = new CanvasTimeSlider();
    slider.setState('Open', 1_000);
    slider.setState('Open', 1_150);

    expect(slider.sample(1_100).baseWidth).toBe(.5);
    expect(slider.sample(1_200).baseWidth).toBe(1);
  });

  it('switches hovered subjects immediately and retains the last subject while closing', () => {
    const gameState = createGameState(loadValidLevelForTest(cyclingText));
    const slider = gameState.canvasTimeSlider;
    expect(slider.state).toBe('Closed');

    gameState.hoveredCharacterId = 'pat';
    updateGameState(gameState, [], 1_000, 1, undefined, true);
    expect(slider.state).toBe('Open');
    expect(getPreparedCanvasTimeSlider(gameState).markers.encounters.map(encounter => encounter.characterId)).toContain('sam');

    gameState.hoveredCharacterId = 'robin';
    updateGameState(gameState, [], 1_100, 1, undefined, true);
    const preview = getPreparedCanvasTimeSlider(gameState);
    expect(preview.markers.encounters).toEqual([]);
    expect(slider.sample(1_200).baseWidth).toBe(1);

    updateGameState(gameState, [], 1_200, 1);
    expect(slider.state).toBe('Closed');
    expect(getPreparedCanvasTimeSlider(gameState)).toBe(preview);
    expect(gameState.hoveredCharacterId).toBe('robin');
    expect(gameState.activeCharacterId).toBe('sam');

    updateGameState(gameState, [], 2_200, 1);
    expect(getPreparedCanvasTimeSlider(gameState)).not.toBe(preview);
  });
});

function _createScrubScene() {
  const text = replaceSection(cyclingText, 'itinerary', ['0:00:00 Sam waits 10']);
  const level = loadValidLevelForTest(text);
  const gameState = createGameState({ ...level, initialTime:4_000 });
  gameState.scalingFactors = calcScalingFactorsForRect({ x:0, y:0, width:100, height:100 }, 1000, 1000);
  const pat = gameState.timelineSnapshot.characters.find(character => character.id === 'pat')!;
  const rect = getCharacterHoverRect(pat, pat.position, gameState.scalingFactors, gameState.time, gameState.imageSet);
  return { gameState, patPoint:{ x:rect.x + rect.width / 2, y:rect.y + rect.height / 2 } };
}

describe('canvas timeline scrubbing', () => {
  function _createActiveSlider(pressX:number) {
    const slider = new CanvasTimeSlider();
    slider.armScrub('pat', pressX, 100, 100);
    slider.activateScrub(4_000, 100, true);
    return slider;
  }

  it('anchors the press and uses the steeper left-side rate in both directions', () => {
    const slider = _createActiveSlider(25);

    expect(slider.findScrubTime(25, 0, 10_000)).toBe(4_000);
    expect(slider.findScrubTime(15, 0, 10_000)).toBe(2_400);
    expect(slider.findScrubTime(35, 0, 10_000)).toBe(5_600);
    expect(slider.findScrubTime(70, 0, 10_000)).toBe(10_000);
    expect(slider.findScrubTime(-10, 0, 10_000)).toBe(0);
    expect(slider.findScrubTime(110, 0, 10_000)).toBe(10_000);
  });

  it('uses the steeper right-side rate in both directions', () => {
    const slider = _createActiveSlider(75);

    expect(slider.findScrubTime(65, 0, 10_000)).toBe(1_600);
    expect(slider.findScrubTime(85, 0, 10_000)).toBe(6_400);
  });

  it('preserves the press anchor at the left canvas edge', () => {
    const slider = _createActiveSlider(0);

    expect(slider.findScrubTime(-10, 0, 10_000)).toBe(4_000);
    expect(slider.findScrubTime(50, 0, 10_000)).toBe(7_000);
  });

  it('preserves the press anchor at the right canvas edge', () => {
    const slider = _createActiveSlider(100);

    expect(slider.findScrubTime(110, 0, 10_000)).toBe(4_000);
    expect(slider.findScrubTime(50, 0, 10_000)).toBe(2_000);
  });

  it('keeps time fixed on a zero-length timeline', () => {
    const slider = _createActiveSlider(25);

    expect(slider.findScrubTime(0, 4_000, 4_000)).toBe(4_000);
    expect(slider.findScrubTime(100, 4_000, 4_000)).toBe(4_000);
  });

  it('selects and pauses on a quick click without activating or changing camera zoom', () => {
    const { gameState, patPoint } = _createScrubScene();
    updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 100, 1);
    expect(gameState.isPlaying).toBe(true);
    expect(gameState.time).toBe(4_000);

    mouseDown(patPoint.x, patPoint.y, { canvasX:25, canvasWidth:100 });
    updateGameState(gameState, popPlayerEvents(), 150, 1);

    expect(gameState.canvasTimeSlider.state).not.toBe('Active');
    expect(gameState.camera.targetZoomAmount).toBe(gameState.camera.zoomAmount);
    expect(gameState.activeCharacterId).toBe('pat');
    expect(gameState.time).toBe(4_000);
    expect(gameState.isPlaying).toBe(false);
    expect(gameState.metaTimeEffects).toContainEqual(expect.objectContaining({ kind:'pause', startTime:150 }));
    expect(gameState.characterMetaTimeEffectsByCharacterId.get('pat')).toContainEqual(
      expect.objectContaining({ kind:'characterSelection', startTime:150 }));

    mouseUp(patPoint.x, patPoint.y);
    updateGameState(gameState, popPlayerEvents(), 200, 1, undefined, true);
    updateGameState(gameState, [], 700, 1, undefined, true);

    expect(gameState.canvasTimeSlider.state).toBe('Open');
    expect(gameState.canvasTimeSlider.scrubCharacterId).toBeNull();
    expect(gameState.camera.targetZoomAmount).toBe(gameState.camera.zoomAmount);
    expect(gameState.time).toBe(4_000);
    expect(gameState.isPlaying).toBe(false);
  });

  it('applies a queued drag after its press and closes on release off a character', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseMove(patPoint.x, patPoint.y);
    mouseDown(patPoint.x, patPoint.y, { canvasX:25, canvasWidth:100 });
    mouseMove(-1, -1, 35);
    updateGameState(gameState, popPlayerEvents(), 100, 1);

    expect(gameState.time).toBe(5_600);
    expect(gameState.hoveredCharacterId).toBeNull();
    expect(gameState.canvasTimeSlider.state).toBe('Active');
    expect(gameState.canvasTimeSlider.scrubCharacterId).toBe('pat');

    mouseUp(-1, -1);
    updateGameState(gameState, popPlayerEvents(), 150, 1, undefined, true);

    expect(gameState.canvasTimeSlider.state).toBe('Closed');
    expect(gameState.time).toBe(5_600);
    expect(gameState.isPlaying).toBe(false);
  });

  it('does not start scrubbing when a press began away from a character', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseDown(-1, -1, { canvasX:25, canvasWidth:100 });
    mouseMove(patPoint.x, patPoint.y, 35);
    updateGameState(gameState, popPlayerEvents(), 100, 1);

    expect(gameState.hoveredCharacterId).toBe('pat');
    expect(gameState.canvasTimeSlider.state).toBe('Closed');
    expect(gameState.time).toBe(4_000);
  });

  it.each(['release', 'cancel'])('restores the player zoom after scrub %s', exit => {
    const { gameState, patPoint } = _createScrubScene();
    const { camera, baseRooms, groundFloorY } = gameState;
    const aspectRatio = 1;
    camera.zoomAmount = .5;
    updateGameState(gameState, [], 100, aspectRatio);
    const previousTarget = camera.targetRect;
    updateGameState(gameState, [], 100 + camera.moveDuration, aspectRatio);

    mouseDown(patPoint.x, patPoint.y, { canvasX:25, canvasWidth:100 });
    updateGameState(gameState, popPlayerEvents(), 600, aspectRatio);
    updateGameState(gameState, [], 899, aspectRatio);
    expect(gameState.canvasTimeSlider.state).not.toBe('Active');
    expect(camera.targetZoomAmount).toBe(.5);

    updateGameState(gameState, [], 900, aspectRatio);
    expect(gameState.canvasTimeSlider.state).toBe('Active');
    updateGameState(gameState, [], 900 + camera.moveDuration, aspectRatio);
    expect(gameState.canvasTimeSlider.state).toBe('Active');
    expect(camera.currentRect).toEqual(calcLevelCameraRect(baseRooms, aspectRatio, groundFloorY));
    expect(camera.currentZoomAmount).toBe(0);
    expect(camera.zoomAmount).toBe(.5);

    if (exit === 'release') mouseUp(0, 0, true);
    else {
      const clock = vi.spyOn(performance, 'now');
      try {
        clock.mockReturnValue(1_600);
        cancelCanvasScrub(gameState);
      } finally {
        clock.mockRestore();
      }
    }
    updateGameState(gameState, popPlayerEvents(), 1_600, aspectRatio);
    updateGameState(gameState, [], 1_600 + camera.moveDuration, aspectRatio);
    expect(camera.currentZoomAmount).toBe(.5);
    expect(camera.currentRect).toEqual(previousTarget);
  });

  it('accepts drag updates but ignores competing input and hover while active', () => {
    const { gameState, patPoint } = _createScrubScene();
    gameState.camera.zoomAmount = .5;
    mouseMove(patPoint.x, patPoint.y);
    mouseDown(patPoint.x, patPoint.y, { canvasX:25, canvasWidth:100 });
    mouseMove(patPoint.x, patPoint.y, 30);
    nextCharacter();
    mouseWheel(-1);
    mouseDown(patPoint.x, patPoint.y, { canvasX:40, canvasWidth:100 });
    mouseMove(patPoint.x, patPoint.y, 35);
    changeTime(9_000);
    playPause(true);
    updateGameState(gameState, popPlayerEvents(), 100, 1, undefined, true);

    expect(gameState.canvasTimeSlider.state).toBe('Active');
    expect(gameState.activeCharacterId).toBe('pat');
    expect(gameState.hoveredCharacterId).toBeNull();
    expect(gameState.camera.zoomAmount).toBe(.5);
    expect(gameState.time).toBe(5_600);
    expect(gameState.isPlaying).toBe(false);
  });

  it('keeps commands before the press and accepts commands after release in the same frame', () => {
    const { gameState, patPoint } = _createScrubScene();
    gameState.camera.zoomAmount = .5;
    mouseWheel(-1);
    playPause(true);
    mouseDown(patPoint.x, patPoint.y, { canvasX:25, canvasWidth:100 });
    mouseMove(patPoint.x, patPoint.y, 25);
    mouseWheel(1);
    playPause(false);
    mouseUp(patPoint.x, patPoint.y);
    changeTime(7_000);
    playPause(true);
    updateGameState(gameState, popPlayerEvents(), 100, 1, undefined, true);

    expect(gameState.camera.zoomAmount).toBe(.6);
    expect(gameState.metaTimeEffects).toContainEqual(expect.objectContaining({ kind:'pause', startTime:100 }));
    expect(gameState.canvasTimeSlider.state).toBe('Open');
    expect(gameState.time).toBe(7_000);
    expect(gameState.isPlaying).toBe(true);
  });

  it('applies off-canvas drag before release without using stale character hover', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseMove(patPoint.x, patPoint.y);
    mouseDown(patPoint.x, patPoint.y, { canvasX:25, canvasWidth:100 });
    mouseMove(0, 0, 110, true);
    mouseUp(patPoint.x, patPoint.y, true);
    updateGameState(gameState, popPlayerEvents(), 100, 1, undefined, true);

    expect(gameState.hoveredCharacterId).toBeNull();
    expect(gameState.canvasTimeSlider.state).toBe('Closed');
    expect(gameState.canvasTimeSlider.scrubCharacterId).toBeNull();
    expect(gameState.time).toBe(10_000);
  });

  it('discards a queued scrub press when canceled before the frame', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseDown(patPoint.x, patPoint.y, { canvasX:25, canvasWidth:100 });
    mouseMove(0, 0, 110, true);
    cancelCanvasScrub(gameState);
    updateGameState(gameState, popPlayerEvents(), 100, 1);

    expect(gameState.activeCharacterId).toBe('sam');
    expect(gameState.canvasTimeSlider.state).toBe('Closed');
    expect(gameState.time).toBe(4_000);
  });

  it('does not activate an armed press after cancellation', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseDown(patPoint.x, patPoint.y, { canvasX:25, canvasWidth:100 });
    updateGameState(gameState, popPlayerEvents(), 0, 1);
    cancelCanvasScrub(gameState);
    updateGameState(gameState, [], performance.now() + 1_000, 1);

    expect(gameState.activeCharacterId).toBe('pat');
    expect(gameState.canvasTimeSlider.state).toBe('Closed');
    expect(gameState.camera.targetZoomAmount).toBe(gameState.camera.zoomAmount);
  });

  it('clears an active scrub without a frame and accepts a fresh press afterward', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseDown(patPoint.x, patPoint.y, { canvasX:25, canvasWidth:100 });
    mouseMove(patPoint.x, patPoint.y, 26);
    updateGameState(gameState, popPlayerEvents(), 0, 1);
    expect(gameState.canvasTimeSlider.state).toBe('Active');

    cancelCanvasScrub(gameState);
    expect(gameState.canvasTimeSlider.state).toBe('Closed');
    expect(gameState.canvasTimeSlider.scrubCharacterId).toBeNull();

    mouseDown(patPoint.x, patPoint.y, { canvasX:25, canvasWidth:100 });
    mouseMove(patPoint.x, patPoint.y, 26);
    updateGameState(gameState, popPlayerEvents(), performance.now(), 1);
    expect(gameState.canvasTimeSlider.state).toBe('Active');
  });
});