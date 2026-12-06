import { clamp } from '@/common/numberUtil';
import SpriteOverride from '../effects/types/SpriteOverride';

const WALK_LEG_LIFT_RATIO = 0.2;
const WALK_ARM_SWING_ARC_DEGREES = 30;
const WALK_CYCLE_DURATION_MSECS = 600;
const WALK_FADE_DURATION_MSECS = 150;

function _smoothstep(progress:number):number {
  const clamped = clamp(progress, 0, 1);
  return clamped * clamped * (3 - 2 * clamped);
}

export function sampleWalkPose(elapsedMsecs:number, duration:number):SpriteOverride[] {
  const elapsed = clamp(elapsedMsecs, 0, duration);
  const fadeDuration = Math.min(WALK_FADE_DURATION_MSECS, duration / 2);
  const envelope = _smoothstep(elapsed / fadeDuration) * _smoothstep((duration - elapsed) / fadeDuration);
  const swing = Math.sin(elapsed * 2 * Math.PI / WALK_CYCLE_DURATION_MSECS);
  const liftRatio = WALK_LEG_LIFT_RATIO * envelope;
  const armRotation = envelope === 0 ? 0 : WALK_ARM_SWING_ARC_DEGREES * Math.PI / 360 * swing * envelope;
  return [
    { spriteKind:'leftLeg', transformType:'translatePartHeight',
      translateHeightRatio:liftRatio === 0 ? 0 : -liftRatio * (1 + swing) / 2 },
    { spriteKind:'rightLeg', transformType:'translatePartHeight',
      translateHeightRatio:liftRatio === 0 ? 0 : -liftRatio * (1 - swing) / 2 },
    { spriteKind:'nearArm', transformType:'rotate', rotateRadians:armRotation },
    { spriteKind:'farArm', transformType:'rotate', rotateRadians:armRotation === 0 ? 0 : -armRotation }
  ];
}