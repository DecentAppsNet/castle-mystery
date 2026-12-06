import type Point from '@/game/types/Point';
import type { FacingDirection } from '@/game/types/Character';
import type FuriaState from './types/FuriaState';

export const PERCH_DURATION_MSECS = 1000;
const PERCHED_WAIT_MSECS = 3000;
export const FURIA_LAUNCH_MSECS = 200;
const LAUNCH_GLIDE_SPEED_CHR_PER_SECOND = .21;

export function updateFuriaPerch(state:FuriaState, elapsedMsecs:number, [targetXCwr, targetYChr]:Point):FuriaState {
  if (state.action === 'perched') {
    const perchedMsecs = state.perchedMsecs + elapsedMsecs;
    const position = { xCwr:targetXCwr, yChr:targetYChr };
    return perchedMsecs < PERCHED_WAIT_MSECS ? { ...state, ...position, perchedMsecs }
      : { ...position, facingDirection:state.facingDirection, speedChrPerSecond:0,
        action:'launching', launchMsecs:0, launchStartYChr:targetYChr };
  }
  if (state.action !== 'perching') {
    return { ...state, action:'perching', startXCwr:state.xCwr, startYChr:state.yChr, perchMsecs:0 };
  }
  if (state.perchMsecs + elapsedMsecs >= PERCH_DURATION_MSECS) {
    return { action:'perched', facingDirection:state.facingDirection, speedChrPerSecond:0,
      xCwr:targetXCwr, yChr:targetYChr, perchedMsecs:state.perchMsecs + elapsedMsecs - PERCH_DURATION_MSECS };
  }
  const perchMsecs = state.perchMsecs + elapsedMsecs;
  const progress = perchMsecs / PERCH_DURATION_MSECS;
  return { ...state, perchMsecs, xCwr:state.startXCwr + (targetXCwr - state.startXCwr) * progress,
    yChr:state.startYChr + (targetYChr - state.startYChr) * progress };
}

export function updateFuriaLaunch(state:Extract<FuriaState, { action:'launching' }>, elapsedMsecs:number,
  headTopChr:number, facingDirection:FacingDirection):FuriaState {
  const launchMsecs = state.launchMsecs + elapsedMsecs;
  const targetYChr = Math.min(headTopChr, state.launchStartYChr);
  if (launchMsecs >= FURIA_LAUNCH_MSECS) {
    return { action:'gliding', xCwr:state.xCwr, yChr:targetYChr, facingDirection,
      speedChrPerSecond:LAUNCH_GLIDE_SPEED_CHR_PER_SECOND };
  }
  return { ...state, launchMsecs,
    yChr:state.launchStartYChr + (targetYChr - state.launchStartYChr) * launchMsecs / FURIA_LAUNCH_MSECS };
}