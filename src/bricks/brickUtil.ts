import BrickLayer from "./types/BrickLayer";
import BrickRef from "./types/BrickRef";

function _isPositiveInteger(value:number):boolean {
  return Number.isInteger(value) && value >= 0;
}

function _isPositiveNonZeroInteger(value:number):boolean {
  return Number.isInteger(value) && value > 0;
}

function _sortBrickLayerByPaintOrder(layer:BrickLayer, horizontalDepthShift:number, verticalDepthShift:number) {
  const nodes = layer.bricks.map(brick => {
    const nearZ = brick.z + brick.depth;
    return {
      brick,
      nearZ,
      minScreenX: brick.x + brick.z * horizontalDepthShift,
      maxScreenX: brick.x + brick.width + nearZ * horizontalDepthShift,
      minScreenY: brick.z * verticalDepthShift,
      maxScreenY: 1 + nearZ * verticalDepthShift,
      successors: [] as number[],
      predecessorCount: 0,
    };
  });
  for (let firstI = 0; firstI < nodes.length; firstI++) {
    for (let secondI = firstI + 1; secondI < nodes.length; secondI++) {
      const first = nodes[firstI];
      const second = nodes[secondI];
      if (first.maxScreenX <= second.minScreenX || second.maxScreenX <= first.minScreenX ||
          first.maxScreenY <= second.minScreenY || second.maxScreenY <= first.minScreenY) continue;

      const firstPaintsFirst = first.nearZ <= second.brick.z ||
        (second.nearZ > first.brick.z && first.brick.x > second.brick.x);
      const [behindI, aheadI] = firstPaintsFirst ? [firstI, secondI] : [secondI, firstI];
      nodes[behindI].successors.push(aheadI);
      nodes[aheadI].predecessorCount++;
    }
  }

  const ready: number[] = [];
  nodes.forEach((node, nodeI) => {
    if (node.predecessorCount === 0) ready.push(nodeI);
  });
  const orderedBricks: BrickRef[] = [];
  for (const nodeI of ready) {
    const node = nodes[nodeI];
    orderedBricks.push(node.brick);
    for (const successorI of node.successors) {
      if (--nodes[successorI].predecessorCount === 0) ready.push(successorI);
    }
  }
  if (orderedBricks.length !== nodes.length) throw Error("Brick paint order contains a cycle.");
  layer.bricks = orderedBricks;
}

function _findBrickAtPoint(layer:BrickLayer, x:number, z:number):BrickRef|null {
  return layer.bricks.find(b => x >= b.x && x < b.x + b.width && z >= b.z && z < b.z + b.depth) ?? null;
}

export function addBrickToLayer(brick:BrickRef, layer:BrickLayer, horizontalDepthShift:number, verticalDepthShift:number) {
  layer.bricks.push(brick);
  _sortBrickLayerByPaintOrder(layer, horizontalDepthShift, verticalDepthShift);
}

export function removeBrickFromLayer(brick:BrickRef, layer:BrickLayer) {
  layer.bricks = layer.bricks.filter(b => b !== brick);
}

export function areBrickCoordinatesValid(x:number, y:number, z:number, width:number = 1, depth:number = 1) {
  return _isPositiveInteger(x) && _isPositiveInteger(y) && _isPositiveInteger(z) &&
      _isPositiveNonZeroInteger(width) && _isPositiveNonZeroInteger(depth);
}

export function findBricksInLayerCuboid(layer:BrickLayer, x:number, z:number, width:number, depth:number, findAll:boolean = true):BrickRef[] {
  const foundBricks = new Set<BrickRef>;
  for(let cellZ = z; cellZ < z + depth; ++cellZ) {
    for(let cellX = x; cellX < x + width; ++cellX) {
      const brick = _findBrickAtPoint(layer, cellX, cellZ);
      if (brick) {
        if (!findAll) return [brick];
        foundBricks.add(brick);
      }
    }
  }
  return foundBricks.keys().toArray();
}
