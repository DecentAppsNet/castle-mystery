/* This module groups itinerary-marker derivation helpers for time-slider room, speech, and encounter markers.
  If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

import { assert, assertNonNullable } from "decent-portal";

import { SkinLinkages } from "@/game/types/DiscoveryState";
import Room from "@/game/types/Room";
import Timeline from "@/game/types/Timeline";
import TimelineKeyframe from "@/game/types/TimelineKeyframe";
import { findRoomIdAtPosition } from "@/game/roomUtil";
import Position from "@/game/types/Position";
import { arePositionsEqual } from "@/game/types/Position";
import { generateRoomEntryEvents } from "./roomEntranceUtil";
import RoomEntryEvents from "./types/RoomEntryEvents";
import { doesKeyframeHaveSpeechObservedByCharacter } from "@/game/timeline";
import TimeRange from "./types/TimeRange";
import { isTimeInRanges, subtractRanges } from "./timeRangeUtil";
import Character from "@/game/types/Character";
import { isCharacterInteractive } from "@/game/interactivityUtil";
import CanvasMarkerModel from "./types/CanvasMarkerModel";
import ItineraryEncounter from "./types/ItineraryEncounter";

const SPEECH_CLUSTER_GAP_MSECS = 500;
const MAX_PORTRAIT_OVERLAP = .5;
type Encounter = { characterId:string, time:number };

function _scoreEncounter({ characterId, isSpeaking }:ItineraryEncounter, shownCounts:ReadonlyMap<string, number>,
  previousId:string|undefined):number {
  return (shownCounts.get(characterId) ? 0 : 10_000) + (characterId === previousId ? 0 : 1_000)
    + (isSpeaking ? 100 : 0);
}

function _moveEncounterToTop(encounters:ItineraryEncounter[], index:number, last:number):void {
  const encounter = encounters[index];
  encounters.copyWithin(index, index + 1, last + 1);
  encounters[last] = encounter;
}

function _orderEncounterPortraits(encounters:ItineraryEncounter[]):void {
  const shownCounts = new Map<string, number>();
  const clusters:{ start:number, last:number }[] = [];
  let previousId:string|undefined;
  for (let start = 0; start < encounters.length;) {
    let last = start;
    let best = start;
    let bestScore = -1;
    while (last < encounters.length && encounters[last].time === encounters[start].time) {
      const score = _scoreEncounter(encounters[last], shownCounts, previousId);
      if (score >= bestScore) {
        best = last;
        bestScore = score;
      }
      ++last;
    }
    if (--last > start) {
      clusters.push({ start, last });
      _moveEncounterToTop(encounters, best, last);
    }
    previousId = encounters[last].characterId;
    shownCounts.set(previousId, (shownCounts.get(previousId) ?? 0) + 1);
    start = last + 1;
  }

  for (const { start, last } of clusters) {
    const topId = encounters[last].characterId;
    const topCount = shownCounts.get(topId) ?? 0;
    if (topCount <= 1) continue;
    for (let index = start; index < last; ++index) {
      const candidateId = encounters[index].characterId;
      if (shownCounts.has(candidateId)) continue;
      _moveEncounterToTop(encounters, index, last);
      shownCounts.set(topId, topCount - 1);
      shownCounts.set(candidateId, 1);
      break;
    }
  }
}

export function layoutEncounterPortraits(encounters:readonly ItineraryEncounter[], timeToX:(time:number) => number,
  getWidth:(encounter:ItineraryEncounter) => number):ItineraryEncounter[] {
  let anchorTime = -Infinity;
  let anchorX = -Infinity;
  let anchorWidth = 0;
  const positioned = encounters.map(encounter => {
    const centerX = timeToX(encounter.time);
    const width = getWidth(encounter);
    const overlap = (anchorWidth + width) / 2 - (centerX - anchorX);
    if (encounter.time === anchorTime || overlap > MAX_PORTRAIT_OVERLAP * Math.min(anchorWidth, width)) {
      anchorWidth = Math.max(anchorWidth, width);
      return { ...encounter, time:anchorTime };
    }
    anchorTime = encounter.time;
    anchorX = centerX;
    anchorWidth = width;
    return encounter;
  });
  _orderEncounterPortraits(positioned);
  return positioned;
}

function _isKeyframeObscured(characterPosition:Position, characterSkinId:string, rooms:Room[], revealedSkinIds:Set<string>, obscuredRoomIds:Set<string>):boolean {
  if (!revealedSkinIds.has(characterSkinId)) return true;
  const { x, y } = characterPosition;
  const roomId = findRoomIdAtPosition(rooms, x, y);
  assertNonNullable(roomId);
  return obscuredRoomIds.has(roomId);
}

function _findObscuredRangeStartingAtKeyframe(keyframes:TimelineKeyframe[], startKeyframeI:number, activeCharacterI:number, rooms:Room[],
    revealedSkinIds:Set<string>, obscuredRoomIds:Set<string>, roomEntryEvents:RoomEntryEvents):{obscuredRange:TimeRange, lastObscuredKeyframeI:number}|null {
  assertNonNullable(keyframes[startKeyframeI]);
  const obscuredRange = { startTime:keyframes[startKeyframeI].time, endTime:-1 };
  let lastObscuredKeyframeI:number = -1;
  let firstUnobscuredKeyframeI = keyframes.length;

  // Sentinel values - guaranteed not to match.
  let lastSkinId = ''; 
  let lastPosition = {x:-1, y:-1, z:-1};

  for(let keyframeI = startKeyframeI; keyframeI < keyframes.length; ++keyframeI) {
    assertNonNullable(keyframes[keyframeI]);
    const characterKeyframe = keyframes[keyframeI]!.characters[activeCharacterI];
    assertNonNullable(characterKeyframe);
    const { skinId, position } = characterKeyframe;
    if (skinId !== lastSkinId || !arePositionsEqual(position, lastPosition)) {
      const isKeyframeObscured = _isKeyframeObscured(position, skinId, rooms, revealedSkinIds, obscuredRoomIds);
      if (!isKeyframeObscured) {
        firstUnobscuredKeyframeI = keyframeI;
        break;
      }
      lastPosition = position;
      lastSkinId = skinId;
    }
    obscuredRange.endTime = keyframes[keyframeI]!.time;
    lastObscuredKeyframeI = keyframeI;
  }

  if (obscuredRange.endTime === -1) return null;

  const priorRoomEntry = roomEntryEvents.findLast(event => event.time <= obscuredRange.startTime);
  if (priorRoomEntry && obscuredRoomIds.has(priorRoomEntry.roomId)) obscuredRange.startTime = priorRoomEntry.time;
  const nextRoomEntry = roomEntryEvents.find(event => event.time > obscuredRange.endTime);
  if (nextRoomEntry && nextRoomEntry.time <= keyframes[firstUnobscuredKeyframeI]?.time
      && !obscuredRoomIds.has(nextRoomEntry.roomId)) obscuredRange.endTime = nextRoomEntry.time;

  assert(lastObscuredKeyframeI >= startKeyframeI);
  return { obscuredRange, lastObscuredKeyframeI };
}

function _findOtherCharacterEncounters(activeRoomId:string, activeCharacterI:number, roomEntryEvents:RoomEntryEvents[],
    characterIds:string[], interactiveCharacterIds:ReadonlySet<string>, activeCharacterEntryTime:number,
    activeCharacterExitTime:number):Encounter[] {
  const encounters:Encounter[] = [];
  roomEntryEvents.forEach((characterRoomEntryEvents, characterI) => {
    if (characterI === activeCharacterI) return;
    const characterId = characterIds[characterI];
    assertNonNullable(characterId);
    if (!interactiveCharacterIds.has(characterId)) return;

    const priorRoomEntry = characterRoomEntryEvents.findLast(event => event.time <= activeCharacterEntryTime);
    const isAlreadyInActiveRoom = priorRoomEntry?.roomId === activeRoomId
      && !characterRoomEntryEvents.some(event => event.time === activeCharacterEntryTime && event.roomId !== activeRoomId);
    if (isAlreadyInActiveRoom) encounters.push({ characterId, time:activeCharacterEntryTime });

    characterRoomEntryEvents.forEach(cree => {
      if (cree.roomId !== activeRoomId || activeCharacterEntryTime >= cree.time || activeCharacterExitTime < cree.time) return;
      encounters.push({ characterId, time:cree.time });
    });
  });
  return encounters;
}

function _generateEncounters(roomEntryEvents:RoomEntryEvents[], characterIds:string[], baseCharacters:Character[],
    activeCharacterI:number, obscuredRanges:TimeRange[]):Encounter[] {
  const markers:Encounter[] = [];
  const interactiveCharacterIds = new Set(baseCharacters.filter(isCharacterInteractive).map(character => character.id));
  const activeCharacterRoomEntries = roomEntryEvents[activeCharacterI];
  assertNonNullable(activeCharacterRoomEntries);
  for(let roomEntryI = 0; roomEntryI < activeCharacterRoomEntries.length; ++roomEntryI) {
    const activeRoomEntry = activeCharacterRoomEntries[roomEntryI];
    const activeRoomId = activeRoomEntry.roomId;
    const activeCharacterEntryTime = activeRoomEntry.time;
    const activeCharacterExitTime = roomEntryI === activeCharacterRoomEntries.length - 1 
        ? Infinity : activeCharacterRoomEntries[roomEntryI + 1].time;
    const encounters = _findOtherCharacterEncounters(activeRoomId, activeCharacterI, roomEntryEvents, characterIds,
      interactiveCharacterIds, activeCharacterEntryTime, activeCharacterExitTime);
    markers.push(...encounters);
  }
  return markers.filter(({ time }) => !isTimeInRanges(time, obscuredRanges));
}

function _combineSpeechRangeWithPreviousAsNeeded(startTime:number, endTime:number, speechRanges:TimeRange[]):boolean {
  const lastSpeechRange = speechRanges[speechRanges.length-1] ?? null;
  if (!lastSpeechRange || (startTime - lastSpeechRange.endTime) >= SPEECH_CLUSTER_GAP_MSECS) return false; // No combining needed.
  lastSpeechRange.endTime = endTime; // Combine the ranges.
  return true;
}

function _generateObscuredRanges(keyframes:TimelineKeyframe[], characterI:number, rooms:Room[], obscuredRoomIds:Set<string>, 
      revealedSkinIds:Set<string>, characterRoomEntries:RoomEntryEvents):TimeRange[] {
  const obscuredRanges:TimeRange[] = [];
  for(let keyframeI = 0; keyframeI < keyframes.length; ++keyframeI) {
    const keyframe = keyframes[keyframeI];

    // Identify an obscured range at current keyframe if it is there. And skip over it.
    const obscuredRangeResult = _findObscuredRangeStartingAtKeyframe(keyframes, keyframeI, characterI, rooms, 
        revealedSkinIds, obscuredRoomIds, characterRoomEntries); // There is an unneeded extra call to this function after a skip. Optimize if needed.
    if (obscuredRangeResult) {
      obscuredRanges.push(obscuredRangeResult.obscuredRange);
      keyframeI = obscuredRangeResult.lastObscuredKeyframeI;
      continue; // Skip past keyframes inside obscured range so their events aren't represented in markers.
    }

    // keyframeI must be outside of any obscured range at this point.
    assert(!isTimeInRanges(keyframe.time, obscuredRanges));
  }

  return obscuredRanges;
}

function _generateSpeechRanges(keyframes:TimelineKeyframe[], characterI:number, rooms:Room[], 
    obscuredRanges:TimeRange[]):TimeRange[] {

  const speechRanges:TimeRange[] = [];
  const hiddenRanges:TimeRange[] = [];
  let hiddenStartTime:number|undefined;

  let pendingSpeechMarkerStartTime:number = -1;
  function _isSpeechMarkerOpen() { return pendingSpeechMarkerStartTime !== -1; }
  function _openSpeechMarker(time:number) { pendingSpeechMarkerStartTime = time; }
  function _closeSpeechMarker(endTime:number) {
    const startTime = pendingSpeechMarkerStartTime;
    pendingSpeechMarkerStartTime = -1;
    if (!_combineSpeechRangeWithPreviousAsNeeded(startTime, endTime, speechRanges)) {
      speechRanges.push({ startTime, endTime });
    }
  }

  // Open and close a pending speech marker at boundaries. Closing the marker updates speechRanges.
  for(let keyframeI = 0; keyframeI < keyframes.length; ++keyframeI) {
    const keyframe = keyframes[keyframeI];
    if (!keyframe.characters[characterI].isVisible) {
      hiddenStartTime ??= keyframe.time;
    } else if (hiddenStartTime !== undefined) {
      hiddenRanges.push({ startTime:hiddenStartTime, endTime:keyframe.time });
      hiddenStartTime = undefined;
    }
    if (doesKeyframeHaveSpeechObservedByCharacter(keyframe, characterI, rooms)) {
      if (!_isSpeechMarkerOpen()) _openSpeechMarker(keyframe.time);
    } else {
      if (_isSpeechMarkerOpen()) _closeSpeechMarker(keyframe.time);
    }
  }

  // Speech scheduling should generate a closing keyframe without speech. This allows processing above 
  // to close out all speech markers.
  assert(!_isSpeechMarkerOpen()); 

  if (hiddenStartTime !== undefined) hiddenRanges.push({ startTime:hiddenStartTime, endTime:Infinity });
  return subtractRanges(speechRanges, [...obscuredRanges, ...hiddenRanges]);
}
  

function _deriveMarkers(timeline:Timeline, baseCharacters:Character[], activeCharacterId:string,
  activeSkinIdAtSelection:string, rooms:Room[], revealedSkinLinkages:SkinLinkages,
  obscuredRoomIds:Set<string>) {
  
  const markers = {
    roomEntryTimes:[] as number[],
    speechRanges:[] as TimeRange[],
    encounters:[] as Encounter[],
    obscuredRanges:[] as TimeRange[]
  };
  if (timeline.keyframes.length < 1) return markers;

  const roomEntryEvents:RoomEntryEvents[] = generateRoomEntryEvents(timeline.keyframes, rooms);
  
  const { keyframes, characterIds } = timeline;
  const activeCharacterI  = timeline.characterIdToI[activeCharacterId];
  const characterRoomEntries:RoomEntryEvents = roomEntryEvents[activeCharacterI];
  const revealedSkinIds = revealedSkinLinkages[activeSkinIdAtSelection]; // All of the active character skins the player is allowed to see.
  assertNonNullable(activeCharacterI);
  assertNonNullable(revealedSkinIds);

  markers.obscuredRanges = _generateObscuredRanges(keyframes, activeCharacterI, rooms, obscuredRoomIds, revealedSkinIds, characterRoomEntries);
  markers.roomEntryTimes = characterRoomEntries.map(({ time }) => time);
  markers.encounters = _generateEncounters(roomEntryEvents, characterIds, baseCharacters, activeCharacterI,
    markers.obscuredRanges);
  markers.speechRanges = _generateSpeechRanges(keyframes, activeCharacterI, rooms, markers.obscuredRanges);

  return markers;
}

export function createCanvasMarkerModel(timeline:Timeline, baseCharacters:Character[], activeCharacterId:string,
  activeSkinIdAtSelection:string, rooms:Room[], revealedSkinLinkages:SkinLinkages, obscuredRoomIds:Set<string>):CanvasMarkerModel {
  const { encounters, ...rangesAndEntries } = _deriveMarkers(timeline, baseCharacters, activeCharacterId,
    activeSkinIdAtSelection, rooms, revealedSkinLinkages, obscuredRoomIds);
  const { keyframes, characterIdToI } = timeline;
  const activeCharacterI = characterIdToI[activeCharacterId];
  let keyframeI = 0;
  const resolvedEncounters:ItineraryEncounter[] = [];
  encounters.sort((first, second) => first.time - second.time);
  encounters.forEach(encounter => {
    while (keyframeI + 1 < keyframes.length && keyframes[keyframeI + 1].time <= encounter.time) ++keyframeI;
    const { characters } = keyframes[keyframeI];
    const { skinId, effects, isVisible } = characters[characterIdToI[encounter.characterId]];
    if (!characters[activeCharacterI].isVisible || !isVisible) return;
    const isSpeaking = effects.some(effect => effect.kind === 'says'
      && effect.startTime <= encounter.time && encounter.time < effect.endTime);
    resolvedEncounters.push({ ...encounter, skinId, isSpeaking });
  });
  return { ...rangesAndEntries, encounters:resolvedEncounters };
}