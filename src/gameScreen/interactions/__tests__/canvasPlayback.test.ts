import { describe, expect, it, vi } from 'vitest';
import cyclingText from '@/game/__tests__/fixtures/character-cycling.md?raw';
import { findOverlayControlAtPoint, getOverlayBottom } from '@/game/drawing/overlay';
import { updateGameState } from '@/game/gameStateUpdateUtil';
import { createGameState } from '@/game/gameUtil';
import { popPlayerEvents } from '@/game/playerEventUtil';
import { loadValidLevelForTest, replaceSection } from '@/levelLoading/__tests__/testLevelUtil';
import { toggleClosedCanvasPlayback } from '../gameplay';

function _createPlaybackScene() {
  return createGameState(loadValidLevelForTest(replaceSection(cyclingText, 'itinerary', ['0:00:00 Sam waits 10'])));
}

describe('canvas playback control', () => {
  it('changes hit eligibility immediately with logical state, regardless of the animation', () => {
    const state = _createPlaybackScene();
    vi.spyOn(state.imageSet, 'findImage').mockReturnValue({
      image:{ width:64, height:64, close() {} }, punchMaskImage:null, visibleSourceRect:null
    });
    const width = 800;
    const height = 600;
    getOverlayBottom(width, height, state.imageSet);
    const canvasX = width / 2;
    const canvasY = height * .95;
    const findControl = () => findOverlayControlAtPoint(canvasX, canvasY, state);

    expect(findControl()).toBe('playPause');
    state.canvasTimeSlider.setState('Open', 100);
    expect(findControl()).toBeNull();
    state.canvasTimeSlider.setState('Active', 400);
    expect(findControl()).toBeNull();
    state.canvasTimeSlider.setState('Closed', 700);
    expect(findControl()).toBe('playPause');
  });

  it('queues play and pause through the normal feedback path', () => {
    const state = _createPlaybackScene();
    const setIsPlaying = vi.fn();

    toggleClosedCanvasPlayback(state, setIsPlaying);
    expect(state.isPlaying).toBe(false);
    updateGameState(state, popPlayerEvents(), 100, 1);
    expect(state.isPlaying).toBe(true);
    expect(state.metaTimeEffects).toContainEqual(expect.objectContaining({ kind:'play', startTime:100 }));

    toggleClosedCanvasPlayback(state, setIsPlaying);
    expect(state.isPlaying).toBe(true);
    updateGameState(state, popPlayerEvents(), 200, 1);
    expect(state.isPlaying).toBe(false);
    expect(state.metaTimeEffects).toContainEqual(expect.objectContaining({ kind:'pause', startTime:200 }));
    expect(setIsPlaying.mock.calls).toEqual([[true], [false]]);
  });

  it('does not dispatch playback in Open, Active, or at the timeline end', () => {
    const state = _createPlaybackScene();
    const setIsPlaying = vi.fn();
    state.canvasTimeSlider.setState('Open', 100);
    toggleClosedCanvasPlayback(state, setIsPlaying);
    state.canvasTimeSlider.setState('Active', 200);
    toggleClosedCanvasPlayback(state, setIsPlaying);
    state.canvasTimeSlider.setState('Closed', 300);
    state.time = state.timeline.endTime;
    toggleClosedCanvasPlayback(state, setIsPlaying);

    expect(popPlayerEvents()).toEqual([]);
    expect(setIsPlaying).not.toHaveBeenCalled();
  });
});