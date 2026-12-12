/* This module groups room-panel projection helpers that convert room depth into panel offsets.
  If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

import ScalingFactors from "../types/ScalingFactors";
import { MAP_TILE_SIZE } from "../roomGridUtil";
import { gameToCanvasPosition } from "./drawUtil";
import { ROOM_FRONT_ROW_MIN_Z, ROOM_MIDDLE_ROW_MIN_Z } from "../roomSpaceConstants";

export const RIGHT_WALL_DOOR_LEFT_Z = ROOM_MIDDLE_ROW_MIN_Z;
export const RIGHT_WALL_DOOR_RIGHT_Z = ROOM_FRONT_ROW_MIN_Z;
const ROOM_DEPTH_X_WORLD_UNITS = 8;
const ROOM_DEPTH_Y_WORLD_UNITS = 4;
const ITEM_SPRITE_OFFSET_X_LINE_WIDTHS = 8;
const ITEM_SPRITE_OFFSET_Y_LINE_WIDTHS = 4;
const DOOR_HEIGHT_MAP_TILE_RATIO = 0.5;
const DOOR_ARCH_HEIGHT_RATIO = 0.35;
const DOOR_ARCH_SAMPLE_COUNT = 12;

export function calcPanelOffset(scalingFactors:ScalingFactors):[number, number] {
  return [ROOM_DEPTH_X_WORLD_UNITS * scalingFactors.scaleX, ROOM_DEPTH_Y_WORLD_UNITS * scalingFactors.scaleY];
}

export function calcItemSpritePanelOffset(scalingFactors:ScalingFactors):[number, number] {
  const { unclampedRoomLineWidth } = scalingFactors;
  return [unclampedRoomLineWidth * ITEM_SPRITE_OFFSET_X_LINE_WIDTHS,
    unclampedRoomLineWidth * ITEM_SPRITE_OFFSET_Y_LINE_WIDTHS];
}

export function projectRoomPointWithDepth(x:number, y:number, z:number, scalingFactors:ScalingFactors):[number, number] {
  const [canvasX, canvasY] = gameToCanvasPosition(x, y, scalingFactors);
  const [offsetX, offsetY] = calcPanelOffset(scalingFactors);
  return [canvasX + offsetX * z, canvasY + offsetY * z];
}

export function getRightWallDoorHeightPixels(scalingFactors:ScalingFactors):number {
  return MAP_TILE_SIZE * DOOR_HEIGHT_MAP_TILE_RATIO * scalingFactors.scaleY;
}

function _createProjectedDoorArchPoints(rightWallX:number, doorBottomY:number, doorHeight:number,
  scalingFactors:ScalingFactors):Array<[number, number]> {
  const archHeight = doorHeight * DOOR_ARCH_HEIGHT_RATIO;
  const shoulderY = doorBottomY - doorHeight + archHeight;
  const zCenter = (RIGHT_WALL_DOOR_LEFT_Z + RIGHT_WALL_DOOR_RIGHT_Z) / 2;
  const zRadius = (RIGHT_WALL_DOOR_RIGHT_Z - RIGHT_WALL_DOOR_LEFT_Z) / 2;
  const archPoints:Array<[number, number]> = [];

  for (let sampleIndex = 0; sampleIndex <= DOOR_ARCH_SAMPLE_COUNT; ++sampleIndex) {
    const progress = sampleIndex / DOOR_ARCH_SAMPLE_COUNT;
    const z = RIGHT_WALL_DOOR_RIGHT_Z - (RIGHT_WALL_DOOR_RIGHT_Z - RIGHT_WALL_DOOR_LEFT_Z) * progress;
    const normalizedZ = zRadius === 0 ? 0 : (z - zCenter) / zRadius;
    const y = shoulderY - archHeight * Math.sqrt(Math.max(0, 1 - normalizedZ * normalizedZ));
    archPoints.push(projectRoomPointWithDepth(rightWallX, y, z, scalingFactors));
  }

  return archPoints;
}

export function createProjectedRightWallDoorOutlinePoints(rightWallX:number, doorBottomY:number, doorHeight:number,
  scalingFactors:ScalingFactors):Array<[number, number]> {
  const archHeight = doorHeight * DOOR_ARCH_HEIGHT_RATIO;
  const bottomLeft = projectRoomPointWithDepth(rightWallX, doorBottomY, RIGHT_WALL_DOOR_LEFT_Z, scalingFactors);
  const bottomRight = projectRoomPointWithDepth(rightWallX, doorBottomY, RIGHT_WALL_DOOR_RIGHT_Z, scalingFactors);
  const shoulderLeft = projectRoomPointWithDepth(rightWallX, doorBottomY - doorHeight + archHeight, RIGHT_WALL_DOOR_LEFT_Z, scalingFactors);
  const shoulderRight = projectRoomPointWithDepth(rightWallX, doorBottomY - doorHeight + archHeight, RIGHT_WALL_DOOR_RIGHT_Z, scalingFactors);
  const archPoints = _createProjectedDoorArchPoints(rightWallX, doorBottomY, doorHeight, scalingFactors);
  return [bottomLeft, bottomRight, shoulderRight, ...archPoints, shoulderLeft];
}