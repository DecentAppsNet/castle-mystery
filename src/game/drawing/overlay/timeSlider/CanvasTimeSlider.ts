/* This file models canvas time slider state and presentation transitions.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { clamp, interpolateNumber } from '@/common/numberUtil';
import { assert } from 'decent-portal';
import CanvasTimeSliderPresentation from './types/CanvasTimeSliderPresentation';
import CanvasTimeSliderState from './types/CanvasTimeSliderState';

const SCRUB_HOLD_MSECS = 300;

const DESTINATIONS = {
  Closed:{ fullSpanMsecs:1_000, values:{ baseWidth:0, playPauseOpacity:1, timelineDetailOpacity:0, nimbusOpacity:0 } },
  Open:{ fullSpanMsecs:200, values:{ baseWidth:1, playPauseOpacity:0, timelineDetailOpacity:1, nimbusOpacity:0 } },
  Active:{ fullSpanMsecs:200, values:{ baseWidth:1, playPauseOpacity:0, timelineDetailOpacity:1, nimbusOpacity:1 } }
};

function _sampleTrack(from:number, to:number, elapsed:number, fullSpanMsecs:number):number {
  const duration = fullSpanMsecs * Math.abs(to - from);
  return duration === 0 ? to : interpolateNumber(from, to, elapsed / duration);
}

export default class CanvasTimeSlider {
  #state:CanvasTimeSliderState = 'Closed';
  #from:CanvasTimeSliderPresentation = DESTINATIONS.Closed.values;
  #startedAt:number|null = null;
  #previewCharacterId:string|null = null;
  #scrub:{ characterId:string, pressX:number, canvasWidth:number, pressedAt:number, anchorTime:number|null }|null = null;

  get scrubCharacterId():string|null {
    return this.#scrub?.characterId ?? null;
  }

  get state():CanvasTimeSliderState {
    return this.#state;
  }

  sample(metaTime:number):CanvasTimeSliderPresentation {
    const { values, fullSpanMsecs } = DESTINATIONS[this.#state];
    if (this.#startedAt === null) return { ...values };
    assert(metaTime >= this.#startedAt);
    const elapsed = metaTime - this.#startedAt;
    return {
      baseWidth:_sampleTrack(this.#from.baseWidth, values.baseWidth, elapsed, fullSpanMsecs),
      playPauseOpacity:_sampleTrack(this.#from.playPauseOpacity, values.playPauseOpacity, elapsed, fullSpanMsecs),
      timelineDetailOpacity:_sampleTrack(this.#from.timelineDetailOpacity, values.timelineDetailOpacity, elapsed, fullSpanMsecs),
      nimbusOpacity:_sampleTrack(this.#from.nimbusOpacity, values.nimbusOpacity, elapsed, fullSpanMsecs)
    };
  }

  setState(state:CanvasTimeSliderState, metaTime:number):void {
    if (state === this.#state) return;
    this.#from = this.sample(metaTime);
    this.#state = state;
    this.#startedAt = metaTime;
  }

  /** Updates hover state and returns the preview subject to display, including while closing. */
  updateCharacterHover(characterId:string|null, metaTime:number):string|null {
    this.setState(characterId === null ? 'Closed' : 'Open', metaTime);
    if (characterId !== null) this.#previewCharacterId = characterId;
    else if (this.#previewCharacterId !== null && this.sample(metaTime).timelineDetailOpacity === 0) this.#previewCharacterId = null;
    return this.#previewCharacterId;
  }

  armScrub(characterId:string, canvasX:number, canvasWidth:number, metaTime:number):void {
    assert(canvasWidth > 0);
    this.#scrub = { characterId, pressX:clamp(canvasX, 0, canvasWidth), canvasWidth, pressedAt:metaTime, anchorTime:null };
  }

  activateScrub(time:number, metaTime:number, hasDrag = false):boolean {
    if (this.#scrub === null || this.#state === 'Active') return false;
    if (!hasDrag && metaTime - this.#scrub.pressedAt < SCRUB_HOLD_MSECS) return false;
    this.#scrub.anchorTime = time;
    this.#previewCharacterId = this.#scrub.characterId;
    this.setState('Active', metaTime);
    return true;
  }

  findScrubTime(canvasX:number, startTime:number, endTime:number):number|null {
    if (this.#scrub?.anchorTime == null) return null;
    const { pressX, canvasWidth, anchorTime } = this.#scrub;
    const clampedX = clamp(canvasX, 0, canvasWidth);
    const leftRate = pressX > 0 ? (anchorTime - startTime) / pressX : 0;
    const rightWidth = canvasWidth - pressX;
    const rightRate = rightWidth > 0 ? (endTime - anchorTime) / rightWidth : 0;
    const time = anchorTime + (clampedX - pressX) * Math.max(leftRate, rightRate);
    return clamp(time, startTime, endTime);
  }

  finishScrub():void {
    this.#scrub = null;
  }
}