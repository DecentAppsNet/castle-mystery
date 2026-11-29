import { assert } from "decent-portal";
import BrickLayout from "./BrickLayout";
import { areBrickCoordinatesValid } from "./brickUtil";
import { rand } from "@/common/randUtil";
import BrickRef from "./types/BrickRef";

const X_JIGGLE_RANGE = .1, Z_JIGGLE_RANGE = .1;

function _jiggleBrick(brick:BrickRef, layout:BrickLayout) {
  const dx = rand() * X_JIGGLE_RANGE - (X_JIGGLE_RANGE / 2);
  const dz = rand() * Z_JIGGLE_RANGE - (Z_JIGGLE_RANGE / 2);
  layout.setBrickDrawOffsets(brick, dx, 0, dz);
}

export function addBrickFloor(floorX:number, floorY:number, floorZ:number, floorWidth:number, floorDepth:number, layout:BrickLayout) {
  const BRICK_WIDTH = 2, HALF_BRICK_WIDTH = 1, BRICK_DEPTH = 1;
  for(let z = floorZ; z < floorZ + floorDepth; ++z) {
    const isOddRow = ((z - floorZ) % 2) === 1;
    for(let x = floorX; x < floorX + floorWidth;) {
      const needHalfBrick = (x === floorX && isOddRow) || ((x + BRICK_WIDTH) > (floorX + floorWidth));
      let width = needHalfBrick ? HALF_BRICK_WIDTH : BRICK_WIDTH;
      layout.addBrick(x, floorY, z, width, BRICK_DEPTH);
      x += width;
    }
  }
}

export function addBrickFloorWithBrickSize(floorX:number, floorY:number, floorZ:number, floorWidth:number, floorDepth:number,
  brickWidth:number, brickDepth:number, layout:BrickLayout) {
  assert(areBrickCoordinatesValid(floorX, floorY, floorZ, floorWidth, floorDepth));
  assert(areBrickCoordinatesValid(floorX, floorY, floorZ, brickWidth, brickDepth));

  const staggerColumns = brickDepth > brickWidth;
  const runLength = staggerColumns ? floorDepth : floorWidth;
  const stripLength = staggerColumns ? floorWidth : floorDepth;
  const brickLength = staggerColumns ? brickDepth : brickWidth;
  const stripSize = staggerColumns ? brickWidth : brickDepth;
  const stagger = Math.floor(brickLength / 2);

  for (let stripI = 0, stripOffset = 0; stripOffset < stripLength; stripI++, stripOffset += stripSize) {
    const clippedStripSize = Math.min(stripSize, stripLength - stripOffset);
    for (let runOffset = 0; runOffset < runLength;) {
      const pieceLength = runOffset === 0 && stripI % 2 === 1 && stagger > 0 ? stagger : brickLength;
      const clippedPieceLength = Math.min(pieceLength, runLength - runOffset);
      if (staggerColumns) {
        const brick = layout.addBrick(floorX + stripOffset, floorY, floorZ + runOffset, clippedStripSize, clippedPieceLength);
        _jiggleBrick(brick, layout);
      } else {
        const brick = layout.addBrick(floorX + runOffset, floorY, floorZ + stripOffset, clippedPieceLength, clippedStripSize);
        _jiggleBrick(brick, layout);
      }
      runOffset += clippedPieceLength;
    }
  }
}