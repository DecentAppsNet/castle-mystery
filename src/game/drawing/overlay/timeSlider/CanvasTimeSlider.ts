/* This file models canvas time slider state and presentation transitions.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { clamp, interpolateNumber } from '@/common/numberUtil';
import { assert } from 'decent-portal';
import CanvasTimeSliderState from './types/CanvasTimeSliderState';

const SCRUB_HOLD_MSECS = 300;
const INACTIVE_OPACITY = .5;
const ACTIVE_OPACITY = 1;

export default class CanvasTimeSlider {
  #state:CanvasTimeSliderState = 'Closed';
  #fromOpacity = INACTIVE_OPACITY;
  #startedAt:number|null = null;
  #previewCharacterId:string|null = null;
  #scrub:{ characterId:string, pressX:number, canvasWidth:number, pressedAt:number, anchorTime:number|null }|null = null;

  get scrubCharacterId():string|null {
    return this.#scrub?.characterId ?? null;
  }

  get state():CanvasTimeSliderState {
    return this.#state;
  }

  sampleOpacity(metaTime:number):number {
    const active = this.#state === 'Active';
    const target = active ? ACTIVE_OPACITY : INACTIVE_OPACITY;
    if (this.#startedAt === null) return target;
    assert(metaTime >= this.#startedAt);
    const remainingFraction = Math.abs(target - this.#fromOpacity) / (ACTIVE_OPACITY - INACTIVE_OPACITY);
    const duration = (active ? 200 : 1_000) * remainingFraction;
    return duration === 0 ? target : interpolateNumber(this.#fromOpacity, target, (metaTime - this.#startedAt) / duration);
  }

  setState(state:CanvasTimeSliderState, metaTime:number):void {
    if ((state === 'Active') !== (this.#state === 'Active')) {
      this.#fromOpacity = this.sampleOpacity(metaTime);
      this.#startedAt = metaTime;
    }
    this.#state = state;
  }

  /** Updates hover state and returns the preview subject to display, including while closing. */
  updateCharacterHover(characterId:string|null, metaTime:number):string|null {
    this.setState(characterId === null ? 'Closed' : 'Open', metaTime);
    if (characterId !== null) this.#previewCharacterId = characterId;
    else if (this.#previewCharacterId !== null && this.sampleOpacity(metaTime) === INACTIVE_OPACITY) this.#previewCharacterId = null;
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