/* This module groups game screen interaction helpers that translate UI actions into player events and state updates.
  If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

import { minutesToMsecs } from "@/common/timeUtil";
import { changeTime, nextCharacter, playPause } from "@/game/playerEventUtil";
import GameState from "@/game/types/GameState";

type CanvasPlaybackState = Pick<GameState, 'canvasTimeSlider' | 'isPlaying' | 'time' | 'timeline'>;

/** Handles the playback control changing its play/pause selection. */
export function updatePlayPause(isPlaying:boolean, setIsPlaying:(isPlaying:boolean) => void) {
  playPause(isPlaying);
  setIsPlaying(isPlaying);
}

export function toggleClosedCanvasPlayback(state:CanvasPlaybackState, setIsPlaying:(isPlaying:boolean) => void) {
  if (state.canvasTimeSlider.state !== 'Closed' || state.time >= state.timeline.endTime) return;
  updatePlayPause(!state.isPlaying, setIsPlaying);
}

/** Handles a timeline selection from the slider or keyboard navigation. */
export function updateTime(minutes:number, setIsPlaying:(isPlaying:boolean) => void) {
  changeTime(minutesToMsecs(minutes));
  setIsPlaying(false);
}

/** Handles the next-character control or keyboard shortcut. */
export function updateNextCharacter() {
  nextCharacter();
}