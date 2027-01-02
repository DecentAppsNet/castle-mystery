import { useEffect, useLayoutEffect, useRef, useState } from "react";

import styles from './TitleScreen.module.css';
import { init } from "./interactions/initialization";
import { getTitleMenuItems, onCommunity, onConfirmNewGame, onContinue, onNewGame } from "./interactions/menu";
import Canvas from "@/components/canvas/Canvas";
import Point from "@/game/types/Point";
import { drawTitleScene, findTitleMenuIndex, resetTitleScene } from "./titleDrawUtil";
import ConfirmNewGameDialog from "./dialogs/ConfirmNewGameDialog";
import type TitleInitResult from './types/TitleInitResult';
import AboutDialog from "./dialogs/AboutDialog";
import SettingsDialog from "@/settings/dialogs/SettingsDialog";
import { assertNonNullable } from "decent-portal";

type Props = {
  inputDisabled:boolean,
  allowLevelOverride:boolean,
  onChangeScreen:(screenId:string, levelUrl?:string) => void,
  onInitComplete:() => void
}

function TitleScreen({inputDisabled, allowLevelOverride, onChangeScreen, onInitComplete}:Props) {
  const initResultRef = useRef<TitleInitResult|null>(null);
  const versionLabelRef = useRef<string|null>(null);
  const pointerClient = useRef<Point|null>(null);
  const selectedMenuIndex = useRef(0);
  const newGamePendingRef = useRef(false);
  const [newGamePending, setNewGamePending] = useState(false);
  const [modalDialogName, setModalDialogName] = useState<string|null>(null);

  function _isInputDisabled():boolean {
    return inputDisabled || newGamePendingRef.current;
  }

  function _getMenuItems() {
    return getTitleMenuItems(initResultRef.current?.isBookSaveStateAvailable ?? false);
  }

  async function _runNewGame(action:() => Promise<void>):Promise<void> {
    if (_isInputDisabled()) return;
    newGamePendingRef.current = true;
    setNewGamePending(true);
    try {
      await action();
    } catch (error) {
      console.error('Unable to start a new game.', error);
    } finally {
      newGamePendingRef.current = false;
      setNewGamePending(false);
    }
  }

  function _activateMenuItem(index:number):void {
    const result = initResultRef.current;
    if (!result || _isInputDisabled() || modalDialogName !== null) return;
    const item = _getMenuItems()[index];
    assertNonNullable(item);
    switch(item.id) {
      case 'continue':
        onContinue(setModalDialogName, onChangeScreen);
      return;

      case 'newGame':
        _runNewGame(() => onNewGame(result.shouldConfirmNewGame, setModalDialogName, onChangeScreen));
      return;

      case 'about':
        setModalDialogName(AboutDialog.name);
      return;
      
      case 'community':
        onCommunity();
      return;

      case 'settings':
        setModalDialogName(SettingsDialog.name);
      return;
    }
  }

  useEffect(() => {
    let active = true;
    const onVersionLabel = (label:string|null):void => {
      if (active) versionLabelRef.current = label;
    };
    init(onVersionLabel, allowLevelOverride).then(loaded => {
      if ('levelUrl' in loaded) {
        if (active) onChangeScreen('game', loaded.levelUrl);
        return;
      }
      if (!active) {
        loaded.imageSet.removeUnrequiredImages(new Set());
        return;
      }
      initResultRef.current = loaded;
      onInitComplete();
    }).catch(error => {
      if (!active) return;
      console.error('Unable to prepare title artwork.', error);
      onInitComplete();
    });
    return () => {
      active = false;
      resetTitleScene();
      initResultRef.current?.imageSet.removeUnrequiredImages(new Set());
      initResultRef.current = null;
      versionLabelRef.current = null;
    };
  }, [allowLevelOverride, onChangeScreen, onInitComplete]);

  // Update the window listener in the same commit as inert, before stale input state can accept a key.
  useLayoutEffect(() => {
    function onKeyDown(event:KeyboardEvent) {
      if (_isInputDisabled() || modalDialogName !== null) return;
      if (!initResultRef.current || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        const step = event.key === 'ArrowUp' ? -1 : 1;
        const count = _getMenuItems().length;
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
            drawTitleScene(context, initResultRef.current?.imageSet ?? null, timestamp, pointerClient.current,
              _getMenuItems(), selectedMenuIndex.current, versionLabelRef.current)}
        />
      </div>
      <ConfirmNewGameDialog 
        isOpen={modalDialogName === ConfirmNewGameDialog.name}
        onConfirm={() => void _runNewGame(() => onConfirmNewGame(setModalDialogName, onChangeScreen))}
        onCancel={() => { setModalDialogName(null); }}
      />
      <AboutDialog
        isOpen={modalDialogName === AboutDialog.name} 
        onOkay={() => { setModalDialogName(null); }}
      />
      {modalDialogName === SettingsDialog.name && (
        <SettingsDialog
          isOpen
          initialGroupId="gameplay"
          onClose={() => { setModalDialogName(null); }}
        />
      )}
    </>
  );
}

export default TitleScreen;