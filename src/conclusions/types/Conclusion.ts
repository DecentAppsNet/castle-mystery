import ClozePart from './ClozePart';

type Conclusion = {
  readonly id: string;
  readonly title: string;
  parts: ClozePart[];
  isComplete:boolean;
  isLocked:boolean;
  isOptional:boolean;
  incorrectGuessCount:number;
  lastGuessHintText:string;
  readonly unlockConclusionIds:readonly string[];
  readonly revealRoomIds:readonly string[];
};

export function createDefaultConclusion():Conclusion {
  return { id:'id', title:'title', parts:[], isComplete:false, isLocked:false, isOptional:false, incorrectGuessCount:0, lastGuessHintText:'', 
    unlockConclusionIds:[], revealRoomIds:[] };
}

export default Conclusion;