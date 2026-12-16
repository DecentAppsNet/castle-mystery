import PlayerEventBase from "./PlayerEventBase";

type MouseMoveEvent = Readonly<PlayerEventBase & {
  x:number,
  y:number,
  scrubFraction?:number,
  outsideCanvas?:boolean
}>

export default MouseMoveEvent;