import { describe, expect, it } from 'vitest';
import { createGameState } from '@/game/gameUtil';
import { updateGameState } from '@/game/gameStateUpdateUtil';
import { loadValidLevelForTest } from '@/levelLoading/__tests__/testLevelUtil';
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