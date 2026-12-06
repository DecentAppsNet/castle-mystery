import type { FacingDirection } from '@/game/types/Character';

type FuriaState = {
  xCwr:number, 
  yChr:number, 
  facingDirection:FacingDirection, 
  speedChrPerSecond:number
} & (
  { 
    action:'gliding' 
  } | { 
    action:'flapping', 
    targetSpeedChrPerSecond:number, 
    flapSeconds:number 
  } | {
    action:'perching', startXCwr:number, startYChr:number, perchMsecs:number
  } | {
    action:'perched'
  }
);

export default FuriaState;