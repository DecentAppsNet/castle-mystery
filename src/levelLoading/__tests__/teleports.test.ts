import { describe, expect, it } from 'vitest';

import { findRoomAtPosition } from '@/game/roomUtil';
import { createCharacterKeyframeAtTime } from '@/game/timeline';
import Timeline from '@/game/types/Timeline';
import teleportText from './fixtures/teleports.md?raw';
import { loadLevelForTest, loadValidLevelForTest } from './testLevelUtil';

const TELEPORT_LINE = ': teleports to Closet';
const FILENAME = 'teleports.md';

function _samAt(timeline:Timeline, time:number) {
  return createCharacterKeyframeAtTime(timeline.keyframes, timeline.characterIdToI.sam, time);
}

function _expectBlackoutError(text:string, teleportLine:string) {
  const { level, errors } = loadLevelForTest(text, FILENAME);
  const lineNo = text.split('\n').indexOf(teleportLine) + 1;

  expect(level).toBeNull();
  expect(errors.describeErrors()).toContain(`${FILENAME}:${lineNo}:0: Can't teleport unless the scene is fully black.`);
}

describe('teleport activities', () => {
  it('arrives in a disconnected room at fade-out completion without inserting a walk', () => {
    const { rooms, timeline } = loadValidLevelForTest(teleportText, FILENAME);
    const before = _samAt(timeline, 2_999.5);
    const arrival = _samAt(timeline, 3_000);

    expect(rooms.every(room => room.exits.length === 0)).toBe(true);
    expect(_samAt(timeline, 1_000).effects).toEqual([expect.objectContaining({ kind:'walk' })]);
    expect(findRoomAtPosition(rooms, before.position.x, before.position.y)?.id).toBe('hall');
    expect(findRoomAtPosition(rooms, arrival.position.x, arrival.position.y)?.id).toBe('closet');
    expect(arrival.effects).toEqual([]);
    expect(arrival.facingDirection).toBe('left');
    expect(timeline.endTime).toBe(3_500);
  });

  it('allows a teleport at the start of an opening blackout', () => {
    const text = teleportText.replace('0:00:00 Sam goes (90%)', '0:00:00 Sam teleports Closet')
      .replace('0:00:01 fade out slowly', '0:00:01 fade in slowly')
      .replace(TELEPORT_LINE, '').replace(': fade in', '');
    const { rooms, timeline } = loadValidLevelForTest(text, FILENAME);
    const position = _samAt(timeline, 0).position;

    expect(findRoomAtPosition(rooms, position.x, position.y)?.id).toBe('closet');
    expect(timeline.keyframes[0].fadeOutAmount).toBe(1);
  });

  it('uses the current room when only a horizontal percentage is supplied', () => {
    const text = teleportText.replace(TELEPORT_LINE, ': teleports (10%)');
    const { rooms, timeline } = loadValidLevelForTest(text, FILENAME);
    const before = _samAt(timeline, 2_999.5).position;
    const arrival = _samAt(timeline, 3_000).position;

    expect(findRoomAtPosition(rooms, arrival.x, arrival.y)?.id).toBe('hall');
    expect(arrival.x).toBeLessThan(before.x);
  });

  it('suggests adjusting the teleport when a same-time position check fails after arrival', () => {
    const text = teleportText.replace(': faces left', ': @ Closet (95%)');
    const { level, errors } = loadLevelForTest(text, FILENAME);

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain('sam was not at the 95% target in closet at 0:00:03. '
      + 'The previous teleport at 0:00:03 could be changed to specify a matching destination.');
  });

  it('rejects a teleport while the scene is visible', () => {
    const line = '0:00:00 Sam teleports to Closet';
    const text = teleportText.replace('0:00:00 Sam goes (90%)', line).replace(TELEPORT_LINE, '');

    _expectBlackoutError(text, line);
  });

  it('rejects a teleport before a fade out finishes', () => {
    const line = '0:00:02 teleports to Closet';

    _expectBlackoutError(teleportText.replace(TELEPORT_LINE, line), line);
  });

  it('rejects a teleport at the same timestamp when fade in is authored first', () => {
    const line = '0:00:03 teleports to Closet';
    const text = teleportText.replace(TELEPORT_LINE, '0:00:03 fade in')
      .replace(': fade in', line);

    _expectBlackoutError(text, line);
  });

  it('rejects a teleport during an unfinished fade in', () => {
    const line = '0:00:04 teleports to Closet';
    const text = teleportText.replace(TELEPORT_LINE, '0:00:03 fade in slowly')
      .replace(': fade in', line);

    _expectBlackoutError(text, line);
  });

  it('rejects a teleport while its character is busy walking', () => {
    const text = teleportText.replace('0:00:00 Sam goes (90%)', '0:00:02 Sam goes (90%)')
      .replace(TELEPORT_LINE, '0:00:03 teleports to Closet');
    const { level, errors } = loadLevelForTest(text, FILENAME);

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain('sam can\'t teleport because they are busy with "goes" activity');
  });
});