/* This file creates and edits partial and resolved timeline keyframes.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assert, assertNonNullable } from "decent-portal";

import TimelineKeyframe, { areTimelineKeyframesEqual, duplicateTimelineKeyframe } from "@/game/types/TimelineKeyframe";
import EditableTimelineKeyframe from "./types/EditableTimelineKeyframe";
import CharacterKeyframe, { CHARACTER_KEYFRAME_KEYS } from "@/game/types/CharacterKeyframe";
import { carryPositionJumps, createCharacterKeyframeAtTime, findInterpolatedCharacterPosition,
  isCharacterPositionJump, recordCharacterPositionJump } from "@/game/timeline";
import RoomKeyframe, { ROOM_KEYFRAME_KEYS } from "@/game/types/RoomKeyframe";
import Character from "@/game/types/Character";
import Room from "@/game/types/Room";
import Item, { duplicateItem } from "@/game/types/Item";
import Position, { duplicatePosition } from "@/game/types/Position";
import EditableTimeline, { createDefaultEditableTimeline } from "./types/EditableTimeline";
import Effect from "@/game/effects/types/Effect";
import { findCharacterKeyframeForTime } from "@/game/timeline/retrievalUtil";
import { duplicateRoomExit } from "@/game/types/RoomExit";

const DEFAULT_SCENE_STATE = { fadeOutAmount:0, intertitle:null, backgroundImageUrl:null };

function _findInsertAfterI(time:number, keyframes:TimelineKeyframe[]):number {
  assert(keyframes.length > 0);
  assert(keyframes[0].time <= time, 'Existing first keyframe expected to be the earliest.');
  for(let i = 0; i < keyframes.length; ++i) {
    if (keyframes[i].time > time) return i - 1;
  }
  return keyframes.length - 1;
}

function _findNextKeyframeWithDefinedCharacterPosition(keyframes:readonly EditableTimelineKeyframe[], 
    fromKeyframeI:number, characterI:number):EditableTimelineKeyframe|null {
  for(let keyframeI = fromKeyframeI; keyframeI < keyframes.length; ++keyframeI) {
    const keyframe = keyframes[keyframeI];
    if (keyframe.characters[characterI].position !== undefined) return keyframe;
  } 
  return null;
}

function _removeCompletedEffects(keyframe:TimelineKeyframe) {
  for(let i = 0; i < keyframe.characters.length; ++i) {
    keyframe.characters[i].effects = keyframe.characters[i].effects.filter(ec => ec.endTime > keyframe.time); 
  }
}

function _combineEffects(toCharacterKeyframe:Partial<CharacterKeyframe>, effects:Effect[]):Effect[] {
  const toEffects:Effect[] = toCharacterKeyframe.effects ?? [];
  return [...toEffects, ...effects];
}

function _generateNextKeyframe(previousKeyframe:Readonly<TimelineKeyframe>, 
    keyframes:readonly EditableTimelineKeyframe[], keyframeI:number, resolved:readonly TimelineKeyframe[]):TimelineKeyframe {
  const keyframe = keyframes[keyframeI];
  const nextKeyframe = Object.assign(duplicateTimelineKeyframe(previousKeyframe, false), DEFAULT_SCENE_STATE);
  nextKeyframe.time = keyframe.time;
  _removeCompletedEffects(nextKeyframe);
  for(let characterI = 0; characterI < nextKeyframe.characters.length; ++characterI) {
    const characterKeyframe:any = keyframe.characters[characterI];
    CHARACTER_KEYFRAME_KEYS.forEach(key => {
      const keyValue = characterKeyframe[key];
      if (keyValue !== undefined) {
        const nextCharacterKeyframe = nextKeyframe.characters[characterI];
        if (key === 'effects') {
          nextCharacterKeyframe.effects = _combineEffects(nextCharacterKeyframe, keyValue);
        } else {
          (nextCharacterKeyframe as any)[key] = keyValue;
        }
        return;
      }
      if (key !== 'position') return;

      const endPositionKeyframe = _findNextKeyframeWithDefinedCharacterPosition(keyframes, keyframeI+1, characterI);
      if (!endPositionKeyframe) return; // No movement between positions for this character.
      // Unrelated keyframes between the anchor and the jump must inherit the held position.
      if (isCharacterPositionJump(resolved, characterI, endPositionKeyframe.time)) return;
      const interpolatedPosition = findInterpolatedCharacterPosition(previousKeyframe, 
        endPositionKeyframe, keyframe.time, characterI);
      (nextKeyframe.characters[characterI] as any)[key] = interpolatedPosition;
    });
  }
  for(let roomI = 0; roomI < nextKeyframe.rooms.length; ++roomI) {
    const roomKeyframe:any = keyframe.rooms[roomI];
    ROOM_KEYFRAME_KEYS.forEach(key => {
      const keyValue = roomKeyframe[key];
      if (keyValue === undefined) return;
      (nextKeyframe.rooms[roomI] as any)[key] = roomKeyframe[key];
    });
  }
  return nextKeyframe;
}

function _findEarliestAffectedKeyframeI(editableKeyframes:readonly EditableTimelineKeyframe[],
    changedKeyframeI:number):number {
  const changedKeyframe = editableKeyframes[changedKeyframeI];
  let earliestAffectedKeyframeI = changedKeyframeI;
  for (let characterI = 0; characterI < changedKeyframe.characters.length; ++characterI) {
    if (changedKeyframe.characters[characterI].position === undefined) continue;
    let previousPositionKeyframeI = 0;
    for (let keyframeI = changedKeyframeI - 1; keyframeI >= 0; --keyframeI) {
      if (editableKeyframes[keyframeI].characters[characterI].position !== undefined) {
        previousPositionKeyframeI = keyframeI;
        break;
      }
    }
    earliestAffectedKeyframeI = Math.min(earliestAffectedKeyframeI, previousPositionKeyframeI + 1);
  }
  return earliestAffectedKeyframeI;
}

function _updateKeyframes(editableKeyframes:readonly EditableTimelineKeyframe[],
    existingKeyframes:readonly TimelineKeyframe[], fromI:number, insertedKeyframeI:number|null = null):TimelineKeyframe[] {
  assert(editableKeyframes.length >= 1);
  assert(fromI >= 0 && fromI < editableKeyframes.length);
  assert(editableKeyframes.length === existingKeyframes.length || insertedKeyframeI !== null);

  // Retain the unchanged resolved prefix and replay from the earliest edited frame.
  const keyframes = existingKeyframes.slice(0, fromI);
  carryPositionJumps(existingKeyframes, keyframes);
  let keyframeI = fromI;
  if (keyframeI === 0) {
    keyframes.push({ ...editableKeyframes[0], ...DEFAULT_SCENE_STATE } as TimelineKeyframe);
    keyframeI = 1;
  }

  // A new frame shifts the following aligned resolved frames by one index.
  for (; keyframeI < editableKeyframes.length; ++keyframeI) {
    const nextKeyframe = _generateNextKeyframe(keyframes.at(-1)!, editableKeyframes, keyframeI, keyframes);
    keyframes.push(nextKeyframe);
    const existingKeyframeI = insertedKeyframeI !== null && keyframeI >= insertedKeyframeI ? keyframeI - 1 : keyframeI;
    const existingKeyframe = existingKeyframes[existingKeyframeI];
    if (insertedKeyframeI !== null && keyframeI >= insertedKeyframeI && existingKeyframe
        && areTimelineKeyframesEqual(nextKeyframe, existingKeyframe)) {
      const reusedKeyframes = [...keyframes, ...existingKeyframes.slice(existingKeyframeI + 1)];
      carryPositionJumps(keyframes, reusedKeyframes);
      return reusedKeyframes;
    }
  }
  return keyframes;
}

function _createCharacterIdToI(characters:readonly Character[]):{[characterId:string]:number} {
  const characterIdToI:{[characterId:string]:number} = {};
  characters.forEach((character, characterI) => {
    characterIdToI[character.id] = characterI;
  });
  return characterIdToI;
}

function _createRoomIdToI(rooms:readonly Room[]):{[roomId:string]:number} {
  const roomIdToI:{[roomId:string]:number} = {};
  rooms.forEach((room, roomI) => {
    roomIdToI[room.id] = roomI;
  });
  return roomIdToI;
}

function _duplicateOptionalItem(item:Readonly<Item>|null):Item|null {
  return item === null ? null : duplicateItem(item);
}

function _createFirstCharacterKeyframe(character:Readonly<Character>):CharacterKeyframe {
  const keyframe:CharacterKeyframe = {
    skinId: character.skinId,
    isVisible: character.isVisible,
    facingDirection: character.facingDirection,
    bodyOrientation: character.bodyOrientation,
    items: [...character.items.map(duplicateItem)],
    leftHandItem: _duplicateOptionalItem(character.leftHandItem),
    rightHandItem: _duplicateOptionalItem(character.rightHandItem),
    position: duplicatePosition(character.position),
    effects: []
  };
  return keyframe;
}

function _createFirstRoomKeyframe(room:Readonly<Room>):RoomKeyframe {
  const keyframe:RoomKeyframe = {
    items:[...room.items.map(duplicateItem)],
    exits:[...room.exits.map(duplicateRoomExit)]
  }
  return keyframe;
}

function _createFirstKeyframe(characters:readonly Character[], rooms:readonly Room[], time:number) {
  const characterKeyframes = characters.map(c => _createFirstCharacterKeyframe(c));
  const roomKeyFrames = rooms.map(r => _createFirstRoomKeyframe(r));
  return { time, characters:characterKeyframes, rooms:roomKeyFrames };
}

function _addCharacterKeyframeToTimelineKeyframe(characterKeyframe:Readonly<Partial<CharacterKeyframe>>, 
    characterI:number, toKeyframe:EditableTimelineKeyframe) {
  const toCharacterKeyframe:Partial<CharacterKeyframe> = toKeyframe.characters[characterI];
  assertNonNullable(toCharacterKeyframe);
  CHARACTER_KEYFRAME_KEYS.forEach(key => {
    const keyValue = (characterKeyframe as any)[key];
    if (keyValue === undefined) return;
    if (key !== 'effects') {
      (toCharacterKeyframe as any)[key] = keyValue;
      return;
    }
    toCharacterKeyframe.effects = _combineEffects(toCharacterKeyframe, keyValue as Effect[]);
  });
}

function _createEditableKeyframeFromCharacterKeyframe(characterKeyframe:Readonly<Partial<CharacterKeyframe>>, 
    characterI:number, time:number, characterCount:number, roomCount:number):EditableTimelineKeyframe {
  const characters:Partial<CharacterKeyframe>[] = [];
  for(let i = 0; i < characterCount; ++i) {
    characters[i] = (i === characterI) ? characterKeyframe : {};
  }
  const rooms:Partial<RoomKeyframe>[] = [];
  for(let i = 0; i < roomCount; ++i) { rooms[i] = {}; }
  const keyframe:EditableTimelineKeyframe = { time, characters, rooms };
  return keyframe;
}

function _addRoomKeyframeToTimelineKeyframe(roomKeyframe:Readonly<Partial<RoomKeyframe>>, roomI:number, 
    toKeyframe:EditableTimelineKeyframe) {
  const toRoomKeyframe:Partial<RoomKeyframe> = toKeyframe.rooms[roomI];
  assertNonNullable(toRoomKeyframe);
  ROOM_KEYFRAME_KEYS.forEach(key => {
    const keyValue = (roomKeyframe as any)[key];
    if (keyValue !== undefined) (toRoomKeyframe as any)[key] = keyValue;
  });
}

function _createEditableKeyframeFromRoomKeyframe(roomKeyframe:Readonly<Partial<CharacterKeyframe>>, roomI:number, 
    time:number, characterCount:number, roomCount:number):EditableTimelineKeyframe {
  const characters:Partial<CharacterKeyframe>[] = [];
  for(let i = 0; i < characterCount; ++i) { characters[i] = {}; }
  const rooms:Partial<RoomKeyframe>[] = [];
  for(let i = 0; i < roomCount; ++i) { 
    rooms[i] = (i === roomI) ? roomKeyframe : {};
  }
  const keyframe:EditableTimelineKeyframe = { time, characters, rooms };
  return keyframe;
}

function _getCharacterAndRoomCount(editableTimeline:Readonly<EditableTimeline>)
    :{characterCount:number, roomCount:number} {
  const firstKeyframe = editableTimeline.keyframes[0];
  assertNonNullable(firstKeyframe);
  return { 
    characterCount:firstKeyframe.characters.length,
    roomCount:firstKeyframe.rooms.length
  };
}

function _insertEditableKeyframeAfter(array:EditableTimelineKeyframe[], insertAfterI:number, insertElement:EditableTimelineKeyframe):void {
  array.splice(insertAfterI+1, 0, insertElement);
}

function _addKeyframe(editableKeyframe:Readonly<EditableTimelineKeyframe>, timeline:EditableTimeline) {
  const insertAfterI = _findInsertAfterI(editableKeyframe.time, timeline.keyframes);
  _insertEditableKeyframeAfter(timeline.editableKeyframes, insertAfterI, editableKeyframe);
  const changedKeyframeI = insertAfterI + 1;
  const fromI = _findEarliestAffectedKeyframeI(timeline.editableKeyframes, changedKeyframeI);
  timeline.keyframes = _updateKeyframes(timeline.editableKeyframes, timeline.keyframes, fromI, changedKeyframeI);
}

/** Ensures a timestamp has a keyframe without adding character or room changes. */
export function addTimeBoundary(time:number, timeline:EditableTimeline):void {
  if (timeline.editableKeyframes.some(keyframe => keyframe.time === time)) return;
  const { characterCount, roomCount } = _getCharacterAndRoomCount(timeline);
  _addKeyframe({
    time,
    characters:Array.from({ length:characterCount }, () => ({})),
    rooms:Array.from({ length:roomCount }, () => ({}))
  }, timeline);
}

