import BrickKind from "./BrickKind";

type Brick = {
  kind:BrickKind,
  randomSalt:number,
  x:number,
  y:number,
  z:number,
  width:number,
  depth:number
}

export default Brick;