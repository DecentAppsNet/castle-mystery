import { describe, expect, it, vi } from 'vitest';
import cyclingText from '@/game/__tests__/fixtures/character-cycling.md?raw';
import { findOverlayControlAtPoint, getOverlayBottom } from '@/game/drawing/overlay';
import { updateGameState } from '@/game/gameStateUpdateUtil';
import { createGameState } from '@/game/gameUtil';
import { popPlayerEvents } from '@/game/playerEventUtil';
import { loadValidLevelForTest, replaceSection } from '@/levelLoading/__tests__/testLevelUtil';
import { toggleCanvasPlayback } from '../gameplay';

function _createPlaybackScene() {
  return createGameState(loadValidLevelForTest(replaceSection(cyclingText, 'itinerary', ['0:00:00 Sam waits 10'])));
}

describe('canvas playback control', () => {
  it('registers only the bottom-left playback target independently of the slider', () => {
    const state = _createPlaybackScene();
    vi.spyOn(state.imageSet, 'findImage').mockReturnValue({
      image:{ width:64, height:64, close() {} }, punchMaskImage:null, visibleSourceRect:null
    });
    const width = 800;
    const height = 600;
    getOverlayBottom(width, height, state.imageSet);
    const canvasY = height * .95;
    const findControl = () => findOverlayControlAtPoint(height * .04, canvasY);

    expect(findControl()).toBe('playPause');
    state.canvasTimeSlider.setState('Active', 400);
    expect(findControl()).toBe('playPause');
    expect(findOverlayControlAtPoint(width / 2, canvasY)).toBeNull();
  });

  it('queues play and pause through the normal feedback path', () => {
    const state = _createPlaybackScene();

    toggleCanvasPlayback(state);
    expect(state.isPlaying).toBe(false);
    updateGameState(state, popPlayerEvents(), 100, 1);
    expect(state.isPlaying).toBe(true);
    expect(state.metaTimeEffects).toContainEqual(expect.objectContaining({ kind:'play', startTime:100 }));

    toggleCanvasPlayback(state);
    expect(state.isPlaying).toBe(true);
    updateGameState(state, popPlayerEvents(), 200, 1);
    expect(state.isPlaying).toBe(false);
    expect(state.metaTimeEffects).toContainEqual(expect.objectContaining({ kind:'pause', startTime:200 }));
  });

  it('does not dispatch playback while Active or at the timeline end', () => {
    const state = _createPlaybackScene();
    state.canvasTimeSlider.setState('Active', 200);
    toggleCanvasPlayback(state);
    state.canvasTimeSlider.setState('Inactive', 300);
    state.time = state.timeline.endTime;
    toggleCanvasPlayback(state);

    expect(popPlayerEvents()).toEqual([]);
  });

  it('accepts a fresh playback command after the pointer leaves the slider', () => {
    const state = _createPlaybackScene();
    updateGameState(state, [], 100, 1, undefined, false, true);
    toggleCanvasPlayback(state);
    expect(popPlayerEvents()).toEqual([]);

    updateGameState(state, [], 150, 1);
    toggleCanvasPlayback(state);
    updateGameState(state, popPlayerEvents(), 200, 1);
    expect(state.isPlaying).toBe(true);
  });
});