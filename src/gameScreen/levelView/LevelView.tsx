import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { assertNonNullable } from 'decent-portal';

import Canvas from '@/components/canvas/Canvas';
import { mouseDown, mouseMove, mouseUp, mouseWheel, playPause } from '@/game/playerEventUtil';
import { canvasToGamePosition } from '@/game/drawing/drawUtil';
import { calcBottomControlGeometry, findOverlayControlAtPoint } from '@/game/drawing/overlay';
import { isPositionInRect } from '@/game/rectUtil';
import OverlayControlId from '@/game/drawing/overlay/types/OverlayControlId';
import { pauseGameState, updateAndDraw } from '@/game/gameUtil';
import { cancelCanvasScrub } from '@/game/gameStateUpdateUtil';
import styles from './LevelView.module.css';
import GameState from '@/game/types/GameState';
import type Point from '@/game/types/Point';
import { drawCurtainOverlay, isCurtainVisible } from './curtains';
import { announceInitialClosedFrame, clearLevelView, prepareLevelViewCache, prepareLevelViewFrame } from './levelViewFrameUtil';
import type LevelViewFrameState from './types/LevelViewFrameState';
import type InitialClosedFrameHandoff from './types/InitialClosedFrameHandoff';
import type LevelViewHandle from './types/LevelViewHandle';
import { announceCurtainClosed, cancelCurtainClose, requestCurtainClose } from './levelViewCloseUtil';
import { drawBook, showBook, hideBook, findBookNoteClick, onBookMouseDown, onBookMouseUp, onBookMouseOver, onBookMouseLeave, onBookMouseWheel, endBookPieceDrag } from '@/book';
import BookState from '@/book/types/BookState';
import Piece from '@/book/types/Piece';
import { findMetaTimeNow } from '@/game/metaTimeUtil';
import { getPlayerSettings } from '@/settings';
import { updateAndDrawFps } from '@/developer/fpsUtil';
import AddPageNoteDialog from './dialogs/AddPageNoteDialog';
import { createPageNoteActions } from './dialogs/pageNoteActions';
import { toggleCanvasPlayback } from '../interactions/gameplay';

type NoteAction = { book:BookState; piece:Piece; isNew:boolean };
type NotePress = NoteAction & { clientX:number; clientY:number };

function _scrubFraction(canvasX:number, grooveStartX:number, grooveEndX:number):number {
  return grooveStartX === grooveEndX ? 0 : (canvasX - grooveStartX) / (grooveEndX - grooveStartX);
}

function _isClickDistance(press:NotePress, clientX:number, clientY:number):boolean {
  return Math.hypot(clientX - press.clientX, clientY - press.clientY) <= 4;
}

type Props = {
  ref?:Ref<LevelViewHandle>, // Enables imperative calls.
  gameState:GameState|null, // Pass to initialize game state, e.g. load a new level. It will be updated in game loop after that.
  bookState:BookState|null,
  onStorageError:(error:unknown) => void,
  onBookImmediateSave:() => void,
  onBookInteractionCommitted:() => void,
  loadedLevelUrl:string|null,
  isGameDisabled:() => boolean,
  isInputDisabled:() => boolean,
  onReturnToTitle:() => Promise<void>,
  onChapterLevelSelected:(levelUrl:string) => void,
  beforeWorldFrame:(gameState:GameState) => void,
  onStateChanged:(gameState:GameState) => void,
  onInitialClosedFrame:() => void,
  onOpeningStarted:(preparedGameState:GameState) => void, // preparedGameState is expected to have its room shell cache populated.
  hasLoadingFailed:boolean
}

