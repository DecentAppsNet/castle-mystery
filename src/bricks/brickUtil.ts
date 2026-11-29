import BrickLayer from "./types/BrickLayer";
import BrickRef from "./types/BrickRef";

function _isPositiveInteger(value:number):boolean {
  return Number.isInteger(value) && value >= 0;
}

function _isPositiveNonZeroInteger(value:number):boolean {
  return Number.isInteger(value) && value > 0;
}

function _sortBrickLayerByPaintOrder(_layer:BrickLayer) {
  // TODO
}

function _findBrickAtPoint(layer:BrickLayer, x:number, z:number):BrickRef|null {
  return layer.bricks.find(b => x >= b.x && x < b.x + b.width && z >= b.z && b.z < b.depth) ?? null;
}

export function addBrickToLayer(brick:BrickRef, layer:BrickLayer) {
  layer.bricks.push(brick);
  _sortBrickLayerByPaintOrder(layer); // Keep data structures in paint order after each change.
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
