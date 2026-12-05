import { useEffect, useLayoutEffect, useRef, useState } from "react";

import styles from './TitleScreen.module.css';
import { init } from "./interactions/initialization";
import { onConfirmNewGame, onContinue, onNewGame, theMenuItems } from "./interactions/menu";
import Canvas from "@/components/canvas/Canvas";
import { ImageSet } from "@/imageLoading";
import Point from "@/game/types/Point";
import { drawTitleScene, findTitleMenuIndex, resetTitleScene } from "./titleDrawUtil";
import ConfirmNewGameDialog from "./dialogs/ConfirmNewGame";

type Props = {
  inputDisabled:boolean,
  onChangeScreen:(screenId:string) => void,
  onInitComplete:() => void
}

function TitleScreen({inputDisabled, onChangeScreen, onInitComplete}:Props) {
  const imageSet = useRef<ImageSet|null>(null);
  const pointerClient = useRef<Point|null>(null);
  const selectedMenuIndex = useRef(0);
  const newGamePendingRef = useRef(false);
  const [newGamePending, setNewGamePending] = useState(false);
  const [modalDialogName, setModalDialogName] = useState<string|null>(null);

  function _isInputDisabled():boolean {
    return inputDisabled || newGamePendingRef.current;
  }

  async function _runNewGame(action:typeof onNewGame):Promise<void> {
    if (_isInputDisabled()) return;
    newGamePendingRef.current = true;
    setNewGamePending(true);
    try {
      await action(setModalDialogName, onChangeScreen);
    } catch (error) {
      console.error('Unable to start a new game.', error);
    } finally {
      newGamePendingRef.current = false;
      setNewGamePending(false);
    }
  }

  function _activateMenuItem(index:number):void {
    if (!imageSet.current || _isInputDisabled() || modalDialogName !== null) return;
    if (theMenuItems[index].id === 'continue') onContinue(setModalDialogName, onChangeScreen);
    else void _runNewGame(onNewGame);
  }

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
      resetTitleScene();
      imageSet.current?.removeUnrequiredImages(new Set());
      imageSet.current = null;
    };
  }, [onInitComplete]);

  // Update the window listener in the same commit as inert, before stale input state can accept a key.
  useLayoutEffect(() => {
    function onKeyDown(event:KeyboardEvent) {
      if (_isInputDisabled() || modalDialogName !== null) return;
      if (!imageSet.current || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        const step = event.key === 'ArrowUp' ? -1 : 1;
        const count = theMenuItems.length;
        selectedMenuIndex.current = (selectedMenuIndex.current + step + count) % count;
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) _activateMenuItem(selectedMenuIndex.current);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inputDisabled, modalDialogName, onChangeScreen]);

  return (
    <>
      <div className={styles.container} inert={inputDisabled || newGamePending || modalDialogName !== null}
        onPointerMove={event => {
          if (_isInputDisabled() || modalDialogName !== null) return;
          pointerClient.current = [event.clientX, event.clientY];
          selectedMenuIndex.current = findTitleMenuIndex(pointerClient.current) ?? selectedMenuIndex.current;
        }}
        onClick={event => {
          if (_isInputDisabled() || modalDialogName !== null) return;
          const index = findTitleMenuIndex([event.clientX, event.clientY]);
          if (index === null) return;
          selectedMenuIndex.current = index;
          _activateMenuItem(index);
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
        isOpen={!inputDisabled && !newGamePending && modalDialogName === ConfirmNewGameDialog.name}
        onConfirm={() => void _runNewGame(onConfirmNewGame)}
        onCancel={() => { if (!_isInputDisabled()) setModalDialogName(null); }}
      />
    </>
  );
}

export default TitleScreen;