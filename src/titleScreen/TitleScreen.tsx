import { useEffect, useState } from "react";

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

function _onDraw(layout:BrickLayout, projection:BrickLayoutProjection, context:CanvasRenderingContext2D) {
  const frameStartMetaTime = findMetaTimeNow();
  context.fillStyle = COLOR_MEDIUM_GREY;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  drawBrickLayout(layout, projection, context);
  if (DRAW_FPS_COUNTER) updateAndDrawFps(frameStartMetaTime, findMetaTimeNow(), context);
}

function TitleScreen() {
  const [brickLayout, setBrickLayout] = useState<BrickLayout|null>(null);
  const [projection, setProjection] = useState<BrickLayoutProjection|null>(null);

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
        onDraw={c => { if (brickLayout && projection) _onDraw(brickLayout, projection, c) }}
      />
    </div>
  );
}

export default TitleScreen;