/* This file tracks instantaneous arrivals without adding fields to timeline keyframes. */

import TimelineKeyframe from "../types/TimelineKeyframe";

type PositionJumps = Map<number, Set<number>>;
// The sequence owns sparse jump times. The editor carries them forward when replacing the sequence.
const jumpsBySequence = new WeakMap<readonly TimelineKeyframe[], PositionJumps>();

export function isCharacterPositionJump(keyframes:readonly TimelineKeyframe[], characterI:number, time:number):boolean {
  return jumpsBySequence.get(keyframes)?.get(time)?.has(characterI) ?? false;
}

export function recordCharacterPositionJump(keyframes:readonly TimelineKeyframe[], characterI:number, time:number):void {
  const jumps = jumpsBySequence.get(keyframes) ?? new Map<number, Set<number>>();
  const characters = jumps.get(time) ?? new Set<number>();
  characters.add(characterI);
  jumps.set(time, characters);
  jumpsBySequence.set(keyframes, jumps);
}

export function carryPositionJumps(from:readonly TimelineKeyframe[], to:readonly TimelineKeyframe[]):void {
  const jumps = jumpsBySequence.get(from);
  if (jumps) jumpsBySequence.set(to, jumps);
}