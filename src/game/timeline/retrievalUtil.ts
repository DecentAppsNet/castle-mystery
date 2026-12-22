/* This file retrieves and interpolates timeline keyframes at requested times.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assert } from "decent-portal";

import { interpolateNumber } from "@/common/numberUtil";
import TimelineKeyframe, { duplicateTimelineKeyframe } from "@/game/types/TimelineKeyframe";
import { arePositionsEqual } from "@/game/types/Position";
import { findInterpolatedCharacterPosition } from "./interpolationUtil";
import CharacterKeyframe, { duplicateCharacterKeyframe } from "@/game/types/CharacterKeyframe";
import { isCharacterPositionJump } from "./positionJumpUtil";

type FindKeyframePredicate = (keyFrame:TimelineKeyframe) => boolean;

type KeyframesAroundTime = Readonly<{
  beforeKeyframe:TimelineKeyframe,
  afterKeyframe:TimelineKeyframe|null,
  sourceKeyframeI:number
}>;

type CreateKeyframeResult = Readonly<{
  keyframe:Readonly<TimelineKeyframe>,
  sourceKeyframeI:number
}>;

function _findKeyframeBeforeTimeRecursively(keyframes:TimelineKeyframe[], fromI:number, toI:number, time:number):number {
  assert(toI > fromI);
  const middleI = fromI + Math.floor((toI - fromI) / 2);
  const delta = keyframes[middleI].time - time;
  if (delta === 0) return middleI;
  if (delta < 0) { // middle time is smaller than sought time
    if (middleI === keyframes.length - 1 || keyframes[middleI+1].time > time) return middleI; 
    return _findKeyframeBeforeTimeRecursively(keyframes, middleI+1, toI, time);
  }
  return _findKeyframeBeforeTimeRecursively(keyframes, fromI, middleI, time);
}

function _findKeyframesBeforeAndAfterTime(keyframes:TimelineKeyframe[], time:number):KeyframesAroundTime {
  assert(keyframes.length > 0 && keyframes[0].time <= time);
  const beforeI = _findKeyframeBeforeTimeRecursively(keyframes, 0, keyframes.length, time);
  assert(beforeI >= 0 && beforeI < keyframes.length);
  const beforeKeyframe = keyframes[beforeI];
  const afterKeyframe = beforeKeyframe.time === time || beforeI === keyframes.length-1
      ? null : keyframes[beforeI+1];
  assert(beforeKeyframe.time <= time);
  assert(afterKeyframe === null || afterKeyframe.time >= time);
  return {beforeKeyframe, afterKeyframe, sourceKeyframeI:beforeI};
}

function _findKeyframeIBeforeOrAtTime(keyframes:TimelineKeyframe[], time:number):number {
  assert(keyframes.length > 0 && keyframes[0].time <= time);
  const beforeI = _findKeyframeBeforeTimeRecursively(keyframes, 0, keyframes.length, time);
  assert(beforeI >= 0 && beforeI < keyframes.length);
  assert(keyframes[beforeI].time <= time);
  return beforeI;
}

function _areCharacterKeyframePositionsEqual(fromKeyframe:TimelineKeyframe, toKeyframe:TimelineKeyframe, characterI:number):boolean {
  return arePositionsEqual(fromKeyframe.characters[characterI].position, toKeyframe.characters[characterI].position);
}

function _sampleFadeOutAmount(before:TimelineKeyframe, after:TimelineKeyframe|null, time:number):number {
  if (!after || before.fadeOutAmount === after.fadeOutAmount) return before.fadeOutAmount;
  const progress = (time - before.time) / (after.time - before.time);
  return interpolateNumber(before.fadeOutAmount, after.fadeOutAmount, progress);
}

export function findFadeOutAmountAtTime(keyframes:TimelineKeyframe[], time:number):number {
  const { beforeKeyframe, afterKeyframe } = _findKeyframesBeforeAndAfterTime(keyframes, time);
  return _sampleFadeOutAmount(beforeKeyframe, afterKeyframe, time);
}

function _createKeyframeAtTime(keyframes:TimelineKeyframe[], time:number):CreateKeyframeResult {
  const {beforeKeyframe, afterKeyframe, sourceKeyframeI} = _findKeyframesBeforeAndAfterTime(keyframes, time);
  if (!afterKeyframe) return { keyframe:{ ...beforeKeyframe, time }, sourceKeyframeI };

  // Look for characters between the two keyframes that need an interpolated position.
  let betweenKeyframe:TimelineKeyframe|null = null;
  for(let characterI = 0; characterI < beforeKeyframe.characters.length; ++characterI) {
    // Exact-time samples use the arrival frame directly; only the incoming segment is held.
    if (isCharacterPositionJump(keyframes, characterI, afterKeyframe.time)) continue;
    if (_areCharacterKeyframePositionsEqual(beforeKeyframe, afterKeyframe, characterI)) continue;
    if (!betweenKeyframe) betweenKeyframe = duplicateTimelineKeyframe(beforeKeyframe);
    const interpolatedPosition = findInterpolatedCharacterPosition(beforeKeyframe, afterKeyframe, time, characterI);
    betweenKeyframe.characters[characterI].position = interpolatedPosition;
  }

  // Reuse the copy with interpolated positions when needed; otherwise a shallow copy suffices for time and opacity.
  const keyframe = betweenKeyframe ?? { ...beforeKeyframe };
  keyframe.time = time;
  keyframe.fadeOutAmount = _sampleFadeOutAmount(beforeKeyframe, afterKeyframe, time);
  return { keyframe, sourceKeyframeI };
}

export function createKeyframeAtTime(keyframes:TimelineKeyframe[], time:number):Readonly<TimelineKeyframe> {
  return _createKeyframeAtTime(keyframes, time).keyframe;
}

export function createKeyframeAtTimeWithSourceIndex(keyframes:TimelineKeyframe[], time:number):CreateKeyframeResult {
  return _createKeyframeAtTime(keyframes, time);
}

export function createCharacterKeyframeAtTime(keyframes:TimelineKeyframe[], characterI:number, 
    time:number):Readonly<CharacterKeyframe> {
  const {beforeKeyframe, afterKeyframe} = _findKeyframesBeforeAndAfterTime(keyframes, time);
  if (!afterKeyframe) return beforeKeyframe.characters[characterI];
  if (isCharacterPositionJump(keyframes, characterI, afterKeyframe.time)) return beforeKeyframe.characters[characterI];
  if (_areCharacterKeyframePositionsEqual(beforeKeyframe, afterKeyframe, characterI)) return beforeKeyframe.characters[characterI];
  const interpolatedPosition = findInterpolatedCharacterPosition(beforeKeyframe, afterKeyframe, time, characterI);
  const betweenCharacterKeyframe = duplicateCharacterKeyframe(beforeKeyframe.characters[characterI], false);
  betweenCharacterKeyframe.position = interpolatedPosition;
  return betweenCharacterKeyframe;
}

// Unlike the create*Keyframe() functions, this won't interpolate any values. Use this faster function if
// interpolated values aren't needed.
export function findKeyframeForTime(keyframes:TimelineKeyframe[], time:number):TimelineKeyframe {
  const { beforeKeyframe } = _findKeyframesBeforeAndAfterTime(keyframes, time);
  return beforeKeyframe;
}

export function findCharacterKeyframeForTime(keyframes:TimelineKeyframe[], characterI:number, time:number):CharacterKeyframe {
  const { beforeKeyframe } = _findKeyframesBeforeAndAfterTime(keyframes, time);
  return beforeKeyframe.characters[characterI];
}

// Potentially useful function - can be resurrected from pre-09/19/26 commit.
// export function findKeyframeInRange(keyframes:TimelineKeyframe[], startTime:number, 
//    endTime:number, predicate?:FindKeyframePredicate):TimelineKeyframe|null {

export function findPrecedingKeyframe(keyframes:TimelineKeyframe[], time:number, predicate?:FindKeyframePredicate):TimelineKeyframe|null {
  if (!keyframes.length) return null;
  const startI = _findKeyframeIBeforeOrAtTime(keyframes, time);
  const precedingI = keyframes[startI].time === time ? startI - 1 : startI;
  for(let keyframeI = precedingI; keyframeI >= 0; --keyframeI) {
    const keyframe = keyframes[keyframeI];
    if (!predicate || predicate(keyframe)) return keyframe;
  }
  return null;
}

export function findFollowingKeyframe(keyframes:TimelineKeyframe[], time:number, predicate?:FindKeyframePredicate):TimelineKeyframe|null {
  if (!keyframes.length) return null;
  const startI = _findKeyframeIBeforeOrAtTime(keyframes, time);
  for(let keyframeI = startI + 1; keyframeI < keyframes.length; ++keyframeI) {
    const keyframe = keyframes[keyframeI];
    if (!predicate || predicate(keyframe)) return keyframe;
  }
  return null;
}