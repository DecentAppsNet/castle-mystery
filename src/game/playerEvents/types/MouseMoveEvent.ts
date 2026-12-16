import PlayerEventBase from "./PlayerEventBase";

type MouseMoveEvent = Readonly<PlayerEventBase & {
  x:number,
  y:number,
  scrubFraction?:number,
  releasedOverSlider?:boolean,
  outsideCanvas?:boolean
}>

export default MouseMoveEvent;