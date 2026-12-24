/* This file groups camera creation, targeting, and viewport update helpers for the game scene.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { clamp, interpolateNumber } from "@/common/numberUtil";

import { calcRenderedRoomBounds, calcRenderedRoomsBoundingRect } from "./roomRoofUtil";
import { ROOM_DEPTH_Y_WORLD_UNITS } from "./roomSpaceConstants";
import Camera from "./types/Camera";
import Rect from "./types/Rect";
import Room from "./types/Room";

const CAMERA_MOVE_DURATION_MSECS = 400;
const CAMERA_EPSILON = 0.000001;
const CAMERA_MARGIN_RATIO = 0.05;

function _duplicateRect(rect:Rect):Rect {
  return { ...rect };
}

function _expandRectFromCenter(rect:Rect, marginRatio:number):Rect {
  const width = rect.width * (1 + marginRatio);
  const height = rect.height * (1 + marginRatio);
  return {
    x:rect.x - (width - rect.width) / 2,
    y:rect.y - (height - rect.height) / 2,
    width,
    height
  };
}

function _fitRectToAspectRatio(rect:Rect, aspectRatio:number):Rect {
  if (aspectRatio <= 0) return { ...rect };

  const rectAspectRatio = rect.width / rect.height;
  if (rectAspectRatio >= aspectRatio) {
    const cameraHeight = rect.width / aspectRatio;
    return {
      x:rect.x,
      y:rect.y - (cameraHeight - rect.height) / 2,
      width:rect.width,
      height:cameraHeight
    };
  }

  const cameraWidth = rect.height * aspectRatio;
  return {
    x:rect.x - (cameraWidth - rect.width) / 2,
    y:rect.y,
    width:cameraWidth,
    height:rect.height
  };
}

function _rectsMatch(rect1:Rect, rect2:Rect):boolean {
  return Math.abs(rect1.x - rect2.x) <= CAMERA_EPSILON
    && Math.abs(rect1.y - rect2.y) <= CAMERA_EPSILON
    && Math.abs(rect1.width - rect2.width) <= CAMERA_EPSILON
    && Math.abs(rect1.height - rect2.height) <= CAMERA_EPSILON;
}

function _interpolateRect(fromRect:Rect, toRect:Rect, amount:number):Rect {
  return {
    x:interpolateNumber(fromRect.x, toRect.x, amount),
    y:interpolateNumber(fromRect.y, toRect.y, amount),
    width:interpolateNumber(fromRect.width, toRect.width, amount),
    height:interpolateNumber(fromRect.height, toRect.height, amount)
  };
}

function _easeInOutCubic(amount:number):number {
  return amount < 0.5
    ? 4 * amount * amount * amount
    : 1 - Math.pow(-2 * amount + 2, 3) / 2;
}

export function calcCanvasAspectRatio(context:CanvasRenderingContext2D):number {
  return context.canvas.height > 0 ? context.canvas.width / context.canvas.height : 1;
}

export function createCamera(initialRect:Rect):Camera {
  return {
    currentRect:_duplicateRect(initialRect),
    targetRect:_duplicateRect(initialRect),
    startRect:_duplicateRect(initialRect),
    currentZoomAmount:1,
    startZoomAmount:1,
    targetZoomAmount:1,
    trackedRoomId:null,
    aspectRatio:NaN,
    zoomAmount:1,
    moveStartTime:0,
    moveDuration:0,
    isMoving:false
  };
}

export function calcRoomCameraRect(room:Room, rooms:ReadonlyArray<Room>, aspectRatio:number, groundFloorY:number = Infinity,
  bottomRatio:number = 0):Rect {
  const bounds = calcRenderedRoomBounds(room, rooms, groundFloorY);
  const rect = _expandRectFromCenter(_fitRectToAspectRatio(bounds, aspectRatio), CAMERA_MARGIN_RATIO);
  if (bottomRatio === 0) return rect;
  const floorFrontY = room.rect.y + room.rect.height + ROOM_DEPTH_Y_WORLD_UNITS;
  const bottomY = Math.max(floorFrontY, bounds.y + bounds.height);
  const height = Math.max(rect.height, (bottomY - rect.y) / (1 - bottomRatio));
  const width = rect.width * (height / rect.height);
  return { x:rect.x - (width - rect.width) / 2, y:rect.y, width, height };
}

export function calcLevelCameraRect(rooms:Room[], aspectRatio:number, groundFloorY:number = Infinity,
  bottomRatio:number = 0):Rect {
  const bounds = calcRenderedRoomsBoundingRect(rooms, groundFloorY);
  return _fitRectToAspectRatio({ ...bounds, height:bounds.height / (1 - bottomRatio) }, aspectRatio);
}

function _findTargetCameraRect(rooms:Room[], activeRoom:Room, aspectRatio:number,
  zoomAmount:number, groundFloorY:number, bottomRatio:number):{ roomId:string|null, rect:Rect } {
  const levelCameraRect = calcLevelCameraRect(rooms, aspectRatio, groundFloorY, bottomRatio);
  if (zoomAmount === 0) return { roomId:null, rect:levelCameraRect };
  const focusedRect = calcRoomCameraRect(activeRoom, rooms, aspectRatio, groundFloorY, bottomRatio);
  return {
    roomId:activeRoom.id,
    rect:_interpolateRect(levelCameraRect, focusedRect, zoomAmount)
  };
}

export function syncCameraTargetToActiveRoom(camera:Camera, rooms:Room[], activeRoom:Room,
  aspectRatio:number, metaTime:number, groundFloorY:number = Infinity, bottomRatio:number = 0,
  zoomAmount:number = camera.zoomAmount) {
  const targetZoomAmount = clamp(zoomAmount, 0, 1);
  const target = _findTargetCameraRect(rooms, activeRoom, aspectRatio, targetZoomAmount, groundFloorY, bottomRatio);
  if (camera.trackedRoomId === target.roomId
    && camera.targetZoomAmount === targetZoomAmount
    && Math.abs(camera.aspectRatio - aspectRatio) <= CAMERA_EPSILON
    && _rectsMatch(camera.targetRect, target.rect)) return;

  camera.startRect = _duplicateRect(camera.currentRect);
  camera.startZoomAmount = camera.currentZoomAmount;
  camera.targetZoomAmount = targetZoomAmount;
  camera.targetRect = _duplicateRect(target.rect);
  camera.trackedRoomId = target.roomId;
  camera.aspectRatio = aspectRatio;
  camera.moveStartTime = metaTime;
  camera.moveDuration = CAMERA_MOVE_DURATION_MSECS;
  camera.isMoving = !_rectsMatch(camera.currentRect, camera.targetRect);
  if (!camera.isMoving) {
    camera.currentRect = _duplicateRect(camera.targetRect);
    camera.currentZoomAmount = camera.targetZoomAmount;
  }
}

export function updateCamera(camera:Camera, metaTime:number) {
  if (!camera.isMoving) return;
  if (camera.moveDuration <= 0 || metaTime >= camera.moveStartTime + camera.moveDuration) {
    camera.currentRect = _duplicateRect(camera.targetRect);
    camera.startRect = _duplicateRect(camera.targetRect);
    camera.currentZoomAmount = camera.targetZoomAmount;
    camera.startZoomAmount = camera.targetZoomAmount;
    camera.isMoving = false;
    return;
  }

  const amount = clamp((metaTime - camera.moveStartTime) / camera.moveDuration, 0, 1);
  const easedAmount = _easeInOutCubic(amount);
  camera.currentRect = _interpolateRect(camera.startRect, camera.targetRect, easedAmount);
  camera.currentZoomAmount = interpolateNumber(camera.startZoomAmount, camera.targetZoomAmount, easedAmount);
}