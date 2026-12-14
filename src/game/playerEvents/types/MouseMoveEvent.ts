import PlayerEventBase from "./PlayerEventBase";

type MouseMoveEvent = Readonly<PlayerEventBase & {
  x:number,
  y:number,
  dragCanvasX?:number
}>

export default MouseMoveEvent;