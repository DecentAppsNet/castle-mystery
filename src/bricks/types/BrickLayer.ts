import type Brick from './Brick';
import BrickRef from './BrickRef';

type SpatialIndex = (BrickRef|undefined)[][];

type BrickLayer = {
  bricks:Brick[],
  spatialIndex:SpatialIndex
}

export function createDefaultBrickLayer():BrickLayer {
  return { bricks:[], spatialIndex:[] };
}

export default BrickLayer;