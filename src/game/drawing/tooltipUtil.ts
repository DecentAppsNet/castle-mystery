import Rect from "../types/Rect";

const TOOLTIP_DELAY_MS = 500;

export function isTooltipReady(hoverStartedAt:number|undefined, metaTime:number):boolean {
  return hoverStartedAt !== undefined && metaTime - hoverStartedAt >= TOOLTIP_DELAY_MS;
}

export function drawTooltip(label:string, anchor:Rect, context:CanvasRenderingContext2D):void {
  const padding = 8;
  const height = 24;
  const gap = 6;
  const { width:canvasWidth, height:canvasHeight } = context.canvas;
  if (canvasWidth <= 2 * padding + 2 || canvasHeight < height + 2) return;
  context.save();
  context.font = '14px sans-serif';
  const width = Math.min(canvasWidth - 2, Math.ceil(context.measureText(label).width) + 2 * padding);
  const centerX = anchor.x + anchor.width / 2;
  const left = Math.max(1, Math.min(centerX - width / 2, canvasWidth - width - 1));
  const above = anchor.y - height - gap;
  const below = anchor.y + anchor.height + gap;
  const lastTop = canvasHeight - height - 1;
  const top = above < 1 && below <= lastTop ? below : Math.max(1, Math.min(above, lastTop));
  context.fillStyle = '#fff6bf';
  context.fillRect(left, top, width, height);
  context.strokeStyle = '#000';
  context.lineWidth = 1;
  context.strokeRect(left, top, width, height);
  context.fillStyle = '#000';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(label, left + width / 2, top + height / 2, width - 2 * padding);
  context.restore();
}