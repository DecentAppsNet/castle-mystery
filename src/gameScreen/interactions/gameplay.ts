/* This module groups game screen interaction helpers that translate UI actions into player events and state updates.
  If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

import { playPause } from "@/game/playerEventUtil";
import GameState from "@/game/types/GameState";

type CanvasPlaybackState = Pick<GameState, 'canvasTimeSlider' | 'isPlaying' | 'time' | 'timeline'>;

export function toggleClosedCanvasPlayback(state:CanvasPlaybackState) {
  if (state.canvasTimeSlider.state !== 'Closed' || state.time >= state.timeline.endTime) return;
  playPause(!state.isPlaying);
}