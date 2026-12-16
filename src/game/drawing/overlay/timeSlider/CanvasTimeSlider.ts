/* This file models canvas time slider state and presentation transitions.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { interpolateNumber } from '@/common/numberUtil';
import { assert } from 'decent-portal';
import CanvasTimeSliderState from './types/CanvasTimeSliderState';

const INACTIVE_OPACITY = .5;
const ACTIVE_OPACITY = 1;

export default class CanvasTimeSlider {
  #state:CanvasTimeSliderState = 'Closed';
  #fromOpacity = INACTIVE_OPACITY;
  #startedAt:number|null = null;
  #previewCharacterId:string|null = null;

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
    if (state === 'Active') this.#previewCharacterId = null;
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

}