import { describe, expect, it } from 'vitest';

import { createKeyframeAtTime } from '@/game/timeline';
import Activity from '../activityLoading/types/Activity';
import { ErrorCollector } from '../errorCollection';
import { collectFadeTransitions } from '../timelineLoading/fadeValidationUtil';
import fadeOrderText from './fixtures/fade-order.md?raw';
import sceneOrder from './fixtures/fade-scene-order.json';
import { loadLevelForTest, loadValidLevelForTest } from './testLevelUtil';

describe('ordered fades', () => {
  it('allows reordered opening and closing fades and walking during a fade', () => {
    const level = loadValidLevelForTest(fadeOrderText, 'fade-order.md');
    const { characterIdToI, keyframes, endTime } = level.timeline;
    const start = createKeyframeAtTime(keyframes, 2_000).characters[characterIdToI.sam].position;
    const during = createKeyframeAtTime(keyframes, 2_100).characters[characterIdToI.sam].position;
    expect(during.x).toBeGreaterThan(start.x);
    expect(endTime).toBe(7_200);
  });

  it.each([
    ['0:00:05 fade in', 'in', 'it overlaps a fade out already in progress'],
    ['0:00:01 fade out', 'out', 'it overlaps a fade in already in progress'],
    ['0:00:06 fade out', 'out', 'the scene is already black'],
    ['0:00:03 fade in', 'in', 'the scene is already visible']
  ])('reports an illegal %s at its source line', (line, direction, reason) => {
    const text = fadeOrderText.replace('0:00:06 fade in', line);
    const lineNo = text.split('\n').indexOf(line) + 1;
    const { level, errors } = loadLevelForTest(text, 'fade-order.md');

    expect(level).toBeNull();
    expect(errors.describeErrors()).toBe(`fade-order.md:${lineNo}:0: Can't fade ${direction} because ${reason}.`);
  });

  it('collects resolved transitions in chronological order with their intertitles', () => {
    const activities = sceneOrder.map((entry):Activity => {
      const parts:Activity['parts'] = { direction:entry.parts.direction };
      if (entry.parts.intertitle !== undefined) parts.intertitle = entry.parts.intertitle;
      return { ...entry, parts, busyCharacterIds:[], busyItemIds:[], nextActivity:null };
    }).reverse();
    const errors = new ErrorCollector('', []);
    const transitions = collectFadeTransitions(activities, errors);

    expect(errors.describeErrors()).toBe('');
    expect(transitions?.map(({ direction, startTime, endTime, intertitle }) => [direction, startTime, endTime, intertitle]))
      .toEqual([['in', 500, 1000, null], ['out', 1000, 1500, 'Later'], ['in', 1500, 2000, null]]);
  });
});