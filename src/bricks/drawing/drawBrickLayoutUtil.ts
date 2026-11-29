import type Point from "@/game/types/Point";
import BrickLayout from "../BrickLayout";
import BrickLayoutProjection from "../types/BrickLayoutProjection";
import BrickRef from "../types/BrickRef";

function _fillFace(context:CanvasRenderingContext2D, color:string, first:Point, second:Point, third:Point, fourth:Point) {
  context.beginPath();
  context.moveTo(...first);
  context.lineTo(...second);
  context.lineTo(...third);
  context.lineTo(...fourth);
  context.closePath();
  context.fillStyle = color;
  context.fill();
  context.stroke();
}

function _drawBrick(brick:BrickRef, projection:BrickLayoutProjection, context:CanvasRenderingContext2D) {
  const { width:canvasWidth, height:canvasHeight } = context.canvas;
  const [originX, originY] = projection.canvasOrigin;
  const scale = projection.worldToScreenScale * canvasHeight;
  const { width, depth } = brick;
  const x = brick.x + brick.drawOffsetX;
  const y = brick.y + brick.drawOffsetY;
  const z = brick.z + brick.drawOffsetZ;
  const rightX = x + width;
  const bottomY = y + 1;
  const nearZ = z + depth;
  const project = (x:number, y:number, z:number):Point => [
    originX * canvasWidth + (x + z * projection.horizontalDepthShift) * scale,
    originY * canvasHeight + (y + z * projection.verticalDepthShift) * scale,
  ];

  const farTopLeft = project(x, y, z);
  const farTopRight = project(rightX, y, z);
  const farBottomLeft = project(x, bottomY, z);
  const nearTopLeft = project(x, y, nearZ);
  const nearTopRight = project(rightX, y, nearZ);
  const nearBottomLeft = project(x, bottomY, nearZ);
  const nearBottomRight = project(rightX, bottomY, nearZ);

  _fillFace(context, "#e4dfcd", farTopLeft, farTopRight, nearTopRight, nearTopLeft);
  _fillFace(context, "#9e9783", farTopLeft, nearTopLeft, nearBottomLeft, farBottomLeft);
  _fillFace(context, "#c8c0aa", nearTopLeft, nearTopRight, nearBottomRight, nearBottomLeft);
}

export function drawBrickLayout(brickLayout:BrickLayout, projection:BrickLayoutProjection, context:CanvasRenderingContext2D) {
  context.save();
  try {
    context.strokeStyle = "#000";
    context.lineWidth = 1;
    context.setLineDash([]);
    for (const brick of brickLayout) {
      _drawBrick(brick, projection, context);
    }
  } finally {
    context.restore();
  }
}