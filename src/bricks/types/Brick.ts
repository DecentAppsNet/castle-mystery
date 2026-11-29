import BrickKind from "./BrickKind";

type Brick = {
  kind:BrickKind,
  randomSalt:number,
  x:number,
  y:number,
  z:number,
  width:number,
  depth:number,
  drawOffsetX:number,
  drawOffsetY:number,
  drawOffsetZ:number
}

export default Brick;