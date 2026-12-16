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
  it('starts at settled inactive opacity', () => {
    const slider = new CanvasTimeSlider();

    expect(slider.state).toBe('Inactive');
    expect(slider.sampleOpacity(5_000)).toBe(.5);
  });

  it('changes logical state immediately and brightens over 200 ms', () => {
    const slider = new CanvasTimeSlider();

    slider.setState('Active', 1_000);
    expect(slider.state).toBe('Active');
    expect(slider.sampleOpacity(1_000)).toBe(.5);
    expect(slider.sampleOpacity(1_100)).toBe(.75);
    expect(slider.sampleOpacity(1_200)).toBe(1);
  });

  it('dims over 1,000 ms and does not restart on a repeated inactive update', () => {
    const slider = new CanvasTimeSlider();
    slider.setState('Active', 1_000);
    slider.setState('Inactive', 1_200);

    expect(slider.state).toBe('Inactive');
    expect(slider.sampleOpacity(1_200)).toBe(1);
    expect(slider.sampleOpacity(1_700)).toBe(.75);
    slider.setState('Inactive', 1_700);
    expect(slider.sampleOpacity(2_200)).toBe(.5);
  });

  it('reverses an interrupted fade from its current opacity at each destination speed', () => {
    const slider = new CanvasTimeSlider();
    slider.setState('Active', 1_000);
    slider.setState('Inactive', 1_100);
    expect(slider.sampleOpacity(1_100)).toBe(.75);
    expect(slider.sampleOpacity(1_350)).toBe(.625);

    slider.setState('Active', 1_350);
    expect(slider.sampleOpacity(1_350)).toBe(.625);
    expect(slider.sampleOpacity(1_425)).toBe(.8125);
    expect(slider.sampleOpacity(1_500)).toBe(1);
  });

  it('keeps presentation on schedule when the logical state is unchanged', () => {
    const slider = new CanvasTimeSlider();
    slider.setState('Active', 1_000);
    slider.setState('Active', 1_150);

    expect(slider.sampleOpacity(1_150)).toBe(.875);
    expect(slider.sampleOpacity(1_200)).toBe(1);
  });

  it('switches hovered subjects immediately and restores selection on hover exit at settled opacity', () => {
    const gameState = createGameState(loadValidLevelForTest(cyclingText));
    const slider = gameState.canvasTimeSlider;
    expect(slider.state).toBe('Inactive');

    gameState.hoveredCharacterId = 'pat';
    updateGameState(gameState, [], 1_000, 1, undefined, true);
    expect(slider.state).toBe('Inactive');
    expect(getPreparedCanvasTimeSlider(gameState).markers.encounters.map(encounter => encounter.characterId)).toContain('sam');

    gameState.hoveredCharacterId = 'robin';
    updateGameState(gameState, [], 1_100, 1, undefined, true);
    const preview = getPreparedCanvasTimeSlider(gameState);
    expect(preview.markers.encounters).toEqual([]);

    updateGameState(gameState, [], 1_200, 1);
    expect(slider.state).toBe('Inactive');
    expect(getPreparedCanvasTimeSlider(gameState)).not.toBe(preview);
    expect(gameState.hoveredCharacterId).toBe('robin');
    expect(gameState.activeCharacterId).toBe('sam');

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
  it('activates on hover without seeking, pausing, or changing the player zoom', () => {
    const { gameState, patPoint } = _createScrubScene();
    gameState.camera.zoomAmount = .5;
    playPause(true);
    updateGameState(gameState, popPlayerEvents(), 100, 1);

    mouseMove(patPoint.x, patPoint.y);
    mouseDown(patPoint.x, patPoint.y);
    mouseWheel(-1);
    playPause(false);
    updateGameState(gameState, popPlayerEvents(), 150, 1, undefined, true, true);

    expect(gameState.canvasTimeSlider.state).toBe('Active');
    expect(gameState.hoveredCharacterId).toBeNull();
    expect(gameState.activeCharacterId).toBe('sam');
    expect(gameState.time).toBe(4_050);
    expect(gameState.isPlaying).toBe(true);
    expect(gameState.camera.targetZoomAmount).toBe(.5);

    mouseDown(patPoint.x, patPoint.y);
    updateGameState(gameState, popPlayerEvents(), 200, 1);
    expect(gameState.canvasTimeSlider.state).toBe('Inactive');
    expect(gameState.activeCharacterId).toBe('pat');
  });

  it('zooms on a press while already hovered and restores zoom on release inside the slider', () => {
    const { gameState } = _createScrubScene();
    gameState.camera.zoomAmount = .5;
    updateGameState(gameState, [], 100, 1, undefined, false, true);

    mouseDown(0, 0, .25);
    updateGameState(gameState, popPlayerEvents(), 150, 1, undefined, false, true);
    expect(gameState.camera.targetZoomAmount).toBe(0);
    expect(gameState.time).toBe(2_500);

    mouseUp(0, 0);
    updateGameState(gameState, popPlayerEvents(), 200, 1, undefined, false, true);
    expect(gameState.canvasTimeSlider.state).toBe('Active');
    expect(gameState.camera.targetZoomAmount).toBe(.5);
    expect(gameState.time).toBe(2_500);
  });

  it('keeps time fixed on a zero-length timeline', () => {
    const level = loadValidLevelForTest(replaceSection(cyclingText, 'itinerary', ['0:00:04 Sam waits 10']));
    const gameState = createGameState({ ...level, timeline:{ ...level.timeline, endTime:level.timeline.startTime } });

    mouseDown(0, 0, .75);
    updateGameState(gameState, popPlayerEvents(), 100, 1);
    expect(gameState.time).toBe(4_000);
  });

  it('selects a character without arming a scrub or pausing playback', () => {
    const { gameState, patPoint } = _createScrubScene();
    updateGameState(gameState, [{ type:PlayerEventType.PLAY_PAUSE, isPlaying:true }], 100, 1);
    expect(gameState.isPlaying).toBe(true);
    expect(gameState.time).toBe(4_000);

    mouseDown(patPoint.x, patPoint.y);
    updateGameState(gameState, popPlayerEvents(), 150, 1);

    expect(gameState.canvasTimeSlider.state).not.toBe('Active');
    expect(gameState.camera.targetZoomAmount).toBe(gameState.camera.zoomAmount);
    expect(gameState.activeCharacterId).toBe('pat');
    expect(gameState.time).toBe(4_050);
    expect(gameState.isPlaying).toBe(true);
    expect(gameState.characterMetaTimeEffectsByCharacterId.get('pat')).toContainEqual(
      expect.objectContaining({ kind:'characterSelection', startTime:150 }));

    updateGameState(gameState, [], 700, 1, undefined, true);
    expect(gameState.canvasTimeSlider.state).not.toBe('Active');
    expect(gameState.isPlaying).toBe(true);
  });

  it('seeks and pauses on the press without selecting a character beneath the slider', () => {
    const { gameState, patPoint } = _createScrubScene();
    playPause(true);
    mouseDown(patPoint.x, patPoint.y, .25);
    updateGameState(gameState, popPlayerEvents(), 100, 1);

    expect(gameState.time).toBe(2_500);
    expect(gameState.activeCharacterId).toBe('sam');
    expect(gameState.canvasTimeSlider.state).toBe('Active');
    expect(gameState.isPlaying).toBe(false);
    expect(gameState.metaTimeEffects).toContainEqual(expect.objectContaining({ kind:'pause', startTime:100 }));
  });

  it('applies a queued drag after its press and does not seek again on release', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseMove(patPoint.x, patPoint.y);
    mouseDown(patPoint.x, patPoint.y, .25);
    mouseMove(-1, -1, .6);
    updateGameState(gameState, popPlayerEvents(), 100, 1);

    expect(gameState.time).toBe(6_000);
    expect(gameState.hoveredCharacterId).toBeNull();
    expect(gameState.canvasTimeSlider.state).toBe('Active');

    mouseUp(-1, -1);
    updateGameState(gameState, popPlayerEvents(), 150, 1, undefined, true);

    expect(gameState.canvasTimeSlider.state).toBe('Inactive');
    expect(gameState.time).toBe(6_000);
    expect(gameState.isPlaying).toBe(false);
  });

  it('does not start scrubbing when a press began away from the slider', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseDown(-1, -1);
    mouseMove(patPoint.x, patPoint.y, .35);
    updateGameState(gameState, popPlayerEvents(), 100, 1);

    expect(gameState.hoveredCharacterId).toBe('pat');
    expect(gameState.canvasTimeSlider.state).toBe('Inactive');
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

    mouseDown(patPoint.x, patPoint.y, .25);
    updateGameState(gameState, popPlayerEvents(), 600, aspectRatio);
    expect(gameState.canvasTimeSlider.state).toBe('Active');
    updateGameState(gameState, [], 600 + camera.moveDuration, aspectRatio);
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
    mouseDown(patPoint.x, patPoint.y, .25);
    mouseMove(patPoint.x, patPoint.y, .3);
    nextCharacter();
    mouseWheel(-1);
    mouseDown(patPoint.x, patPoint.y, .4);
    mouseMove(patPoint.x, patPoint.y, .6);
    changeTime(9_000);
    playPause(true);
    updateGameState(gameState, popPlayerEvents(), 100, 1, undefined, true);

    expect(gameState.canvasTimeSlider.state).toBe('Active');
    expect(gameState.activeCharacterId).toBe('sam');
    expect(gameState.hoveredCharacterId).toBeNull();
    expect(gameState.camera.zoomAmount).toBe(.5);
    expect(gameState.time).toBe(6_000);
    expect(gameState.isPlaying).toBe(false);
  });

  it('keeps commands before the press and accepts commands after release in the same frame', () => {
    const { gameState, patPoint } = _createScrubScene();
    gameState.camera.zoomAmount = .5;
    mouseWheel(-1);
    playPause(true);
    mouseDown(patPoint.x, patPoint.y, .25);
    mouseMove(patPoint.x, patPoint.y, .25);
    mouseWheel(1);
    playPause(false);
    mouseUp(patPoint.x, patPoint.y, true);
    changeTime(7_000);
    playPause(true);
    updateGameState(gameState, popPlayerEvents(), 100, 1, undefined, true);

    expect(gameState.camera.zoomAmount).toBe(.6);
    expect(gameState.metaTimeEffects).toContainEqual(expect.objectContaining({ kind:'pause', startTime:100 }));
    expect(gameState.canvasTimeSlider.state).toBe('Inactive');
    expect(gameState.time).toBe(7_000);
    expect(gameState.isPlaying).toBe(true);
  });

  it('applies off-canvas drag before release without using stale character hover', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseMove(patPoint.x, patPoint.y);
    mouseDown(patPoint.x, patPoint.y, -.1);
    updateGameState(gameState, popPlayerEvents(), 100, 1);
    expect(gameState.time).toBe(0);

    mouseMove(0, 0, 1.1, true);
    mouseUp(patPoint.x, patPoint.y, true);
    updateGameState(gameState, popPlayerEvents(), 150, 1, undefined, true);

    expect(gameState.hoveredCharacterId).toBeNull();
    expect(gameState.canvasTimeSlider.state).toBe('Inactive');
    expect(gameState.time).toBe(10_000);
  });

  it('discards a queued scrub press when canceled before the frame', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseDown(patPoint.x, patPoint.y, 0);
    mouseMove(0, 0, 1.1, true);
    cancelCanvasScrub(gameState);
    updateGameState(gameState, popPlayerEvents(), 100, 1);

    expect(gameState.activeCharacterId).toBe('sam');
    expect(gameState.canvasTimeSlider.state).toBe('Inactive');
    expect(gameState.time).toBe(4_000);
  });

  it('clears an active scrub without a frame and accepts a fresh press afterward', () => {
    const { gameState, patPoint } = _createScrubScene();
    mouseDown(patPoint.x, patPoint.y, .25);
    mouseMove(patPoint.x, patPoint.y, .26);
    updateGameState(gameState, popPlayerEvents(), 0, 1);
    expect(gameState.canvasTimeSlider.state).toBe('Active');

    cancelCanvasScrub(gameState);
    expect(gameState.canvasTimeSlider.state).toBe('Inactive');
    mouseDown(patPoint.x, patPoint.y, .25);
    mouseMove(patPoint.x, patPoint.y, .26);
    updateGameState(gameState, popPlayerEvents(), performance.now(), 1);
    expect(gameState.canvasTimeSlider.state).toBe('Active');
  });
});