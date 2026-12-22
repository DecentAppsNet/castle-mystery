import { describe, it, expect } from 'vitest';

import { createDefaultCharacter } from '@/game/types/Character';
import { createDefaultRoom } from '@/game/types/Room';
import { createDefaultItem } from '@/game/types/Item';
import { areTimelineKeyframesEqual, duplicateTimelineKeyframe } from '@/game/types/TimelineKeyframe';
import { addCharacterKeyChanges, addCharacterPositionJump, addRoomKeyChanges, addTimeBoundary, createEditableTimeline } from '../editingUtil';
import { createKeyframeAtTime, createCharacterKeyframeAtTime } from '@/game/timeline';

function _position(x:number, y = 0, z = 0) {
  return { x, y, z };
}

function _character(id:string, x:number) {
  return {
    ...createDefaultCharacter(),
    id,
    position:_position(x)
  };
}

function _item(id:string, x:number) {
  return {
    ...createDefaultItem(),
    id,
    position:_position(x)
  };
}

function _room(id:string, items = [_item('crown', 1)]) {
  return {
    ...createDefaultRoom(),
    id,
    items
  };
}

describe('timelineLoadingApi', () => {
  it('merges simultaneous stationary-character jumps into one anchor and one arrival frame', () => {
    const timeline = createEditableTimeline([_character('first', 2), _character('second', 4)], [], 0);
    addCharacterPositionJump(_position(20), 0, 10, timeline);
    addCharacterPositionJump(_position(40), 1, 10, timeline);

    expect(timeline.keyframes.map(frame => frame.time)).toEqual([0, 9, 10]);
    expect(createKeyframeAtTime(timeline.keyframes, 9.5).characters.map(character => character.position.x)).toEqual([2, 4]);
    expect(createKeyframeAtTime(timeline.keyframes, 10).characters.map(character => character.position.x)).toEqual([20, 40]);
  });

  it('uses an authored position closer to the jump instead of inserting an earlier anchor', () => {
    const timeline = createEditableTimeline([_character('walker', 0)], [], 0);
    addCharacterKeyChanges({ position:_position(5) }, 0, 9.5, timeline);
    addCharacterPositionJump(_position(20), 0, 10, timeline);

    expect(timeline.keyframes.map(frame => frame.time)).toEqual([0, 9.5, 10]);
    expect(createCharacterKeyframeAtTime(timeline.keyframes, 0, 9.75).position.x).toBe(5);
  });

  it('writes a jump at timeline start without creating a pre-start anchor', () => {
    const timeline = createEditableTimeline([_character('walker', 0)], [], 100);
    addCharacterPositionJump(_position(20), 0, 100, timeline);

    expect(timeline.keyframes.map(frame => frame.time)).toEqual([100]);
    expect(createCharacterKeyframeAtTime(timeline.keyframes, 0, 100).position.x).toBe(20);
  });

  it('preserves an incoming walk up to the anchor and holds across unrelated fractional keyframes', () => {
    const timeline = createEditableTimeline([_character('walker', 0), _character('other', 0)], [], 0);
    addCharacterKeyChanges({ position:_position(10) }, 0, 10, timeline);
    addCharacterKeyChanges({ position:_position(10) }, 1, 10, timeline);
    addCharacterPositionJump(_position(100), 0, 10, timeline);
    addTimeBoundary(9.5, timeline);

    expect(createCharacterKeyframeAtTime(timeline.keyframes, 0, 8.5).position.x).toBe(8.5);
    expect(createCharacterKeyframeAtTime(timeline.keyframes, 0, 9.25).position.x).toBe(9);
    expect(createKeyframeAtTime(timeline.keyframes, 9.75).characters.map(character => character.position.x)).toEqual([9, 9.75]);
    expect(createKeyframeAtTime(timeline.keyframes, 10).characters.map(character => character.position.x)).toEqual([100, 10]);
  });

  describe('createEditableTimeline()', () => {
    it('creates a minimal timeline', () => {
      const timeline = createEditableTimeline([], [], 1234);

      expect(timeline.characterIdToI).toEqual({});
      expect(timeline.roomIdToI).toEqual({});
      expect(timeline.keyframes).toHaveLength(1);
      expect(timeline.editableKeyframes).toHaveLength(1);
      expect(timeline.keyframes[0]).toEqual({
        time:1234,
        characters:[],
        rooms:[],
        fadeOutAmount:0,
        intertitle:null,
        backgroundImageUrl:null
      });
      expect(timeline.editableKeyframes[0]).toEqual({ time:1234, characters:[], rooms:[] });
    });

    it('creates a timeline with starting character positions', () => {
      const alpha = {
        ...createDefaultCharacter(),
        id:'alpha',
        position:{ x:1, y:2, z:3 }
      };
      const beta = {
        ...createDefaultCharacter(),
        id:'beta',
        position:{ x:10, y:20, z:30 }
      };

      const timeline = createEditableTimeline([alpha, beta], [], 5000);
      const alphaPosition = createCharacterKeyframeAtTime(timeline.keyframes, 0, 5000).position;
      const betaPosition = createCharacterKeyframeAtTime(timeline.keyframes, 1, 5000).position;

      expect(timeline.characterIdToI).toEqual({ alpha:0, beta:1 });
      expect(alphaPosition).toEqual({ x:1, y:2, z:3 });
      expect(betaPosition).toEqual({ x:10, y:20, z:30 });
      expect(alphaPosition).not.toBe(alpha.position);
      expect(betaPosition).not.toBe(beta.position);
    });

    it('creates a timeline with starting room positions', () => {
      const crown = {
        ...createDefaultItem(),
        id:'crown',
        position:{ x:4, y:5, z:6 }
      };
      const hall = {
        ...createDefaultRoom(),
        id:'hall',
        items:[crown]
      };

      const timeline = createEditableTimeline([], [hall], 5000);
      const snapshot = createKeyframeAtTime(timeline.keyframes, 5000);

      expect(timeline.roomIdToI).toEqual({ hall:0 });
      expect(snapshot.rooms[0]?.items).toHaveLength(1);
      expect(snapshot.rooms[0]?.items[0]).toMatchObject({
        id:'crown',
        position:{ x:4, y:5, z:6 }
      });
      expect(snapshot.rooms[0]?.items[0]).not.toBe(crown);
      expect(snapshot.rooms[0]?.items[0]?.position).not.toBe(crown.position);
    });
  });

  describe('fade keyframe fields', () => {
    it('copies both fields and compares each independently', () => {
      const timeline = createEditableTimeline([_character('alpha', 0)], [], 1000);
      addCharacterKeyChanges({ position:_position(10) }, 0, 2000, timeline);
      const source = { ...timeline.keyframes[0], fadeOutAmount:0.4, intertitle:'Later' };
      timeline.keyframes[0] = source;
      timeline.keyframes[1].fadeOutAmount = source.fadeOutAmount;
      const copy = duplicateTimelineKeyframe(source);

      expect(copy).not.toBe(source);
      expect(copy).toEqual(source);
      expect(areTimelineKeyframesEqual(source, copy)).toBe(true);
      expect(areTimelineKeyframesEqual(source, { ...copy, fadeOutAmount:0 })).toBe(false);
      expect(areTimelineKeyframesEqual(source, { ...copy, intertitle:null })).toBe(false);
      expect(createKeyframeAtTime(timeline.keyframes, 1000)).toMatchObject({ fadeOutAmount:0.4, intertitle:'Later' });
      expect(createKeyframeAtTime(timeline.keyframes, 1500)).toMatchObject({ fadeOutAmount:0.4, intertitle:'Later' });
    });
  });

  it('preserves the background override in copies and distinguishes it in frame equality', () => {
    const timeline = createEditableTimeline([_character('alpha', 0)], [], 1000);
    addCharacterKeyChanges({ position:_position(10) }, 0, 2000, timeline);
    const url = '/assets/backgrounds/changed.png';
    const [source] = timeline.keyframes;
    source.backgroundImageUrl = url;

    expect(duplicateTimelineKeyframe(source).backgroundImageUrl).toBe(url);
    expect(areTimelineKeyframesEqual(source, { ...source, backgroundImageUrl:null })).toBe(false);
    expect(createKeyframeAtTime(timeline.keyframes, 1500).backgroundImageUrl).toBe(url);
  });

  describe('addTimeBoundary()', () => {
    it('reuses coincident frames and preserves changes authored before or after a boundary', () => {
      const timeline = createEditableTimeline([_character('alpha', 0)], [_room('hall')], 1000);
      const items = [_item('relic', 9)];
      addTimeBoundary(1000, timeline);
      addCharacterKeyChanges({ isVisible:false }, 0, 2000, timeline);
      addTimeBoundary(2000, timeline);
      addTimeBoundary(3000, timeline);
      addRoomKeyChanges({ items }, 0, 3000, timeline);
      addTimeBoundary(3000, timeline);

      expect(timeline.keyframes.map(frame => frame.time)).toEqual([1000, 2000, 3000]);
      expect(timeline.editableKeyframes[1].characters[0]).toEqual({ isVisible:false });
      expect(timeline.editableKeyframes[2].rooms[0]).toEqual({ items });
      expect(timeline.keyframes[2].characters[0].isVisible).toBe(false);
      expect(timeline.keyframes[2].rooms[0].items).toEqual(items);
      expect(timeline.keyframes[2]).toMatchObject({ fadeOutAmount:0, intertitle:null });
    });

    it('preserves an uninterrupted walk across inserted boundaries', () => {
      const timeline = createEditableTimeline([_character('alpha', 0)], [], 1000);
      addCharacterKeyChanges({ position:_position(30) }, 0, 4000, timeline);
      const times = [1500, 2000, 2500, 3000, 3500, 4000];
      const samplePositions = () => times.map(time => createCharacterKeyframeAtTime(timeline.keyframes, 0, time).position);
      const originalPositions = samplePositions();

      addTimeBoundary(2000, timeline);
      addTimeBoundary(3000, timeline);

      expect(timeline.keyframes.map(frame => frame.time)).toEqual([1000, 2000, 3000, 4000]);
      expect(timeline.editableKeyframes[1].characters[0]).toEqual({});
      expect(samplePositions()).toEqual(originalPositions);
    });
  });

  describe('addCharacterKeyChanges()', () => {
    it('merges multiple character updates at the same time into one resulting keyframe', () => {
      const timeline = createEditableTimeline([_character('alpha', 0)], [], 1000);

      addCharacterKeyChanges({ isVisible:false }, 0, 1000, timeline);
      addCharacterKeyChanges({ skinId:'alpha-guard' }, 0, 1000, timeline);

      const snapshot = createKeyframeAtTime(timeline.keyframes, 1000);

      expect(timeline.keyframes).toHaveLength(1);
      expect(snapshot.characters[0]).toMatchObject({
        isVisible:false,
        skinId:'alpha-guard'
      });
    });

    it('interpolates position at a new keyframe when a later position is authored separately', () => {
      const timeline = createEditableTimeline([_character('alpha', 0)], [], 1000);

      addCharacterKeyChanges({ isVisible:false }, 0, 2000, timeline);
      addCharacterKeyChanges({ position:_position(30) }, 0, 4000, timeline);

      const snapshot = createKeyframeAtTime(timeline.keyframes, 2000);

      expect(snapshot.characters[0]).toMatchObject({
        isVisible:false,
        position:_position(10)
      });
    });
  });

  describe('addRoomKeyChanges()', () => {
    it('adds room changes at a new time without changing earlier room state', () => {
      const timeline = createEditableTimeline([], [_room('hall')], 1000);
      const laterItems = [_item('relic', 9)];

      addRoomKeyChanges({ items:laterItems }, 0, 2000, timeline);

      const startSnapshot = createKeyframeAtTime(timeline.keyframes, 1000);
      const laterSnapshot = createKeyframeAtTime(timeline.keyframes, 2000);

      expect(timeline.keyframes).toHaveLength(2);
      expect(startSnapshot.rooms[0]?.items[0]).toMatchObject({ id:'crown', position:_position(1) });
      expect(laterSnapshot.rooms[0]?.items[0]).toMatchObject({ id:'relic', position:_position(9) });
    });

    it('merges room changes into an existing timestamp without disturbing character changes at that time', () => {
      const timeline = createEditableTimeline([_character('alpha', 0)], [_room('hall')], 1000);
      const laterItems = [_item('relic', 9)];

      addCharacterKeyChanges({ isVisible:false }, 0, 1000, timeline);
      addRoomKeyChanges({ items:laterItems }, 0, 1000, timeline);

      const snapshot = createKeyframeAtTime(timeline.keyframes, 1000);

      expect(timeline.keyframes).toHaveLength(1);
      expect(snapshot.characters[0]?.isVisible).toBe(false);
      expect(snapshot.rooms[0]?.items[0]).toMatchObject({ id:'relic', position:_position(9) });
    });
  });

  describe('incremental updates', () => {
    it('reuses an unchanged suffix after inserting a keyframe', () => {
      const timeline = createEditableTimeline([_character('alpha', 0)], [], 1000);

      addCharacterKeyChanges({ position:_position(30) }, 0, 4000, timeline);
      addCharacterKeyChanges({ isVisible:true }, 0, 3000, timeline);
      const unchangedEndKeyframe = timeline.keyframes[2];
      addCharacterKeyChanges({ isVisible:false }, 0, 2000, timeline);

      expect(timeline.keyframes.map(keyframe => keyframe.time)).toEqual([1000, 2000, 3000, 4000]);
      expect(timeline.keyframes.map(keyframe => keyframe.characters[0].position)).toEqual([_position(0), _position(10), _position(20), _position(30)]);
      expect(timeline.keyframes.map(keyframe => keyframe.characters[0].isVisible)).toEqual([true, false, true, true]);
      expect(timeline.keyframes[3]).toBe(unchangedEndKeyframe);
    });

    it('preserves interpolated positions and merged state after inserts and same-time changes', () => {
      const timeline = createEditableTimeline([_character('alpha', 0), _character('beta', 20)], [_room('hall')], 1000);

      addCharacterKeyChanges({ position:_position(30) }, 0, 4000, timeline);
      addCharacterKeyChanges({ isVisible:false }, 0, 2000, timeline);
      addCharacterKeyChanges({ position:_position(10) }, 1, 3000, timeline);
      addRoomKeyChanges({ items:[_item('relic', 9)] }, 0, 2000, timeline);

      expect(timeline.keyframes.map(keyframe => keyframe.time)).toEqual([1000, 2000, 3000, 4000]);
      expect(timeline.keyframes.map(keyframe => keyframe.characters.map(character => character.position))).toEqual([
        [_position(0), _position(20)],
        [_position(10), _position(15)],
        [_position(20), _position(10)],
        [_position(30), _position(10)]
      ]);
      expect(timeline.keyframes.map(keyframe => keyframe.characters[0].isVisible)).toEqual([true, false, false, false]);
      expect(timeline.keyframes.map(keyframe => keyframe.rooms[0].items)).toEqual([
        [_item('crown', 1)], [_item('relic', 9)], [_item('relic', 9)], [_item('relic', 9)]
      ]);
    });
  });
});