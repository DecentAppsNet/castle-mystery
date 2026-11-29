import { addBrickFloorWithBrickSize } from "@/bricks";
import BrickLayout from "@/bricks/BrickLayout"
import BrickLayoutProjection from "@/bricks/types/BrickLayoutProjection";

const PROJECTION:BrickLayoutProjection = {
  canvasOrigin:[.5,.5],
  worldToScreenScale:.02,
  horizontalDepthShift:.99,
  verticalDepthShift:.33
};

type InitResults = {
  layout:BrickLayout,
  projection:BrickLayoutProjection
}

function _createDefaultBrickLayout(projection:BrickLayoutProjection):BrickLayout {
  const bl = new BrickLayout(projection.horizontalDepthShift, projection.verticalDepthShift);
  // addBrickFloor(-5, 0, -5, 10, 3, bl);
  addBrickFloorWithBrickSize(-5, 0, -5, 30, 10, 3, 2, bl);
  addBrickFloorWithBrickSize(-6, -1, -5, 30, 10, 3, 2, bl);
  addBrickFloorWithBrickSize(-7, -2, -5, 30, 10, 3, 2, bl);
  addBrickFloorWithBrickSize(-8, -3, -5, 30, 10, 3, 2, bl);
  addBrickFloorWithBrickSize(-9, -4, -5, 30, 10, 3, 2, bl);
  addBrickFloorWithBrickSize(-10, -5, -5, 30, 10, 3, 2, bl);
  addBrickFloorWithBrickSize(-11, -6, -5, 30, 10, 3, 2, bl);
  addBrickFloorWithBrickSize(-12, -7, -5, 30, 10, 3, 2, bl);
  return bl;
}

export async function init():Promise<InitResults> {
  const layout = _createDefaultBrickLayout(PROJECTION);
  return { layout, projection:PROJECTION };
}