/** Merges character state changes at a time and regenerates resolved keyframes. */
export function addCharacterKeyChanges(characterKeyChanges:Readonly<Partial<CharacterKeyframe>>, 
    characterI:number, time:number, timeline:EditableTimeline) {
  const { characterCount, roomCount } = _getCharacterAndRoomCount(timeline);
  const existingFrame = timeline.editableKeyframes.find(kf => kf.time === time);
  if (existingFrame) {
    _addCharacterKeyframeToTimelineKeyframe(characterKeyChanges, characterI, existingFrame);
    const existingFrameI = timeline.editableKeyframes.indexOf(existingFrame);
    const fromI = _findEarliestAffectedKeyframeI(timeline.editableKeyframes, existingFrameI);
    timeline.keyframes = _updateKeyframes(timeline.editableKeyframes, timeline.keyframes, fromI);
  } else {
    const keyframe = _createEditableKeyframeFromCharacterKeyframe(characterKeyChanges, characterI, time, characterCount, roomCount);
    _addKeyframe(keyframe, timeline);
  }
}

/** Anchors the incoming position before writing an instantaneous destination. */
export function addCharacterPositionJump(position:Position, characterI:number, time:number, timeline:EditableTimeline):void {
  const anchorTime = Math.max(timeline.keyframes[0].time, time - 1);
  const hasAnchor = timeline.editableKeyframes.some(frame => frame.time >= anchorTime && frame.time < time
    && frame.characters[characterI].position !== undefined);
  if (anchorTime < time && !hasAnchor) {
    // Sample before replacing the endpoint, or an incoming walk would aim at the new destination.
    const { position:anchor } = createCharacterKeyframeAtTime(timeline.keyframes, characterI, anchorTime);
    addCharacterKeyChanges({ position:anchor }, characterI, anchorTime, timeline);
  }
  recordCharacterPositionJump(timeline.keyframes, characterI, time);
  addCharacterKeyChanges({ position }, characterI, time, timeline);
}

