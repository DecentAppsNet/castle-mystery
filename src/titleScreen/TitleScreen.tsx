import { useEffect, useRef, useState } from "react";

import styles from './TitleScreen.module.css';
import { init } from "./interactions/initialization";
import BrickLayout from "@/bricks/BrickLayout";
import Canvas from "@/components/canvas/Canvas";
import { DRAW_FPS_COUNTER } from "@/developer/config";
import { updateAndDrawFps } from "@/developer/fpsUtil";
import { COLOR_MEDIUM_GREY } from "@/game/drawing/drawColorConstants";
import { findMetaTimeNow } from "@/game/metaTimeUtil";
import { drawBrickLayout } from "@/bricks";
import BrickLayoutProjection from "@/bricks/types/BrickLayoutProjection";

const BRICK_DROP_DURATION_MS = 40;
const BRICK_DROP_TOP_MARGIN_PIXELS = 8;

function _updateBrickDropOffsets(layout:BrickLayout, projection:BrickLayoutProjection, canvasHeight:number, elapsedDrops:number) {
  const offscreenBottomY = -(projection.canvasOrigin[1] + BRICK_DROP_TOP_MARGIN_PIXELS / canvasHeight) / projection.worldToScreenScale;
  let brickI = 0;
  for (const brick of layout) {
    const progress = Math.min(1, Math.max(0, elapsedDrops - brickI++));
    const bottomY = brick.y + 1 + (brick.z + brick.depth + brick.drawOffsetZ) * projection.verticalDepthShift;
    const drawOffsetY = Math.min(0, offscreenBottomY - bottomY) * (1 - progress ** 2);
    if (brick.drawOffsetY !== drawOffsetY) {
      layout.setBrickDrawOffsets(brick, brick.drawOffsetX, drawOffsetY, brick.drawOffsetZ);
    }
  }
}

function _onDraw(layout:BrickLayout, projection:BrickLayoutProjection, context:CanvasRenderingContext2D,
  frameStartMetaTime:number, revealStartMetaTime:number) {
  const elapsedDrops = (frameStartMetaTime - revealStartMetaTime) / BRICK_DROP_DURATION_MS;
  _updateBrickDropOffsets(layout, projection, context.canvas.height, elapsedDrops);
  context.fillStyle = COLOR_MEDIUM_GREY;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  drawBrickLayout(layout, projection, context);
  if (DRAW_FPS_COUNTER) updateAndDrawFps(frameStartMetaTime, findMetaTimeNow(), context);
}

function TitleScreen() {
  const [brickLayout, setBrickLayout] = useState<BrickLayout|null>(null);
  const [projection, setProjection] = useState<BrickLayoutProjection|null>(null);
  const revealStartRef = useRef<number|null>(null);

  useEffect(() => {
    init().then(results => {
      setBrickLayout(results.layout);
      setProjection(results.projection);
    });
  }, []);

  return (
    <div className={styles.container}>
      <Canvas 
        isAnimated={true} 
        onDraw={context => {
          if (!brickLayout || !projection) return;
          const frameStartMetaTime = findMetaTimeNow();
          revealStartRef.current ??= frameStartMetaTime;
          _onDraw(brickLayout, projection, context, frameStartMetaTime, revealStartRef.current);
        }}
      />
    </div>
  );
}

export default TitleScreen;