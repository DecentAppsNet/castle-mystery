/* This module groups top-level game state orchestration, coordinating input events, simulation updates, drawing, and outward callbacks.
  If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

import GameState from "./types/GameState";
import Point from "./types/Point";
import Room from "./types/Room";
import { popPlayerEvents } from "./playerEventUtil";
import Level from "@/levelLoading/types/Level";
import { ZERO_SCALING_FACTORS } from "./drawing/drawUtil";
import { calcCanvasAspectRatio, createCamera } from "./cameraUtil";
import { COLOR_BLACK } from "./drawing/drawColorConstants";
import { drawGameState, updateScalingFactorsAsNeeded } from "./drawing/gameStateDrawUtil";
import { CanvasTimeSlider, initializeDiscoveryCounterAnimations, prepareCanvasTimeSlider } from "./drawing/overlay";
import { ImageSet } from "@/imageLoading";
import { createItemsById, duplicateCharacterUsingItemIndex, duplicateItemsById, duplicateRoomUsingItemIndex } from "./itemUtil";
import { calcRenderedRoomsBoundingRect } from "./roomRoofUtil";
import { createEmptyRoomShellCache } from "./types/RoomShellCache";
import { createInitialTimelineSnapshot } from "./timeline";
import { findMetaTimeNow } from "./metaTimeUtil";
import { createRevealedSkinLinkages } from "./skinLinkageUtil";
import Timeline from "./types/Timeline";
import { findCharacterKeyframeForTime } from "./timeline/retrievalUtil";
import Effect from "./effects/types/Effect";
import { updateGameState } from "./gameStateUpdateUtil";
import { updateHoverDiscoveries } from "./discoveriesUtil";
export { pauseGameState } from "./gameStateUpdateUtil";

type GameStateLevelInputs = Pick<Level, 'activeCharacterId' | 'backgroundImageUrl' | 'characters' |
  'discoveryConfig' | 'groundFloorY' | 'initialTime' | 'itemsById' | 'rooms' | 'timeline'>;

function _setActiveRoomDiscovered(gameState:GameState) {
  gameState.discoveryState.discoveredRoomIds.add(gameState.timelineSnapshot.activeRoom.id);
}

function _findActiveVisibleRoom(gameState:GameState):Room|null {
  const activeRoom = gameState.timelineSnapshot.activeRoom;
  if (!gameState.isLevelComplete && gameState.discoveryState.obscuredRoomIds.has(activeRoom.id)) return null;
  return activeRoom;
}

function _fillCanvasBlack(context:CanvasRenderingContext2D) {
  context.fillStyle = COLOR_BLACK;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
}

function _drawBackgroundImageToCanvas(backgroundImage:ImageBitmap, context:CanvasRenderingContext2D) {
  if (backgroundImage.width <= 0 || backgroundImage.height <= 0) {
    _fillCanvasBlack(context);
    return;
  }

  const drawHeight = context.canvas.height;
  const drawWidth = backgroundImage.width * (drawHeight / backgroundImage.height);
  const centerX = (context.canvas.width - drawWidth) / 2;

  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  for (let drawX = centerX; drawX < context.canvas.width; drawX += drawWidth) {
    context.drawImage(backgroundImage, drawX, 0, drawWidth, drawHeight);
  }
  for (let drawX = centerX - drawWidth; drawX + drawWidth > 0; drawX -= drawWidth) {
    context.drawImage(backgroundImage, drawX, 0, drawWidth, drawHeight);
  }
}

function _drawBackground(gameState:GameState, context:CanvasRenderingContext2D) {
  const backgroundUrl = gameState.timelineSnapshot.backgroundImageUrl ?? gameState.backgroundImageUrl;
  const backgroundImage = backgroundUrl ? gameState.imageSet.findImage(backgroundUrl)?.image : null;
  if (!backgroundImage) {
    _fillCanvasBlack(context);
    return;
  }

  _drawBackgroundImageToCanvas(backgroundImage, context);
}

function _findCharacterSkinIdAtTime(timeline:Timeline, time:number, characterId:string):string {
  const characterI = timeline.characterIdToI[characterId];
  const characterKeyframe = findCharacterKeyframeForTime(timeline.keyframes, characterI, time);
  return characterKeyframe.skinId;
}

export function updateAndDraw(gameState:GameState|null, context:CanvasRenderingContext2D,
  onStateChanged?:(gameState:GameState) => void, isSliderHovered = false, canvasPointer:Point|null = null,
  overlayPointer:Point|null = canvasPointer) {
  
  if (!gameState) {
    context.canvas.style.cursor = "default";
    return;
  }

  const metaTime = findMetaTimeNow();
  initializeDiscoveryCounterAnimations(gameState);

  if (gameState.scalingFactors.destWidth !== context.canvas.width
    || gameState.scalingFactors.destHeight !== context.canvas.height) {
    gameState.renderedCharacterPartsById.clear();
  }
  updateGameState(gameState, popPlayerEvents(), metaTime, calcCanvasAspectRatio(context), undefined, isSliderHovered);
  _drawBackground(gameState, context);
  const activeVisibleRoom = _findActiveVisibleRoom(gameState);
  context.canvas.style.cursor = activeVisibleRoom && gameState.hoveredCharacterId && gameState.hoveredCharacterId !== gameState.activeCharacterId
    ? "pointer"
    : gameState.hoveredRoomId ? "pointer" : "default";

  updateScalingFactorsAsNeeded(gameState, context);
  const { item, character } = drawGameState(gameState, context, metaTime, canvasPointer, overlayPointer);
  updateHoverDiscoveries(gameState, metaTime, item, character);
  onStateChanged?.(gameState);
}

export function createGameState(level:GameStateLevelInputs, imageSet:ImageSet = new ImageSet()):GameState {
  const baseItemsById = createItemsById(level.rooms, level.characters, duplicateItemsById(level.itemsById));
  const baseCharacters = level.characters.map(character => duplicateCharacterUsingItemIndex(character, baseItemsById));
  const baseRooms = level.rooms.map(room => duplicateRoomUsingItemIndex(room, baseItemsById));
  const obscuredRoomIds = new Set(level.discoveryConfig.initiallyObscuredRoomIds);
  const activeSkinIdAtSelection = _findCharacterSkinIdAtTime(level.timeline, level.initialTime, level.activeCharacterId);
  const gameState:GameState = {
    activeCharacterId:level.activeCharacterId,
    activeSkinIdAtSelection,
    backgroundImageUrl:level.backgroundImageUrl,
    baseCharacters,
    baseItemsById,
    baseRooms,
    camera:createCamera(calcRenderedRoomsBoundingRect(level.rooms, level.groundFloorY)),
    canvasTimeSlider:new CanvasTimeSlider(),
    characterMetaTimeEffectsByCharacterId:new Map<string, Effect[]>(),
    discoveryState:{
      discoveredSkinIds:new Set<string>(),
      discoveredItemIds:new Set<string>(),
      discoveredRoomIds:new Set<string>(),
      titleKnownCharacterIds:new Set(level.discoveryConfig.initiallyKnownTitleCharacterIds),
      obscuredRoomIds,
      discoverableCharacterCount:level.discoveryConfig.discoverableCharacterCount,
      discoverableItemCount:level.discoveryConfig.discoverableItemCount,
      discoverableRoomCount:level.discoveryConfig.discoverableRoomCount,
      revealedSkinLinkages:createRevealedSkinLinkages(level.timeline.keyframes, baseRooms, obscuredRoomIds)
    },
    groundFloorY:level.groundFloorY,
    hoveredCharacterId:null,
    hoveredExitKey:null,
    hoveredItemId:null,
    hoveredRoomId:null,
    imageSet,
    initiallyObscuredRoomIds:level.discoveryConfig.initiallyObscuredRoomIds,
    isLevelComplete:false,
    isPlaying:false,
    metaTimeEffects:[],
    metaTimeToGameTimeOffset:0,
    renderedCharacterPartsById:new Map(),
    roomShellCacheByRoomId:createEmptyRoomShellCache(),
    roomShellCacheKey:'',
    roomTitleWrapsByRoomId:new Map<string, string[]>(),
    roomTitleWrapScalingFactors:ZERO_SCALING_FACTORS,
    scalingFactors:ZERO_SCALING_FACTORS,
    time:level.initialTime,
    timeline:level.timeline, // Timeline is a large, immutable data structure - no harm in sharing instance.
    timelineSnapshot:createInitialTimelineSnapshot(baseCharacters, baseRooms, level.timeline,
      level.activeCharacterId, level.initialTime, obscuredRoomIds),
    viewedItemIds:new Set<string>(),
  }
  _setActiveRoomDiscovered(gameState);
  prepareCanvasTimeSlider(gameState);
  return gameState;
}