// Follow test conventions from CONTRIBUTING.md when editing this file.
import { describe, expect, it } from 'vitest';

import { createDefaultCharacter } from '@/game/types/Character';
import { createCharacterKeyframeForTest } from '@/game/test/keyframeTestUtil';
import { createDefaultRoom } from '@/game/types/Room';
import { createDefaultTimeline } from '@/game/types/Timeline';
import TimelineKeyframe from '@/game/types/TimelineKeyframe';
import RoomExit from '@/game/types/RoomExit';
import Effect from '@/game/effects/types/Effect';
import { createCanvasMarkerModel, layoutEncounterPortraits } from '../itineraryMarkerUtil';

function _createMarkerModel(obscuredRoomIds:Set<string>, hiddenAtTime:Readonly<Record<number, readonly string[]>> = {}) {
  const exit:RoomExit = { id:'west-east', x:10, y:5, room1Id:'west', room2Id:'east', exitType:'doorway',
    exitStatus:'open', lockableFromRoom1With:null, lockableFromRoom2With:null };
  const rooms = [
    { ...createDefaultRoom(), id:'west', rect:{ x:0, y:0, width:10, height:10 }, exits:[exit] },
    { ...createDefaultRoom(), id:'east', rect:{ x:10, y:0, width:10, height:10 }, exits:[exit] }
  ];
  const characterIds = ['active', 'walker', 'guard', 'host'];
  const baseCharacters = characterIds.map(id => ({ ...createDefaultCharacter(), id, description:id }));
  const speech:Effect = { kind:'says', startTime:0, endTime:3_001, drawHandler:null, anatomyHandler:null };
  const frame = (time:number, activeX:number, walkerX:number, guardSkin:string):TimelineKeyframe => ({
    time,
    fadeOutAmount:0, intertitle:null, backgroundImageUrl:null,
    characters:[activeX, walkerX, 15, 15].map((x, characterI) => ({
      ...createCharacterKeyframeForTest(), position:{ x, y:5, z:0 },
      isVisible:!hiddenAtTime[time]?.includes(characterIds[characterI]),
      skinId:characterI === 2 ? guardSkin : `${characterIds[characterI]}-default`,
      effects:characterIds[characterI] === 'host' && time < speech.endTime ? [speech] : []
    })),
    rooms:rooms.map(() => ({ items:[], exits:[exit] }))
  });
  const timeline = { ...createDefaultTimeline(), characterIds, characterIdToI:{ active:0, walker:1, guard:2, host:3 },
    startTime:0, endTime:3_001, keyframes:[frame(0, 5, 5, 'guard-default'), frame(1_000, 5, 5, 'guard-default'),
      frame(1_250, 5, 5, 'guard-default'), frame(2_000, 10, 5, 'guard-uniform'), frame(3_001, 10, 15, 'guard-uniform')] };
  const inputs = [timeline, baseCharacters, 'active', 'active-default', rooms,
    { 'active-default':new Set(['active-default']) }, obscuredRoomIds] as const;
  return createCanvasMarkerModel(...inputs);
}

function _getTopPortraits(groups:string[][], speech?:Effect):string[] {
  const characterIds = ['active', 'a', 'b', 'c', 'd'];
  const exit:RoomExit = { id:'door', x:10, y:5, room1Id:'room-0', room2Id:'room-10', exitType:'doorway',
    exitStatus:'open', lockableFromRoom1With:null, lockableFromRoom2With:null };
  const rooms = [0, 10].map(x => ({ ...createDefaultRoom(), id:`room-${x}`, rect:{ x, y:0, width:10, height:10 }, exits:[exit] }));
  const keyframes = groups.flatMap(group => [group, []]).map((group, frameI, frames):TimelineKeyframe => ({
    time:frameI * 100,
    fadeOutAmount:0, intertitle:null, backgroundImageUrl:null,
    characters:characterIds.map(id => ({ ...createCharacterKeyframeForTest(), skinId:id,
      position:{ x:id === 'active' || group.includes(id) ? 5 : 15, y:5, z:0 },
      effects:id === 'a' && speech && frameI < frames.length - 1 ? [speech] : [] })),
    rooms:rooms.map(() => ({ items:[], exits:[exit] }))
  }));
  const timeline = { ...createDefaultTimeline(), characterIds, keyframes,
    characterIdToI:{ active:0, a:1, b:2, c:3, d:4 } };
  const baseCharacters = characterIds.map(id => ({ ...createDefaultCharacter(), id, description:id }));
  const { encounters } = createCanvasMarkerModel(timeline, baseCharacters, 'active', 'active', rooms,
    { active:new Set(['active']) }, new Set());
  const positioned = layoutEncounterPortraits(encounters, time => time, () => 1);
  return positioned.filter(({ time }, index) => time !== positioned[index + 1]?.time).map(({ characterId }) => characterId);
}

