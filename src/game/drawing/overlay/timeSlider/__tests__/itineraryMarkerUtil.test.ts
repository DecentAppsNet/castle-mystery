// Follow test conventions from CONTRIBUTING.md when editing this file.
import { describe, expect, it } from 'vitest';

import { createDefaultCharacter } from '@/game/types/Character';
import { createCharacterKeyframeForTest } from '@/game/test/keyframeTestUtil';
import { createDefaultRoom } from '@/game/types/Room';
import { createDefaultTimeline } from '@/game/types/Timeline';
import TimelineKeyframe from '@/game/types/TimelineKeyframe';
import RoomExit from '@/game/types/RoomExit';
import Effect from '@/game/effects/types/Effect';
import { createCanvasMarkerModel, createItineraryMarkerModel } from '../itineraryMarkerUtil';

function _createMarkerModels(obscuredRoomIds:Set<string>) {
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
    characters:[activeX, walkerX, 15, 15].map((x, characterI) => ({
      ...createCharacterKeyframeForTest(), position:{ x, y:5, z:0 },
      skinId:characterI === 2 ? guardSkin : `${characterIds[characterI]}-default`,
      effects:characterI === 0 && time < speech.endTime ? [speech] : []
    })),
    rooms:rooms.map(() => ({ items:[], exits:[exit] }))
  });
  const timeline = { ...createDefaultTimeline(), characterIds, characterIdToI:{ active:0, walker:1, guard:2, host:3 },
    startTime:0, endTime:3_001, keyframes:[frame(0, 5, 5, 'guard-default'), frame(1_000, 5, 5, 'guard-default'),
      frame(2_000, 10, 5, 'guard-uniform'), frame(3_001, 10, 15, 'guard-uniform')] };
  const inputs = [timeline, baseCharacters, 'active', 'active-default', rooms,
    { 'active-default':new Set(['active-default']) }, obscuredRoomIds] as const;
  return { legacy:createItineraryMarkerModel(...inputs), canvas:createCanvasMarkerModel(...inputs) };
}

describe('itineraryMarkerUtil', () => {
  describe('createItineraryMarkerModel()', () => {
    it('excludes non-interactive characters from encounter times', () => {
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
        keyframes:[{ time:0, characters, rooms:[{ items:[], exits:[] }] }] };
      const rooms = [{ ...createDefaultRoom(), id:'room', rect:{ x:0, y:0, width:10, height:10 } }];

      const markers = createItineraryMarkerModel(timeline, baseCharacters, 'active', 'active-skin', rooms,
        { 'active-skin':new Set(['active-skin']) }, new Set());

      expect(markers.encounterTimes).toEqual([0]);
    });
  });

  describe('createCanvasMarkerModel()', () => {
    it('keeps obscured room entries and clips speech and encounters at the same boundaries as HTML', () => {
      const { legacy, canvas } = _createMarkerModels(new Set(['west']));

      expect(legacy).toEqual({ roomEntryTimes:[2_000], encounterTimes:[2_500.5, 2_000, 2_000],
        obscuredRanges:[{ startTime:0, endTime:2_000 }], speechRanges:[{ startTime:2_000, endTime:3_001 }] });
      expect(canvas.roomEntryTimes).toEqual([0, 2_000]);
      expect(canvas.obscuredRanges).toEqual(legacy.obscuredRanges);
      expect(canvas.speechRanges).toEqual(legacy.speechRanges);
      expect(canvas.encounters.map(({ time }) => time)).toEqual([2_000, 2_000, 2_500.5]);
    });

    it('keeps exact encounter times and identities and uses the new skin on a keyframe boundary', () => {
      const { canvas } = _createMarkerModels(new Set());

      expect(canvas.encounters).toEqual([
        { time:0, characterId:'walker', skinId:'walker-default' },
        { time:2_000, characterId:'guard', skinId:'guard-uniform' },
        { time:2_000, characterId:'host', skinId:'host-default' },
        { time:2_500.5, characterId:'walker', skinId:'walker-default' }
      ]);
    });
  });
});