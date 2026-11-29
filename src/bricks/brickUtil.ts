import Point from "@/game/types/Point";
import BrickLayer from "./types/BrickLayer";
import BrickRef from "./types/BrickRef";
import Brick from "./types/Brick";

function _isPositiveInteger(value:number):boolean {
  return Number.isInteger(value) && value >= 0;
}

function _isPositiveNonZeroInteger(value:number):boolean {
  return Number.isInteger(value) && value > 0;
}

function _findBrickOcclusions(layer:BrickLayer, occlusionOffsets:Point[], brick:BrickRef):Set<BrickRef> {
  const occluded = new Set<BrickRef>;
  for(let cellZ = brick.z; cellZ < brick.z + brick.depth; ++cellZ) {
    for(let cellX = brick.x; cellX < brick.x + brick.width; ++cellX) {
      for(let offsetI = 0; offsetI < occlusionOffsets.length; ++offsetI) {
        const [offsetX, offsetZ] = occlusionOffsets[offsetI];
        const occludedBrick = layer.spatialIndex[cellX + offsetX][cellZ + offsetZ];
        if (occludedBrick && occludedBrick !== brick) occluded.add(occludedBrick); 
      }
    }
  }
  return occluded;
}

function _sortBrickLayerByPaintOrder(layer:BrickLayer) {
  // TODO
}

function _updateAdjacentOccludingBricks(occlusionOffsets:Point[], layer:BrickLayer, brick:Brick) {
  for(let cellZ = brick.z; cellZ < brick.z + brick.depth; ++cellZ) {
    for(let cellX = brick.x; cellX < brick.x + brick.width; ++cellX) {
      for(let offsetI = 0; offsetI < occlusionOffsets.length; ++offsetI) {
        const [offsetX, offsetZ] = occlusionOffsets[offsetI];
        const occludingBrick = layer.spatialIndex[cellX - offsetX][cellZ - offsetZ];
        if (occludingBrick && occludingBrick !== brick) occludingBrick.occluded.add(brick);
      }
    }
  }
}

function _removeOcclusionFromAdjacentOccludingBricks(occlusionOffsets:Point[], layer:BrickLayer, brick:Brick) {
  for(let cellZ = brick.z; cellZ < brick.z + brick.depth; ++cellZ) {
    for(let cellX = brick.x; cellX < brick.x + brick.width; ++cellX) {
      for(let offsetI = 0; offsetI < occlusionOffsets.length; ++offsetI) {
        const [offsetX, offsetZ] = occlusionOffsets[offsetI];
        const occludingBrick = layer.spatialIndex[cellX - offsetX][cellZ - offsetZ];
        if (occludingBrick && occludingBrick !== brick) occludingBrick.occluded.delete(brick);
      }
    }
  }
}

export function addBrickToLayer(occlusionOffsets:Point[], brick:Brick, layer:BrickLayer) {
  layer.bricks.push(brick);
  for(let cellZ = brick.z; cellZ < brick.z + brick.depth; ++cellZ) {
    for(let cellX = brick.x; cellX < brick.x + brick.width; ++cellX) {
      layer.spatialIndex[cellX][cellZ] = brick;
    }
  }
  brick.occluded = _findBrickOcclusions(layer, occlusionOffsets, brick);
  _updateAdjacentOccludingBricks(occlusionOffsets, layer, brick);
  _sortBrickLayerByPaintOrder(layer); // Keep data structures in paint order after each change.
}

export function removeBrickFromLayer(brick:BrickRef, layer:BrickLayer, occlusionOffsets:Point[]) {
  layer.bricks = layer.bricks.filter(b => b !== brick);
  for(let cellZ = brick.z; cellZ < brick.z + brick.depth; ++cellZ) {
    for(let cellX = brick.x; cellX < brick.x + brick.width; ++cellX) {
      layer.spatialIndex[cellX][cellZ] = undefined;
    }
  }
  _removeOcclusionFromAdjacentOccludingBricks(occlusionOffsets, layer, brick);
}

export function areBrickCoordinatesValid(x:number, y:number, z:number, width:number = 1, depth:number = 1) {
  return _isPositiveInteger(x) && _isPositiveInteger(y) && _isPositiveInteger(z) &&
      _isPositiveNonZeroInteger(width) && _isPositiveNonZeroInteger(depth);
}

export function findBricksInLayerCuboid(layer:BrickLayer, x:number, z:number, width:number, depth:number, findAll:boolean = true):BrickRef[] {
  const foundBricks:BrickRef[] = [];
  for(let cellZ = z; cellZ < z + depth; ++cellZ) {
    for(let cellX = x; cellX < x + width; ++cellX) {
      const brick = layer.spatialIndex[cellX][cellZ];
      if (brick) {
        if (!findAll) return [brick];
        foundBricks.push(brick);
      }
    }
  }
  return foundBricks;
}