describe('itineraryMarkerUtil', () => {
  it('clusters overlapping portraits at the earlier time before choosing which one draws last', () => {
    const encounters = [
      { time:0, characterId:'helena', skinId:'helena', isSpeaking:false },
      { time:100, characterId:'hugo', skinId:'hugo', isSpeaking:false },
      { time:104, characterId:'helena', skinId:'helena', isSpeaking:true },
      { time:105, characterId:'toro', skinId:'toro', isSpeaking:false }
    ];
    const positioned = layoutEncounterPortraits(encounters, time => time, () => 10);

    expect(positioned).toEqual([encounters[0], { ...encounters[2], time:100 }, encounters[1], encounters[3]]);
    expect(encounters[2].time).toBe(104);
  });

  describe('createCanvasMarkerModel()', () => {
    it('favors unseen heads, then avoids repeats even if the previous head is speaking', () => {
      const speech:Effect = { kind:'says', startTime:0, endTime:500, drawHandler:null, anatomyHandler:null };
      expect(_getTopPortraits([['a'], ['a', 'b'], ['a', 'b'], ['a', 'b']], speech)).toEqual(['a', 'b', 'a', 'b']);
    });

    it('breaks otherwise equal choices for speech starting or in progress, but not speech that ended', () => {
      const speech:Effect = { kind:'says', startTime:0, endTime:100, drawHandler:null, anatomyHandler:null };
      expect(_getTopPortraits([['a', 'b']], speech)).toEqual(['a']);
      expect(_getTopPortraits([['a', 'b']], { ...speech, startTime:-50 })).toEqual(['a']);
      expect(_getTopPortraits([['a', 'b']], { ...speech, startTime:-50, endTime:0 })).toEqual(['b']);
    });

    it("promotes an unshown head without replacing a character's only top portrait", () => {
      expect(_getTopPortraits([['a', 'b', 'c', 'd'], ['b', 'c', 'd'], ['c']])).toEqual(['d', 'b', 'c']);
    });

    it('excludes non-interactive characters from encounters', () => {
      const activeCharacter = { ...createDefaultCharacter(), id:'active', description:'Active', skinId:'active-skin' };
      const interactiveCharacter = { ...createDefaultCharacter(), id:'interactive', description:'Interactive' };
      const nonInteractiveCharacter = { ...createDefaultCharacter(), id:'non-interactive', description:'' };
      const baseCharacters = [nonInteractiveCharacter, activeCharacter, interactiveCharacter];
      const characterIds = ['active', 'interactive', 'non-interactive'];
      const characterIdToI = { active:0, interactive:1, 'non-interactive':2 };
      const position = { x:5, y:5, z:0 };
      const characters = characterIds.map((id, characterI) => ({
        ...createCharacterKeyframeForTest(), position, skinId:characterI === 0 ? 'active-skin' : id
      }));
      const timeline = { ...createDefaultTimeline(), characterIds, characterIdToI,
        keyframes:[{ time:0, characters, rooms:[{ items:[], exits:[] }], fadeOutAmount:0, intertitle:null,
          backgroundImageUrl:null }] };
      const rooms = [{ ...createDefaultRoom(), id:'room', rect:{ x:0, y:0, width:10, height:10 } }];

      const markers = createCanvasMarkerModel(timeline, baseCharacters, 'active', 'active-skin', rooms,
        { 'active-skin':new Set(['active-skin']) }, new Set());

      expect(markers.encounters.map(({ characterId }) => characterId)).toEqual(['interactive']);
    });
    it('keeps obscured room entries and clips speech and encounters at obscured boundaries', () => {
      const canvas = _createMarkerModel(new Set(['west']));

      expect(canvas.roomEntryTimes).toEqual([0, 2_000]);
      expect(canvas.obscuredRanges).toEqual([{ startTime:0, endTime:2_000 }]);
      expect(canvas.speechRanges).toEqual([{ startTime:2_000, endTime:3_001 }]);
      expect(canvas.encounters.map(({ time }) => time)).toEqual([2_000, 2_000, 2_500.5]);
    });

    it('splits continuous speech at a brief hide and show of the active character', () => {
      const { speechRanges } = _createMarkerModel(new Set(), { 1_000:['active'] });

      expect(speechRanges).toEqual([{ startTime:0, endTime:1_000 }, { startTime:1_250, endTime:3_001 }]);
    });

    it('ends the speech marker when the active character hides and never reappears', () => {
      const { speechRanges } = _createMarkerModel(new Set(), { 2_000:['active'], 3_001:['active'] });

      expect(speechRanges).toEqual([{ startTime:0, endTime:2_000 }]);
    });

    it('keeps exact encounter times and identities and uses the new skin on a keyframe boundary', () => {
      const canvas = _createMarkerModel(new Set());

      expect(canvas.encounters.map(({ time, characterId, skinId }) => ({ time, characterId, skinId }))).toEqual([
        { time:0, characterId:'walker', skinId:'walker-default' },
        { time:2_000, characterId:'guard', skinId:'guard-uniform' },
        { time:2_000, characterId:'host', skinId:'host-default' },
        { time:2_500.5, characterId:'walker', skinId:'walker-default' }
      ]);
    });

    it('shows encounters only when both characters are visible at the encounter time', () => {
      const { encounters } = _createMarkerModel(new Set(), { 0:['active'], 2_000:['guard', 'walker'] });

      expect(encounters.map(({ time, characterId }) => ({ time, characterId }))).toEqual([
        { time:2_000, characterId:'host' }
      ]);
    });
  });
});