import { createArc, sampleArc } from '@/common/arcUtil';
import { clamp } from '@/common/numberUtil';
import { rand } from '@/common/randUtil';
import type Point from '@/game/types/Point';
import type Rect from '@/game/types/Rect';
import type FuriaState from './types/FuriaState';
import { FURIA_LAUNCH_MSECS, PERCH_DURATION_MSECS } from './furiaPerchMotion';

const FRAME_COUNT = 7;
const GLIDE_FRAME_INDEX = 3;
const FLAP_FRAME_SECONDS = .06;
const HEIGHT_CHR = .1;
const PERCH_TALON_X_RATIO = .64;
const PERCH_TALON_Y_RATIO = .89;
const PERCH_Y_OFFSET_CHR = .015;
const INITIAL_SPEED_CHR_PER_SECOND = .2;
const MIN_SPEED_CHR_PER_SECOND = .18;
const MAX_FLAP_TARGET_CHR_PER_SECOND = .5;
const GLIDE_DECELERATION_CHR_PER_SECOND_SQUARED = .03;
const FLAP_ACCELERATION_CHR_PER_SECOND_SQUARED = .06;
const GRAVITY_CHR_PER_SECOND = .04;
const FLAP_LIFT_CHR_PER_SECOND = .15;
const LOW_ALTITUDE_Y_CHR = .9;
const OFFSCREEN_MARGIN_CWR = .5;
const LEFT_TURN_CWR = -OFFSCREEN_MARGIN_CWR;
const RIGHT_TURN_CWR = 1 + OFFSCREEN_MARGIN_CWR;
const SWOOP_CHANCE = .5; // Generally numbers between 0 and 2 are reasonable, where 2 is close to swooping every time that criteria are met.
const SWOOP_MAX_START_Y_CHR = .5;
const SWOOP_MIN_DISTANCE_CHR = .2;
const SWOOP_EDGE_MARGIN_CHR = .1;
const SWOOP_END_DROP_CHR = .3;
const SWOOP_VALLEY_DEPTH_RATIO = .6;
const SWOOP_SPEED_MULTIPLIER = 1.8;
const SWOOP_DECELERATION_CHR_PER_SECOND_SQUARED = .03;
const SWOOP_RATE_PER_SECOND = .2;
const SWOOP_TILT_BLEND_SECONDS = .15;

export function createFuriaState():FuriaState {
  return { xCwr:rand(), yChr:rand(), facingDirection:rand() < .5 ? 'left' : 'right',
    speedChrPerSecond:INITIAL_SPEED_CHR_PER_SECOND, action:'gliding' };
}

export function updateFuria(state:FuriaState, elapsedSeconds:number, canvasWidthChr:number, isHovered:boolean):FuriaState {
  if (state.action === 'swooping') {
    const swoopSpeedChrPerSecond = Math.max(MIN_SPEED_CHR_PER_SECOND,
      state.swoopSpeedChrPerSecond - SWOOP_DECELERATION_CHR_PER_SECOND_SQUARED * elapsedSeconds);
    const averageSpeed = (state.swoopSpeedChrPerSecond + swoopSpeedChrPerSecond) / 2;
    const swoopProgress = state.swoopProgress + averageSpeed * elapsedSeconds / (state.swoopDistanceCwr * canvasWidthChr);
    const { point:[xCwr, yChr] } = sampleArc(state.arc, swoopProgress);
    return swoopProgress < 1 ? { ...state, xCwr, yChr, swoopProgress, swoopSpeedChrPerSecond,
      swoopElapsedSeconds:state.swoopElapsedSeconds + elapsedSeconds }
      : { action:'gliding', xCwr, yChr, facingDirection:state.facingDirection, speedChrPerSecond:state.speedChrPerSecond };
  }
  if (state.action !== 'gliding' && state.action !== 'flapping') return state;
  const { speedChrPerSecond, facingDirection } = state;
  const isGliding = state.action === 'gliding';
  const speed = isGliding ? Math.max(MIN_SPEED_CHR_PER_SECOND,
    speedChrPerSecond - GLIDE_DECELERATION_CHR_PER_SECOND_SQUARED * elapsedSeconds)
    : Math.min(state.targetSpeedChrPerSecond, speedChrPerSecond + FLAP_ACCELERATION_CHR_PER_SECOND_SQUARED * elapsedSeconds);
  const averageSpeed = (speedChrPerSecond + speed) / 2;
  const distanceCwr = averageSpeed * elapsedSeconds / canvasWidthChr;
  const gravityRatio = clamp((MAX_FLAP_TARGET_CHR_PER_SECOND - averageSpeed)
    / (MAX_FLAP_TARGET_CHR_PER_SECOND - MIN_SPEED_CHR_PER_SECOND), 0, 1);
  const verticalRate = GRAVITY_CHR_PER_SECOND * gravityRatio - (isGliding ? 0 : FLAP_LIFT_CHR_PER_SECOND);
  const yChr = Math.max(0, state.yChr + verticalRate * elapsedSeconds);
  let xCwr = state.xCwr + (facingDirection === 'left' ? -distanceCwr : distanceCwr);
  let facing = facingDirection;
  if (facing === 'left' && xCwr <= LEFT_TURN_CWR) {
    xCwr = LEFT_TURN_CWR;
    facing = 'right';
  } else if (facing === 'right' && xCwr >= RIGHT_TURN_CWR) {
    xCwr = RIGHT_TURN_CWR;
    facing = 'left';
  }
  const needsLift = yChr > LOW_ALTITUDE_Y_CHR;
  const next = { xCwr, yChr, facingDirection:facing, speedChrPerSecond:speed };
  if (isGliding && (speed <= MIN_SPEED_CHR_PER_SECOND || needsLift || isHovered)) {
    const minTargetSpeed = isHovered ? speed : MIN_SPEED_CHR_PER_SECOND;
    const targetSpeedChrPerSecond = Math.max(speed, minTargetSpeed
      + rand() * (MAX_FLAP_TARGET_CHR_PER_SECOND - minTargetSpeed));
    return { ...next, action:'flapping', targetSpeedChrPerSecond, flapSeconds:0 };
  }
  if (!isGliding && (speed < state.targetSpeedChrPerSecond || needsLift)) {
    return { ...next, action:'flapping', targetSpeedChrPerSecond:state.targetSpeedChrPerSecond,
      flapSeconds:state.flapSeconds + elapsedSeconds };
  }
  if (isGliding && yChr < SWOOP_MAX_START_Y_CHR && elapsedSeconds > 0) {
    const direction = facing === 'right' ? 1 : -1;
    const edgeCwr = facing === 'right' ? 1 : 0;
    const availableChr = direction * (edgeCwr - xCwr) * canvasWidthChr + SWOOP_EDGE_MARGIN_CHR;
    const swoopChanceThreshold = -Math.expm1(-SWOOP_RATE_PER_SECOND * elapsedSeconds) * SWOOP_CHANCE;
    if (availableChr >= SWOOP_MIN_DISTANCE_CHR && rand() < swoopChanceThreshold) {
      const travelChr = SWOOP_MIN_DISTANCE_CHR + rand() * (availableChr - SWOOP_MIN_DISTANCE_CHR);
      const swoopDistanceCwr = travelChr / canvasWidthChr;
      const endXCwr = xCwr + direction * swoopDistanceCwr;
      const arc = createArc([[xCwr, yChr], [(xCwr + endXCwr) / 2, yChr + SWOOP_VALLEY_DEPTH_RATIO * travelChr],
        [endXCwr, yChr + SWOOP_END_DROP_CHR]]);
      return { ...next, action:'swooping', arc, swoopProgress:0, swoopDistanceCwr, swoopElapsedSeconds:0,
        swoopSpeedChrPerSecond:speed * SWOOP_SPEED_MULTIPLIER };
    }
  }
  return { ...next, action:'gliding' };
}

