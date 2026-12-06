import { rand } from '@/common/randUtil';
import type { FacingDirection } from '@/game/types/Character';
import type FuriaState from './types/FuriaState';

const LEFT_LIMIT = .15;
const RIGHT_LIMIT = .85;
const MIN_TRAVEL = .15;
const WALK_MSECS_PER_TOWER_WIDTH = 3500;
const FURIA_LOOKAHEAD_SECONDS = 1;
const ARM_RAISE_RANGE_CHR = .2;
const ARM_RAISE_SPEED_LIMIT_CHR_PER_SECOND = .25;
export const ARM_LAUNCH_RAISE_MSECS = 200;
export const ARM_LAUNCH_LOWER_MSECS = 300;

type TowerSpan = { xChr:number, topChr:number, widthChr:number };

type FrederickMotion = {
  action:'walk'|'idle'|'holdArm'|'launching', facingDirection:FacingDirection,
  from:number, to:number, elapsed:number, duration:number
};

export function createFrederickMotion():FrederickMotion {
  return { action:'idle', facingDirection:'right', from:.5, to:.5, elapsed:0, duration:700 };
}

export function getFrederickPosition(motion:FrederickMotion):number {
  return motion.from + (motion.to - motion.from) * (motion.elapsed / motion.duration);
}

export function startFrederickLaunch(motion:FrederickMotion):void {
  motion.action = 'launching';
  motion.elapsed = 0;
  motion.duration = ARM_LAUNCH_RAISE_MSECS + ARM_LAUNCH_LOWER_MSECS;
}

export function updateFrederickMotion(motion:FrederickMotion, elapsedMsecs:number,
  furia:FuriaState, canvasWidthChr:number, tower:TowerSpan):void {
  if (motion.action === 'launching') {
    motion.elapsed += elapsedMsecs;
    if (motion.elapsed >= motion.duration) {
      motion.elapsed -= motion.duration;
      motion.action = 'idle';
      motion.duration = 900 + rand() * 1300;
    }
    return;
  }
  if (motion.action === 'holdArm') {
    motion.elapsed += elapsedMsecs;
    return;
  }
  const birdXChr = furia.xCwr * canvasWidthChr;
  const birdVelocity = (furia.facingDirection === 'left' ? -1 : 1) * furia.speedChrPerSecond;
  const predictedXChr = birdXChr + birdVelocity * FURIA_LOOKAHEAD_SECONDS;
  const position = getFrederickPosition(motion);
  const offsetX = birdXChr - (tower.xChr + position * tower.widthChr);
  const offsetY = furia.yChr - tower.topChr;
  if ((furia.action === 'gliding' || furia.action === 'flapping')
    && offsetY < 0 && Math.hypot(offsetX, offsetY) <= ARM_RAISE_RANGE_CHR
    && offsetX * birdVelocity < 0 && furia.speedChrPerSecond < ARM_RAISE_SPEED_LIMIT_CHR_PER_SECOND) {
    motion.action = 'holdArm';
    motion.facingDirection = offsetX < 0 ? 'left' : 'right';
    motion.from = motion.to = position;
    motion.elapsed = 0;
    return;
  }
  motion.elapsed += elapsedMsecs;
  while (motion.elapsed >= motion.duration) {
    motion.elapsed -= motion.duration;
    motion.from = motion.to;
    if (motion.action === 'walk') {
      motion.action = 'idle';
      motion.duration = 900 + rand() * 1300;
    } else {
      const targetOffset = predictedXChr - (tower.xChr + motion.from * tower.widthChr);
      const left = targetOffset < 0;
      const available = left ? motion.from - LEFT_LIMIT : RIGHT_LIMIT - motion.from;
      if (targetOffset === 0 || available < MIN_TRAVEL) {
        motion.duration = 900 + rand() * 1300;
        continue;
      }
      const distance = MIN_TRAVEL + rand() * (available - MIN_TRAVEL);
      motion.action = 'walk';
      motion.to = motion.from + (left ? -distance : distance);
      motion.facingDirection = left ? 'left' : 'right';
      motion.duration = distance * WALK_MSECS_PER_TOWER_WIDTH;
    }
  }
}