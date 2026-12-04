/* This file controls horizontal title cloud drift, pointer escape, and offscreen return.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { rand } from '@/common/randUtil';
import Point from '@/game/types/Point';
import Rect from '@/game/types/Rect';

const MIN_DRIFT_CHR_PER_SECOND = .015;
const MAX_DRIFT_CHR_PER_SECOND = .04;
const MIN_ESCAPE_BOOST_CHR_PER_SECOND = .20;
const MAX_ESCAPE_BOOST_CHR_PER_SECOND = .44;
const ESCAPE_DURATION_SECONDS = .6;
const OFFSCREEN_DELAY_SECONDS = 3;

type CloudMotion = {
  rect:Rect;
  driftVelocity:number;
  escapeBoost:number;
  escapeSeconds:number;
  returnSeconds:number;
  wasHovered:boolean;
};

export function createCloudMotion(rect:Rect):CloudMotion {
  const direction = rand() < .5 ? -1 : 1;
  const speed = MIN_DRIFT_CHR_PER_SECOND + rand() * (MAX_DRIFT_CHR_PER_SECOND - MIN_DRIFT_CHR_PER_SECOND);
  return { rect, driftVelocity:direction * speed, escapeBoost:0, escapeSeconds:0, returnSeconds:0, wasHovered:false };
}

function _containsPointer(rect:Rect, pointer:Point|null):pointer is Point {
  return pointer !== null && pointer[0] >= rect.x && pointer[0] < rect.x + rect.width &&
    pointer[1] >= rect.y && pointer[1] < rect.y + rect.height;
}

function _updateEscapeOnEntry(cloud:CloudMotion, pointer:Point|null):void {
  const isHovered = _containsPointer(cloud.rect, pointer);
  if (isHovered && !cloud.wasHovered) {
    const direction = pointer[0] < cloud.rect.x + cloud.rect.width / 2 ? 1 : -1;
    cloud.driftVelocity = direction * Math.abs(cloud.driftVelocity);
    cloud.escapeBoost = MIN_ESCAPE_BOOST_CHR_PER_SECOND +
      rand() * (MAX_ESCAPE_BOOST_CHR_PER_SECOND - MIN_ESCAPE_BOOST_CHR_PER_SECOND);
    cloud.escapeSeconds = ESCAPE_DURATION_SECONDS;
  }
  cloud.wasHovered = isHovered;
}

function _advanceCloud(cloud:CloudMotion, elapsedSeconds:number):void {
  const before = cloud.escapeSeconds;
  const boostedSeconds = Math.min(before, elapsedSeconds);
  cloud.escapeSeconds -= boostedSeconds;
  const averageBoost = cloud.escapeBoost * (before + cloud.escapeSeconds) / (2 * ESCAPE_DURATION_SECONDS);
  cloud.rect.x += cloud.driftVelocity * elapsedSeconds + Math.sign(cloud.driftVelocity) * averageBoost * boostedSeconds;
}

export function updateCloudMotion(cloud:CloudMotion, elapsedSeconds:number, widthChr:number, pointer:Point|null):void {
  // Hold the cloud at its exit edge, even if the canvas resizes while it waits.
  const leftEdge = -cloud.rect.width;
  if (cloud.returnSeconds > 0) {
    cloud.rect.x = cloud.driftVelocity > 0 ? leftEdge : widthChr;
    const waitingSeconds = Math.min(cloud.returnSeconds, elapsedSeconds);
    cloud.returnSeconds -= waitingSeconds;
    elapsedSeconds -= waitingSeconds;
    if (elapsedSeconds === 0) return;
  }

  // Sample pointer entry before moving, then integrate drift and the decaying burst.
  _updateEscapeOnEntry(cloud, pointer);
  if (elapsedSeconds === 0) return;
  _advanceCloud(cloud, elapsedSeconds);

  // At the first frame fully outside, park the cloud and set its inward drift for return.
  const { x } = cloud.rect;
  if (x > leftEdge && x < widthChr) return;
  const exitedLeft = x <= leftEdge;
  cloud.rect.x = exitedLeft ? leftEdge : widthChr;
  cloud.driftVelocity = Math.abs(cloud.driftVelocity) * (exitedLeft ? 1 : -1);
  cloud.returnSeconds = OFFSCREEN_DELAY_SECONDS;
  cloud.escapeSeconds = 0;
  cloud.wasHovered = false;
}