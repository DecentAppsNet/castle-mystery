import type Brick from './Brick';

type BrickLayer = {
  bricks:Brick[]
}

export function createDefaultBrickLayer():BrickLayer {
  return { bricks:[] };
}

export default BrickLayer;