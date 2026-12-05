import { useEffect, useRef, useState } from "react";

import styles from './TitleScreen.module.css';
import { init } from "./interactions/initialization";
import { onConfirmNewGame, onContinue, onNewGame, setMenuItemHandler, theMenuItems } from "./interactions/menu";
import Canvas from "@/components/canvas/Canvas";
import { ImageSet } from "@/imageLoading";
import Point from "@/game/types/Point";
import { drawTitleScene, findTitleMenuIndex, resetTitleScene } from "./titleDrawUtil";
import ConfirmNewGameDialog from "./dialogs/ConfirmNewGame";

type Props = {
  onChangeScreen:(screenId:string) => void,
  onInitComplete:() => void
}

function TitleScreen({onChangeScreen, onInitComplete}:Props) {
  const imageSet = useRef<ImageSet|null>(null);
  const pointerClient = useRef<Point|null>(null);
  const selectedMenuIndex = useRef(0);
  const [modalDialogName, setModalDialogName] = useState<string|null>(null);

  useEffect(() => {
    let active = true;
    init().then(loaded => {
      if (!active) {
        loaded.removeUnrequiredImages(new Set());
        return;
      }
      imageSet.current = loaded;
      setMenuItemHandler('continue', () => onContinue(setModalDialogName, onChangeScreen));
      setMenuItemHandler('newGame', () => onNewGame(setModalDialogName, onChangeScreen));
      onInitComplete();
    }).catch(error => {
      if (!active) return;
      console.error('Unable to prepare title artwork.', error);
      onInitComplete();
    });
    return () => {
      active = false;
      resetTitleScene();
      imageSet.current?.removeUnrequiredImages(new Set());
      imageSet.current = null;
    };
  }, [onInitComplete]);

  useEffect(() => {
    function onKeyDown(event:KeyboardEvent) {
      if (!imageSet.current || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        const step = event.key === 'ArrowUp' ? -1 : 1;
        const count = theMenuItems.length;
        selectedMenuIndex.current = (selectedMenuIndex.current + step + count) % count;
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) theMenuItems[selectedMenuIndex.current].onActivate();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onChangeScreen]);

  return (
    <>
      <div className={styles.container}
        onPointerMove={event => {
          pointerClient.current = [event.clientX, event.clientY];
          selectedMenuIndex.current = findTitleMenuIndex(pointerClient.current) ?? selectedMenuIndex.current;
        }}
        onClick={event => {
          const index = findTitleMenuIndex([event.clientX, event.clientY]);
          if (index === null) return;
          selectedMenuIndex.current = index;
          theMenuItems[index].onActivate();
        }}
        onPointerLeave={() => { pointerClient.current = null; }}
        onPointerCancel={() => { pointerClient.current = null; }}>
        <Canvas 
          isAnimated={true} 
          onDraw={(context, timestamp) =>
            drawTitleScene(context, imageSet.current, timestamp, pointerClient.current, selectedMenuIndex.current)}
        />
      </div>
      <ConfirmNewGameDialog 
        isOpen={modalDialogName === ConfirmNewGameDialog.name} 
        onConfirm={() => onConfirmNewGame(setModalDialogName, onChangeScreen)}
        onCancel={() => setModalDialogName(null)}
      />
    </>
  );
}

export default TitleScreen;