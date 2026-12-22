import { describe, expect, it } from 'vitest';

import { createKeyframeAtTime } from '@/game/timeline';
import Activity from '../activityLoading/types/Activity';
import { ErrorCollector } from '../errorCollection';
import { collectSceneChanges } from '../timelineLoading/fadeValidationUtil';
import fadeIntertitlesText from './fixtures/fade-intertitles.md?raw';
import fadeOrderText from './fixtures/fade-order.md?raw';
import levelTimesBaseText from './fixtures/level-times-base.md?raw';
import sceneOrder from './fixtures/fade-scene-order.json';
import { loadLevelForTest, loadValidLevelForTest } from './testLevelUtil';

describe('ordered fades', () => {
  it('marks opening, paired, and closing fades on a timeline with a nonzero start', () => {
    const text = fadeOrderText.replaceAll('0:00:0', '0:00:1');
    const { timeline } = loadValidLevelForTest(text, 'fade-order.md');

    expect(timeline.startTime).toBe(10_000);
    expect(timeline.fadeMarkerTimes).toEqual([11_500, 15_250, 17_100]);
  });

  it('has no scene markers for a level without fades', () => {
    const { timeline } = loadValidLevelForTest(levelTimesBaseText, 'level-times-base.md');

    expect(timeline.fadeMarkerTimes).toEqual([]);
  });

  it('uses the timeline end for a closing fade followed by activity in the dark', () => {
    const { timeline } = loadValidLevelForTest(fadeIntertitlesText, 'fade-intertitles.md');

    expect(timeline.fadeMarkerTimes.at(-1)).toBe(9_250);
  });

  it('allows reordered opening and closing fades and walking during a fade', () => {
    const level = loadValidLevelForTest(fadeOrderText, 'fade-order.md');
    const { characterIdToI, keyframes, endTime } = level.timeline;
    const start = createKeyframeAtTime(keyframes, 2_000).characters[characterIdToI.sam].position;
    const during = createKeyframeAtTime(keyframes, 2_100).characters[characterIdToI.sam].position;
    expect(during.x).toBeGreaterThan(start.x);
    expect(endTime).toBe(7_200);
  });

  it('includes a single resolved keyframe at the timeline start and all fade endpoints', () => {
    const { timeline } = loadValidLevelForTest(fadeOrderText, 'fade-order.md');
    const times = timeline.keyframes.map(frame => frame.time);

    expect(times[0]).toBe(timeline.startTime);
    expect(times).toEqual(expect.arrayContaining([0, 1_000, 3_000, 4_000, 6_000, 6_500, 7_000, 7_200]));
    expect(new Set(times).size).toBe(times.length);
  });

  it('resolves an opening intertitle and half opacity at a movement keyframe', () => {
    const { timeline } = loadValidLevelForTest(fadeOrderText, 'fade-order.md');

    for (const [time, fadeOutAmount, intertitle] of [
      [0, 1, 'Morning'], [1_000, 1, 'Morning'], [2_000, 0.5, 'Morning'], [3_000, 0, null]
    ] as const) {
      expect(timeline.keyframes.find(frame => frame.time === time)).toMatchObject({ fadeOutAmount, intertitle });
    }
  });

  it.each([['', 'Later'], [' with "Meanwhile"', 'Meanwhile']])(
    'holds or replaces the title according to the fade-in suffix %j', (suffix, incomingTitle) => {
      const text = fadeIntertitlesText.replace('0:00:08 fade in', `0:00:08 fade in${suffix}`);
      const { timeline } = loadValidLevelForTest(text, 'fade-intertitles.md');

      for (const [time, fadeOutAmount, intertitle] of [
        [0, 0, null], [1_000, 0, 'Later'], [2_000, 0.5, 'Later'],
        [3_000, 1, 'Later'], [7_000, 1, 'Later'], [8_000, 1, incomingTitle],
        [8_500, 0, 'The end'], [8_700, 1, 'The end'], [timeline.endTime, 1, 'The end']
      ] as const) {
        expect(timeline.keyframes.find(frame => frame.time === time)).toMatchObject({ fadeOutAmount, intertitle });
      }
    }
  );

  it('clears the intertitle at a shared endpoint before an untitled fade out', () => {
    const text = fadeIntertitlesText.replace(': fade out quickly with "The end"', ': fade out quickly');
    const { timeline } = loadValidLevelForTest(text, 'fade-intertitles.md');

    expect(timeline.keyframes.find(frame => frame.time === 8_000)).toMatchObject({ fadeOutAmount:1, intertitle:'Later' });
    expect(timeline.keyframes.find(frame => frame.time === 8_500)).toMatchObject({ fadeOutAmount:0, intertitle:null });
    expect(timeline.keyframes.at(-1)).toMatchObject({ fadeOutAmount:1, intertitle:null });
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
    const transitions = collectSceneChanges(activities, errors)?.fadeTransitions;

    expect(errors.describeErrors()).toBe('');
    expect(transitions?.map(({ direction, startTime, endTime, intertitle }) => [direction, startTime, endTime, intertitle]))
      .toEqual([['in', 500, 1000, null], ['out', 1000, 1500, 'Later'], ['in', 1500, 2000, null]]);
  });
});