import PlayerEventBase from "./PlayerEventBase";

type MouseDownEvent = Readonly<PlayerEventBase & {
  x:number,
  y:number,
  scrubAnchor?:{ canvasX:number, canvasWidth:number }
}>

export default MouseDownEvent;