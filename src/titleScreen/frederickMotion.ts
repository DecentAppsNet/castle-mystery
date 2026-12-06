import { rand } from '@/common/randUtil';
import type { FacingDirection } from '@/game/types/Character';

const LEFT_LIMIT = .15;
const RIGHT_LIMIT = .85;
const MIN_TRAVEL = .15;
const WALK_MSECS_PER_TOWER_WIDTH = 3500;

type FrederickMotion = {
  action:'walk'|'idle'|'holdArm', facingDirection:FacingDirection,
  from:number, to:number, elapsed:number, duration:number
};

export function createFrederickMotion():FrederickMotion {
  return { action:'idle', facingDirection:'right', from:.5, to:.5, elapsed:0, duration:700 };
}

export function updateFrederickMotion(motion:FrederickMotion, elapsedMsecs:number):void {
  motion.elapsed += elapsedMsecs;
  while (motion.elapsed >= motion.duration) {
    motion.elapsed -= motion.duration;
    motion.from = motion.to;
    if (motion.action === 'walk') {
      motion.action = rand() < .4 ? 'holdArm' : 'idle';
      motion.duration = 900 + rand() * 1300;
    } else {
      motion.action = 'walk';
      const leftSpan = Math.max(0, motion.from - MIN_TRAVEL - LEFT_LIMIT);
      const rightStart = Math.max(LEFT_LIMIT, motion.from + MIN_TRAVEL);
      const targetOffset = rand() * (leftSpan + Math.max(0, RIGHT_LIMIT - rightStart));
      motion.to = targetOffset < leftSpan ? LEFT_LIMIT + targetOffset : rightStart + targetOffset - leftSpan;
      motion.facingDirection = motion.to < motion.from ? 'left' : 'right';
      motion.duration = Math.abs(motion.to - motion.from) * WALK_MSECS_PER_TOWER_WIDTH;
    }
  }
}