/**
 * LevelView owns curtain progression; GameScreen owns loading and supplies replacement data.
 * - Startup: the first draw establishes closed curtains. After a closed draw and a later
 *   animation-frame draw, onInitialClosedFrame permits GameScreen to begin initialization.
 * - Closing: the parent's close() request starts closing and marks awaitingReplacement.
 *   The old scene keeps updating through curtain movement and lower-edge settling.
 * - Closed: settling completion stops scene updates and starts the minimum closed hold.
 *   After a settled closed draw and a later animation-frame draw, close() resolves so
 *   GameScreen can load the next level. Retained old data cannot reopen the curtain.
 * - Opening: begins only after replacement acceptance, current-size cache preparation,
 *   and the closed hold are complete, with no loading failure. onOpeningStarted fires
 *   once at this boundary; the new scene updates behind the opening curtain.
 * - Open: opening animation completion hides the overlay; normal scene updates continue.
 *
 * The gameState effect accepts a changed object and clears awaitingReplacement. Until
 * that effect runs, draw callbacks with a different prop identity cannot use the scene.
 * Acceptance alone does not establish cache readiness or permission to open.
 * Failure keeps curtains closed; unmount cancels a pending close without starting loading.
 * Canvas owns scheduling; elapsed-time progression resumes on drawing after a hidden tab.
 */
