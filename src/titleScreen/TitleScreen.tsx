import { useEffect } from "react";

import styles from './TitleScreen.module.css';
import { init } from "./interactions/initialization";
import Canvas from "@/components/canvas/Canvas";
import { COLOR_MEDIUM_GREY } from "@/game/drawing/drawColorConstants";
import { findMetaTimeNow } from "@/game/metaTimeUtil";

function _onDraw(context:CanvasRenderingContext2D, _metaTime:number) {
  // TODO - replace with drawing code.
  context.fillStyle = COLOR_MEDIUM_GREY;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
}
type Props = {
  onChangeScreen:(screenId:string) => void
}

function TitleScreen({onChangeScreen}:Props) {

  useEffect(() => {
    init().then(_results => {
      // TODO - init
    });
  }, []);

  return (
    <div className={styles.container} onMouseDown={() => { onChangeScreen('game'); }}>
      <Canvas 
        isAnimated={true} 
        onDraw={context => {
          const metaTime = findMetaTimeNow();
          _onDraw(context, metaTime);
        }}
      />
    </div>
  );
}

export default TitleScreen;