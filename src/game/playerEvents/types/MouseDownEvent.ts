import PlayerEventBase from "./PlayerEventBase";

type MouseDownEvent = Readonly<PlayerEventBase & {
  x:number,
  y:number,
  scrubFraction?:number
}>

export default MouseDownEvent;