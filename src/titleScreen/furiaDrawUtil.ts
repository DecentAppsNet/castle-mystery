import { clamp } from '@/common/numberUtil';
import { rand } from '@/common/randUtil';
import type FuriaState from './types/FuriaState';

const FRAME_COUNT = 7;
const GLIDE_FRAME_INDEX = 3;
const FLAP_FRAME_SECONDS = .06;
const HEIGHT_CHR = .1;
const INITIAL_SPEED_CHR_PER_SECOND = .2;
const MIN_SPEED_CHR_PER_SECOND = .2;
const MAX_FLAP_TARGET_CHR_PER_SECOND = .5;
const GLIDE_DECELERATION_CHR_PER_SECOND_SQUARED = .03;
const FLAP_ACCELERATION_CHR_PER_SECOND_SQUARED = .06;
const GRAVITY_CHR_PER_SECOND = .03;
const FLAP_LIFT_CHR_PER_SECOND = 3 * GRAVITY_CHR_PER_SECOND;
const LOW_ALTITUDE_Y_CHR = .9;
const OFFSCREEN_MARGIN_CWR = .5;
const LEFT_TURN_CWR = -OFFSCREEN_MARGIN_CWR;
const RIGHT_TURN_CWR = 1 + OFFSCREEN_MARGIN_CWR;

export function createFuriaState():FuriaState {
  return { xCwr:rand(), yChr:rand(), facingDirection:rand() < .5 ? 'left' : 'right',
    speedChrPerSecond:INITIAL_SPEED_CHR_PER_SECOND, action:'gliding' };
}

export function updateFuria(state:FuriaState, elapsedSeconds:number, canvasWidthChr:number):FuriaState {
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
  if (isGliding && (speed <= MIN_SPEED_CHR_PER_SECOND || needsLift)) {
    const targetSpeedChrPerSecond = Math.max(speed, MIN_SPEED_CHR_PER_SECOND
      + rand() * (MAX_FLAP_TARGET_CHR_PER_SECOND - MIN_SPEED_CHR_PER_SECOND));
    return { ...next, action:'flapping', targetSpeedChrPerSecond, flapSeconds:0 };
  }
  if (!isGliding && (speed < state.targetSpeedChrPerSecond || needsLift)) {
    return { ...next, action:'flapping', targetSpeedChrPerSecond:state.targetSpeedChrPerSecond,
      flapSeconds:state.flapSeconds + elapsedSeconds };
  }
  return { ...next, action:'gliding' };
}

export function drawFuria(context:CanvasRenderingContext2D, image:ImageBitmap, state:FuriaState):void {
  const { width, height } = context.canvas;
  const frameWidth = image.width / FRAME_COUNT;
  const lastFrameIndex = FRAME_COUNT - 1;
  const flapSteps = lastFrameIndex * 2;
  const step = state.action === 'flapping' ? Math.floor(state.flapSeconds / FLAP_FRAME_SECONDS) % flapSteps : 0;
  const frameIndex = state.action === 'gliding' ? GLIDE_FRAME_INDEX : Math.min(step, flapSteps - step);
  const drawHeight = height * HEIGHT_CHR;
  const drawWidth = drawHeight * frameWidth / image.height;

  context.save();
  context.translate(state.xCwr * width, state.yChr * height);
  if (state.facingDirection === 'left') context.scale(-1, 1);
  context.drawImage(image, frameIndex * frameWidth, 0, frameWidth, image.height,
    -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  context.restore();
}