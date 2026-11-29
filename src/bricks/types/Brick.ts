import BrickKind from "./BrickKind";
import BrickRef from "./BrickRef";

type Brick = {
  kind:BrickKind,
  randomSalt:number,
  x:number,
  y:number,
  z:number,
  width:number,
  depth:number,
  occluded:Set<BrickRef>
}

export default Brick;