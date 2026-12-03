import { useEffect, useRef } from "react";

import styles from './TitleScreen.module.css';
import { init } from "./interactions/initialization";
import Canvas from "@/components/canvas/Canvas";
import { ImageSet } from "@/imageLoading";
import { drawTitleScene, resetTitleClouds } from "./titleDrawUtil";

type Props = {
  onChangeScreen:(screenId:string) => void,
  onInitComplete:() => void
}

function TitleScreen({onChangeScreen, onInitComplete}:Props) {
  const imageSet = useRef<ImageSet|null>(null);

  useEffect(() => {
    let active = true;
    init().then(loaded => {
      if (!active) {
        loaded.removeUnrequiredImages(new Set());
        return;
      }
      imageSet.current = loaded;
      onInitComplete();
    }).catch(error => {
      if (!active) return;
      console.error('Unable to prepare title artwork.', error);
      onInitComplete();
    });
    return () => {
      active = false;
      resetTitleClouds();
      imageSet.current?.removeUnrequiredImages(new Set());
      imageSet.current = null;
    };
  }, [onInitComplete]);

  return (
    <div className={styles.container} onMouseDown={() => onChangeScreen('game')}>
      <Canvas 
        isAnimated={true} 
        onDraw={context => drawTitleScene(context, imageSet.current)}
      />
    </div>
  );
}

export default TitleScreen;