/** Adds a character effect and keyframe boundaries for its active interval. */
export function addCharacterEffect(effect:Effect, characterI:number, timeline:EditableTimeline) {
  addCharacterKeyChanges({ effects:[ effect ] }, characterI, effect.startTime, timeline);
  
  // Need a keyframe at the end time to represent the effect is no longer active.
  const existingFrame = timeline.editableKeyframes.find(kf => kf.time === effect.endTime);
  if (existingFrame) {
    const existingFrameI = timeline.editableKeyframes.indexOf(existingFrame);
    timeline.keyframes = _updateKeyframes(timeline.editableKeyframes, timeline.keyframes, existingFrameI);
  } else {
    const characterKeyframe = findCharacterKeyframeForTime(timeline.keyframes, characterI, effect.endTime);
    const effects = characterKeyframe.effects.filter(e => e !== effect);
    const characterKeyChanges:Partial<CharacterKeyframe> = { effects };
    const { characterCount, roomCount } = _getCharacterAndRoomCount(timeline);
    const keyframe = _createEditableKeyframeFromCharacterKeyframe(characterKeyChanges, characterI, effect.endTime, characterCount, roomCount);
    _addKeyframe(keyframe, timeline);
  }
}

/** Merges room state changes at a time and regenerates resolved keyframes. */
export function addRoomKeyChanges(roomKeyChanges:Readonly<Partial<RoomKeyframe>>, roomI:number, 
    time:number, timeline:EditableTimeline) {
  const { characterCount, roomCount } = _getCharacterAndRoomCount(timeline);
  const existingFrame = timeline.editableKeyframes.find(kf => kf.time === time);
  if (existingFrame) {
    _addRoomKeyframeToTimelineKeyframe(roomKeyChanges, roomI, existingFrame);
    const existingFrameI = timeline.editableKeyframes.indexOf(existingFrame);
    timeline.keyframes = _updateKeyframes(timeline.editableKeyframes, timeline.keyframes, existingFrameI);
  } else {
    const keyframe = _createEditableKeyframeFromRoomKeyframe(roomKeyChanges, roomI, time, characterCount, roomCount);
    _addKeyframe(keyframe, timeline);
  }
}

/** Creates an editable timeline initialized with level state at the start time. */
export function createEditableTimeline(characters:readonly Character[], rooms:readonly Room[], startTime:number):EditableTimeline {
  const timeline = createDefaultEditableTimeline();
  timeline.characterIds = characters.map(c => c.id);
  timeline.characterIdToI = _createCharacterIdToI(characters);
  timeline.roomIdToI = _createRoomIdToI(rooms);
  const firstKeyframe = _createFirstKeyframe(characters, rooms, startTime);
  timeline.keyframes.push({ ...firstKeyframe, ...DEFAULT_SCENE_STATE });
  timeline.editableKeyframes.push(firstKeyframe); // First keyframe always guaranteed to be fully resolved.
  return timeline;
}