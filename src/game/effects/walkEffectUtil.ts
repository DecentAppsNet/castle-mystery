/* This file creates deterministic timeline-based walking effects with relative limb offsets.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assert } from 'decent-portal';
import { sampleWalkPose } from '@/game/characterBody';
import Effect from './types/Effect';

export function createWalkEffect(startTime:number, endTime:number):Effect {
  assert(Number.isFinite(startTime) && Number.isFinite(endTime) && endTime > startTime);
  const duration = endTime - startTime;
  return { kind:'walk', startTime, endTime, drawHandler:null,
    anatomyHandler:(_context, time) => time < startTime || time > endTime ? [] : sampleWalkPose(time - startTime, duration) };
}