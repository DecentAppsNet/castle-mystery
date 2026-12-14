import PlayerEventBase from "./PlayerEventBase";

type MouseMoveEvent = Readonly<PlayerEventBase & {
  x:number,
  y:number,
  dragCanvasX?:number,
  outsideCanvas?:boolean
}>

export default MouseMoveEvent;