function _getFuriaRect(canvas:HTMLCanvasElement, image:ImageBitmap, state:FuriaState):Rect {
  const height = canvas.height * HEIGHT_CHR;
  const width = height * (image.width / FRAME_COUNT) / image.height;
  return { x:state.xCwr * canvas.width - width / 2, y:state.yChr * canvas.height - height / 2, width, height };
}

export function getPerchTarget(canvas:HTMLCanvasElement, image:ImageBitmap, state:FuriaState, hand:Point):Point {
  const { width, height } = _getFuriaRect(canvas, image, state);
  const talonX = state.facingDirection === 'left' ? 1 - PERCH_TALON_X_RATIO : PERCH_TALON_X_RATIO;
  return [(hand[0] - width * (talonX - .5)) / canvas.width,
    (hand[1] - height * (PERCH_TALON_Y_RATIO - .5)) / canvas.height + PERCH_Y_OFFSET_CHR];
}

export function isFuriaHovered(canvas:HTMLCanvasElement, image:ImageBitmap, state:FuriaState, point:Point):boolean {
  const { x, y, width, height } = _getFuriaRect(canvas, image, state);
  return point[0] >= x && point[0] < x + width && point[1] >= y && point[1] < y + height;
}

export function drawFuria(context:CanvasRenderingContext2D, image:ImageBitmap, state:FuriaState):void {
  const frameWidth = image.width / FRAME_COUNT;
  const lastFrameIndex = FRAME_COUNT - 1;
  const flapSteps = lastFrameIndex * 2;
  const step = state.action === 'flapping' ? Math.floor(state.flapSeconds / FLAP_FRAME_SECONDS) % flapSteps : 0;
  const frameIndex = state.action === 'perched' ? lastFrameIndex
    : state.action === 'launching' ? lastFrameIndex - Math.floor(state.launchMsecs / FURIA_LAUNCH_MSECS * FRAME_COUNT)
    : state.action === 'perching' ? Math.floor(state.perchMsecs / PERCH_DURATION_MSECS * FRAME_COUNT)
    : state.action === 'flapping' ? Math.min(step, flapSteps - step) : GLIDE_FRAME_INDEX;
  const { x, y, width, height } = _getFuriaRect(context.canvas, image, state);
  const facesLeft = state.facingDirection === 'left';

  context.save();
  context.translate(x + width / 2, y + height / 2);
  if (state.action === 'swooping') {
    const { tangent:[dxCwr, dyChr] } = sampleArc(state.arc, state.swoopProgress);
    const remainingChr = (1 - state.swoopProgress) * state.swoopDistanceCwr * context.canvas.width / context.canvas.height;
    const remainingSeconds = remainingChr / state.swoopSpeedChrPerSecond;
    const blend = clamp(Math.min(state.swoopElapsedSeconds, remainingSeconds) / SWOOP_TILT_BLEND_SECONDS, 0, 1);
    const easedBlend = blend * blend * (3 - 2 * blend);
    const tangentAngle = Math.atan2((facesLeft ? -1 : 1) * dyChr * context.canvas.height,
      Math.abs(dxCwr) * context.canvas.width);
    context.rotate(tangentAngle * easedBlend);
  }
  if (facesLeft) context.scale(-1, 1);
  context.drawImage(image, frameIndex * frameWidth, 0, frameWidth, image.height, -width / 2, -height / 2, width, height);
  context.restore();
}