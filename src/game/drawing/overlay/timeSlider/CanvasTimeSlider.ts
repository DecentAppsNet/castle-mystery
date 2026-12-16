/* This file models canvas time slider state and presentation transitions.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { interpolateNumber } from '@/common/numberUtil';
import { assert } from 'decent-portal';
import CanvasTimeSliderState from './types/CanvasTimeSliderState';

const INACTIVE_OPACITY = .5;
const ACTIVE_OPACITY = 1;
const INACTIVE_FADE_MSECS = 1_000;

export default class CanvasTimeSlider {
  isScrubbing = false;
  #state:CanvasTimeSliderState = 'Inactive';
  #fromOpacity = INACTIVE_OPACITY;
  #startedAt:number|null = null;
  #previousRollingAngle:number|null = null;
  #thumbRotation = 0;
  #rotationReturn:{ from:number, startedAt:number, duration:number }|null = null;

  get state():CanvasTimeSliderState {
    return this.#state;
  }

  sampleOpacity(metaTime:number):number {
    const active = this.#state === 'Active';
    const target = active ? ACTIVE_OPACITY : INACTIVE_OPACITY;
    if (this.#startedAt === null) return target;
    assert(metaTime >= this.#startedAt);
    const remainingFraction = Math.abs(target - this.#fromOpacity) / (ACTIVE_OPACITY - INACTIVE_OPACITY);
    const duration = (active ? 200 : INACTIVE_FADE_MSECS) * remainingFraction;
    return duration === 0 ? target : interpolateNumber(this.#fromOpacity, target, (metaTime - this.#startedAt) / duration);
  }

  updateThumbRotation(rollingAngle:number, metaTime:number):number {
    const returning = this.#rotationReturn;
    if (returning) {
      this.#thumbRotation = interpolateNumber(returning.from, 0, (metaTime - returning.startedAt) / returning.duration);
      if (this.#thumbRotation === 0 || this.isScrubbing) this.#rotationReturn = null;
    }
    if (this.isScrubbing && this.#previousRollingAngle !== null) {
      this.#thumbRotation += rollingAngle - this.#previousRollingAngle;
    }
    this.#previousRollingAngle = rollingAngle;
    return this.#thumbRotation;
  }

  setState(state:CanvasTimeSliderState, metaTime:number):void {
    if (state !== this.#state) {
      this.#fromOpacity = this.sampleOpacity(metaTime);
      this.#startedAt = metaTime;
      if (state === 'Inactive' && this.#thumbRotation !== 0 && this.#rotationReturn === null) {
        const from = Math.atan2(Math.sin(this.#thumbRotation), Math.cos(this.#thumbRotation));
        const fraction = (this.#fromOpacity - INACTIVE_OPACITY) / (ACTIVE_OPACITY - INACTIVE_OPACITY);
        this.#rotationReturn = { from, startedAt:metaTime, duration:INACTIVE_FADE_MSECS * (fraction || 1) };
      }
    }
    this.#state = state;
  }
}