function LevelView({ref, gameState, bookState, onStorageError, onBookImmediateSave, onBookInteractionCommitted, loadedLevelUrl, isGameDisabled, isInputDisabled, onReturnToTitle, onChapterLevelSelected,
    beforeWorldFrame, onStateChanged, onInitialClosedFrame, onOpeningStarted, hasLoadingFailed}:Props) {
  const acceptedGameStateRef = useRef<GameState|null>(gameState); // Game state instance that is ready for drawing use.
  const frameStateRef = useRef<LevelViewFrameState>({ transition:null, preparedCache:null,
    closeRequest:null, awaitingReplacement:false });
  const startupHandoffRef = useRef<InitialClosedFrameHandoff>({ drawnAt:null, hasAnnounced:false });
  const pointerClientPositionRef = useRef<readonly [number, number]|null>(null);
  const mouseButtonsRef = useRef(0);
  const cancelScrubTrackingRef = useRef<(() => void)|null>(null);
  const suppressScrubClickRef = useRef(false);
  const cancelBookDragRef = useRef<(() => void)|null>(null);
  const draggedBookRef = useRef<BookState|null>(null);
  const finishBookHideRef = useRef<((completed:boolean) => void)|null>(null);
  const [noteAction, setNoteAction] = useState<NoteAction|null>(null);
  const notePressRef = useRef<NotePress|null>(null);
  const overlayPressRef = useRef<OverlayControlId|null>(null);

  function _isInputDisabled():boolean {
    return noteAction !== null || isInputDisabled() || !acceptedGameStateRef.current
      || (bookState?.isVisible === true && (bookState.animationKind !== null || bookState.claimState !== null));
  }

  function _cancelInvalidBookDrag() {
    const draggedBookState = draggedBookRef.current;
    if (draggedBookState === null) return;
    if (draggedBookState !== bookState || !gameState || gameState !== acceptedGameStateRef.current
      || draggedBookState.pieceDragState === null || !draggedBookState.isVisible || draggedBookState.animationKind !== null
      || isInputDisabled()) cancelBookDragRef.current?.();
  }

  useLayoutEffect(_cancelInvalidBookDrag);
  useLayoutEffect(() => () => cancelBookDragRef.current?.(), []);
  useLayoutEffect(() => () => {
    cancelScrubTrackingRef.current?.();
    if (gameState) cancelCanvasScrub(gameState);
  }, [gameState]);

  async function close(hideBookFirst:boolean = false):Promise<boolean> {
    if (hideBookFirst && bookState?.isVisible) {
      const completed = await new Promise<boolean>(resolve => {
        finishBookHideRef.current = resolve;
        hideBook(findMetaTimeNow(), bookState, (_metaTime, isAborted) => {
          finishBookHideRef.current = null;
          resolve(!isAborted);
        });
      });
      if (!completed) return false;
    }
    return requestCurtainClose(frameStateRef.current, performance.now());
  }

  function handleBookShortcut(action:'toggle'|'hide'):boolean {
    if (noteAction !== null) return true;
    if (!bookState || (action === 'hide' && !bookState.isVisible)) return false;
    if (_isInputDisabled() || cancelBookDragRef.current || cancelScrubTrackingRef.current) return true;
    if (!bookState.isVisible) showBook(findMetaTimeNow(), bookState);
    else if (bookState.layout) hideBook(findMetaTimeNow(), bookState);
    return true;
  }

  useImperativeHandle(ref, () => ({ close, handleBookShortcut, isScrubTracking:() => cancelScrubTrackingRef.current !== null }));

  useEffect(() => {
    const state = frameStateRef.current;
    return () => {
      finishBookHideRef.current?.(false);
      finishBookHideRef.current = null;
      cancelCurtainClose(state);
    };
  }, []);
  
  useEffect(() => { 
    if (acceptedGameStateRef.current !== gameState) frameStateRef.current.awaitingReplacement = false;
    acceptedGameStateRef.current = gameState;
  }, [gameState]);

  function _startBookDragTracking(canvas:HTMLCanvasElement, draggedBookState:BookState) {
    const listeners = new AbortController();
    const draggedGameState = acceptedGameStateRef.current;
    function _cancel() {
      listeners.abort();
      endBookPieceDrag(draggedBookState);
      cancelBookDragRef.current = null;
      draggedBookRef.current = null;
    }

    function _onWindowMouse(event:MouseEvent) {
      const isRelease = event.type === 'mouseup';
      if (isRelease && event.button !== 0) return;
      if (draggedBookState.pieceDragState === null || draggedBookRef.current !== draggedBookState
        || !acceptedGameStateRef.current || acceptedGameStateRef.current !== draggedGameState
        || isInputDisabled() || (!isRelease && (event.buttons & 1) === 0)) return _cancel();

      const press = notePressRef.current;
      if (press && _isClickDistance(press, event.clientX, event.clientY)) {
        if (isRelease) {
          _cancel();
          notePressRef.current = null;
          if (event.target !== canvas || press.isNew || _isInputDisabled()) return;
          const rect = canvas.getBoundingClientRect();
          const hit = findBookNoteClick(draggedBookState, (event.clientX - rect.left) * canvas.width / rect.width,
            (event.clientY - rect.top) * canvas.height / rect.height);
          if (hit?.piece === press.piece) setNoteAction(press);
        }
        return;
      }
      notePressRef.current = null;

      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return _cancel();
      const canvasX = (event.clientX - rect.left) * canvas.width / rect.width;
      const canvasY = (event.clientY - rect.top) * canvas.height / rect.height;
      if (isRelease) {
        onBookMouseUp(canvasX, canvasY, findMetaTimeNow(), draggedBookState, onBookInteractionCommitted);
        _cancel();
      } else {
        onBookMouseOver(canvasX, canvasY, findMetaTimeNow(), draggedBookState);
        if (draggedBookState.pieceDragState === null) _cancel();
      }
    }

    cancelBookDragRef.current = _cancel;
    draggedBookRef.current = draggedBookState;
    window.addEventListener('mousemove', _onWindowMouse, { signal:listeners.signal });
    window.addEventListener('mouseup', _onWindowMouse, { signal:listeners.signal });
    window.addEventListener('blur', _cancel, { signal:listeners.signal });
    window.addEventListener('resize', _cancel, { signal:listeners.signal });
  }

  function _startScrubTracking(canvas:HTMLCanvasElement, trackedState:GameState) {
    const listeners = new AbortController();
    const options = { capture:true, signal:listeners.signal };

    function _stop() {
      listeners.abort();
      cancelScrubTrackingRef.current = null;
    }

    function _cancel() {
      _stop();
      pointerClientPositionRef.current = null;
      cancelCanvasScrub(trackedState);
    }

    window.addEventListener('mousemove', event => {
      if ((event.buttons & 1) === 0) return _cancel();
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) return _cancel();
      const { grooveStartX, grooveEndX } = calcBottomControlGeometry(canvas.width, canvas.height);
      mouseMove(0, 0, _scrubFraction((event.clientX - rect.left) * canvas.width / rect.width, grooveStartX, grooveEndX), true);
    }, options);
    window.addEventListener('mouseup', event => {
      if (event.button !== 0) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const inside = event.target === canvas && x >= 0 && x < rect.width && y >= 0 && y < rect.height;
      pointerClientPositionRef.current = inside ? [event.clientX, event.clientY] : null;
      suppressScrubClickRef.current = true;
      if (inside) mouseUp(...canvasToGamePosition(Math.round(x * canvas.width / rect.width),
        Math.round(y * canvas.height / rect.height), trackedState.scalingFactors), false, isPositionInRect(x * canvas.width / rect.width, y * canvas.height / rect.height, calcBottomControlGeometry(canvas.width, canvas.height).sliderRect));
      else mouseUp(0, 0, true);
      _stop();
    }, options);
    window.addEventListener('blur', _cancel, options);
    window.addEventListener('pointercancel', event => { if (event.pointerType === 'mouse') _cancel(); }, options);
    cancelScrubTrackingRef.current = _cancel;
  }

  function _findCanvasPointer(canvas:HTMLCanvasElement):Point|null {
    const pointer = pointerClientPositionRef.current;
    if (!pointer || _isInputDisabled() || bookState?.isVisible) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return [(pointer[0] - rect.left) * canvas.width / rect.width,
      (pointer[1] - rect.top) * canvas.height / rect.height];
  }

  function _updateAndDrawScene(currentGameState:GameState, context:CanvasRenderingContext2D) {
    if (!isGameDisabled()) beforeWorldFrame(currentGameState);
    const { canvas } = context;
    const pointer = _findCanvasPointer(canvas);
    const sliderHovered = pointer !== null && isPositionInRect(...pointer, calcBottomControlGeometry(canvas.width, canvas.height).sliderRect);
    const pointedControl = sliderHovered ? 'timeSlider' : pointer && findOverlayControlAtPoint(...pointer);
    updateAndDraw(currentGameState, context, onStateChanged, sliderHovered, pointedControl ? null : pointer,
      mouseButtonsRef.current ? null : pointer);
    if (pointedControl && (pointedControl === 'timeSlider' || !cancelScrubTrackingRef.current)) {
      context.canvas.style.cursor = 'pointer';
    }
  }

  function _onDraw(context:CanvasRenderingContext2D, animationFrameTimestamp:number|null) {
    const frameStartMetaTime = findMetaTimeNow();
    _cancelInvalidBookDrag();
    const state = frameStateRef.current;
    const startupHandoff = startupHandoffRef.current;
    const currentGameState = acceptedGameStateRef.current === gameState ? gameState : null;
    const { width, height } = context.canvas;
    const previousPhase = state.transition?.phase;
    const frame = prepareLevelViewFrame(state, currentGameState, width, height, hasLoadingFailed, performance.now());

    if (previousPhase !== 'opening' && state.transition?.phase === 'opening' && currentGameState) {
      onOpeningStarted(currentGameState);
    }

    if (frame.canRenderScene && currentGameState) {
      _updateAndDrawScene(currentGameState, context);
    } else {
      acceptedGameStateRef.current?.renderedCharacterPartsById.clear();
      clearLevelView(context);
    }
    if (isCurtainVisible(frame)) drawCurtainOverlay(context, frame, hasLoadingFailed);
    if (bookState && (!frame.canRenderScene || !bookState.isVisible || _isInputDisabled())) onBookMouseLeave(bookState);
    if (frame.canRenderScene && currentGameState && bookState?.isVisible) {
      drawBook(bookState, findMetaTimeNow(), currentGameState.imageSet, context, onStorageError, loadedLevelUrl, onBookImmediateSave);
    }
    _cancelInvalidBookDrag();
    if (frame.canRenderScene && currentGameState && getPlayerSettings().drawFpsCounter) {
      updateAndDrawFps(frameStartMetaTime, findMetaTimeNow(), context);
    }

    if (state.transition?.phase === 'closed' && animationFrameTimestamp !== null) {
      if (state.closeRequest) announceCurtainClosed(state, animationFrameTimestamp);
      if (!startupHandoff.hasAnnounced) announceInitialClosedFrame(startupHandoff, animationFrameTimestamp, onInitialClosedFrame);
    }
  }

  return <div className={styles.container} onMouseOut={(event) => {
    if (event.target instanceof HTMLCanvasElement) pointerClientPositionRef.current = null;
  }} onMouseLeave={() => {
    pointerClientPositionRef.current = null;
    notePressRef.current = null;
    overlayPressRef.current = null;
    if (bookState) onBookMouseLeave(bookState);
  }}>
    <Canvas 
      isAnimated={true} 
      onDraw={_onDraw}
      onDrawLoopStart={(destWidth, destHeight) => {
        prepareLevelViewCache(frameStateRef.current, gameState, destWidth, destHeight);
      }}
      onPageViewingChange={(isViewingPage) => {
        if (!isViewingPage) {
          pointerClientPositionRef.current = null;
          cancelScrubTrackingRef.current?.();
          cancelBookDragRef.current?.();
          notePressRef.current = null;
          overlayPressRef.current = null;
          if (bookState) onBookMouseLeave(bookState);
        }
        const currentGameState = acceptedGameStateRef.current;
        if (isViewingPage || !currentGameState) return;
        pauseGameState(currentGameState, onStateChanged);
        playPause(false);
      }}
      onMouseDown={(e) => {
        mouseButtonsRef.current = e.buttons;
        suppressScrubClickRef.current = false;
        notePressRef.current = null;
        overlayPressRef.current = null;
        if (cancelBookDragRef.current) return;
        if (_isInputDisabled() || cancelScrubTrackingRef.current) return;
        const rect = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect();
        const canvasX = (e.clientX - rect.left) * e.currentTarget.width / rect.width;
        const canvasY = (e.clientY - rect.top) * e.currentTarget.height / rect.height;
        if (bookState?.isVisible) {
          const hit = e.button === 0 ? findBookNoteClick(bookState, canvasX, canvasY) : null;
          if (hit) notePressRef.current = { ...hit, book:bookState, clientX:e.clientX, clientY:e.clientY };
          if (onBookMouseDown(canvasX, canvasY, findMetaTimeNow(), bookState, e.button === 0, onChapterLevelSelected,
            loadedLevelUrl, onBookInteractionCommitted)) {
            e.preventDefault();
            _startBookDragTracking(e.currentTarget, bookState);
          }
          return;
        }
        assertNonNullable(acceptedGameStateRef.current);
        const { sliderRect, grooveStartX, grooveEndX } = calcBottomControlGeometry(e.currentTarget.width, e.currentTarget.height);
        if (isPositionInRect(canvasX, canvasY, sliderRect)) {
          if (e.button === 0) {
            _startScrubTracking(e.currentTarget, acceptedGameStateRef.current);
            mouseDown(0, 0, _scrubFraction(canvasX, grooveStartX, grooveEndX));
          }
          return;
        }
        const overlayControl = findOverlayControlAtPoint(canvasX, canvasY);
        if (overlayControl === 'gear' || overlayControl === 'playPause') {
          if (e.button === 0) overlayPressRef.current = overlayControl;
          return;
        }
        if (overlayControl === 'book') {
          if (bookState) showBook(findMetaTimeNow(), bookState);
          return;
        }
        mouseDown(...canvasToGamePosition(Math.round(canvasX), Math.round(canvasY), acceptedGameStateRef.current.scalingFactors));
      }}
      onClick={(e) => {
        if (e.detail > 0 && suppressScrubClickRef.current) {
          suppressScrubClickRef.current = false;
          return;
        }
        const press = notePressRef.current;
        notePressRef.current = null;
        const overlayPress = overlayPressRef.current;
        overlayPressRef.current = null;
        if (_isInputDisabled() || cancelScrubTrackingRef.current) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const canvasX = (e.clientX - rect.left) * e.currentTarget.width / rect.width;
        const canvasY = (e.clientY - rect.top) * e.currentTarget.height / rect.height;
        const currentGameState = acceptedGameStateRef.current;
        if (overlayPress && !bookState?.isVisible && currentGameState
          && findOverlayControlAtPoint(canvasX, canvasY) === overlayPress) {
          if (overlayPress === 'gear') void onReturnToTitle();
          else if (e.button === 0) toggleCanvasPlayback(currentGameState);
          return;
        }
        if (!press?.isNew || press.book !== bookState || !_isClickDistance(press, e.clientX, e.clientY)) return;
        const hit = findBookNoteClick(press.book, canvasX, canvasY);
        if (hit?.isNew && hit.piece.pageI === press.piece.pageI) setNoteAction(press);
      }}
      onMouseUp={(e) => {
        mouseButtonsRef.current = e.buttons;
        if (cancelBookDragRef.current) return;
        if (_isInputDisabled()) return;
        const currentGameState = acceptedGameStateRef.current;
        if (!currentGameState || !bookState?.isVisible) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const canvasX = (e.clientX - rect.left) * e.currentTarget.width / rect.width;
        const canvasY = (e.clientY - rect.top) * e.currentTarget.height / rect.height;
        onBookMouseUp(canvasX, canvasY, findMetaTimeNow(), bookState, onBookInteractionCommitted);
      }}
      onMouseMove={(e) => {
        mouseButtonsRef.current = e.buttons;
        pointerClientPositionRef.current = [e.clientX, e.clientY];
        if (cancelBookDragRef.current || cancelScrubTrackingRef.current) return;
        if (notePressRef.current && !_isClickDistance(notePressRef.current, e.clientX, e.clientY)) notePressRef.current = null;
        if (_isInputDisabled()) return;
        const rect = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect();
        const canvasX = (e.clientX - rect.left) * e.currentTarget.width / rect.width;
        const canvasY = (e.clientY - rect.top) * e.currentTarget.height / rect.height;
        if (bookState?.isVisible) {
          onBookMouseOver(canvasX, canvasY, findMetaTimeNow(), bookState);
          return;
        }
        assertNonNullable(acceptedGameStateRef.current);
        const { sliderRect } = calcBottomControlGeometry(e.currentTarget.width, e.currentTarget.height);
        if (isPositionInRect(canvasX, canvasY, sliderRect)) return;
        const [gameX, gameY] = canvasToGamePosition(Math.round(canvasX), Math.round(canvasY),
          acceptedGameStateRef.current.scalingFactors);
        mouseMove(gameX, gameY);
      }}
      onWheel={(e) => {
        if (_isInputDisabled()) return;
        e.preventDefault();
        if (cancelScrubTrackingRef.current) return;
        if (acceptedGameStateRef.current && bookState?.isVisible) {
          onBookMouseWheel(e.deltaY, findMetaTimeNow(), bookState);
          return;
        }
        mouseWheel(e.deltaY);
      }}
    />
    {noteAction && <AddPageNoteDialog isOpen={true}
      existingText={noteAction.isNew ? undefined : noteAction.piece.text}
      {...createPageNoteActions(noteAction.book, noteAction.piece, noteAction.isNew,
        () => setNoteAction(null), onBookImmediateSave)} />}
  </div>;
}

export default LevelView;