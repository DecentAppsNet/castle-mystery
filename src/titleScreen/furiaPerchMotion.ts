import type Point from '@/game/types/Point';
import type FuriaState from './types/FuriaState';

export const PERCH_DURATION_MSECS = 1000;

export function updateFuriaPerch(state:FuriaState, elapsedMsecs:number, [targetXCwr, targetYChr]:Point):FuriaState {
  if (state.action !== 'perching' && state.action !== 'perched') {
    return { ...state, action:'perching', startXCwr:state.xCwr, startYChr:state.yChr, perchMsecs:0 };
  }
  if (state.action === 'perched' || state.perchMsecs + elapsedMsecs >= PERCH_DURATION_MSECS) {
    return { action:'perched', facingDirection:state.facingDirection, speedChrPerSecond:0,
      xCwr:targetXCwr, yChr:targetYChr };
  }
  const perchMsecs = state.perchMsecs + elapsedMsecs;
  const progress = perchMsecs / PERCH_DURATION_MSECS;
  return { ...state, perchMsecs, xCwr:state.startXCwr + (targetXCwr - state.startXCwr) * progress,
    yChr:state.startYChr + (targetYChr - state.startYChr) * progress };
}