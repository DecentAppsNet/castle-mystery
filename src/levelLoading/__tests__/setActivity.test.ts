import { describe, expect, it } from 'vitest';

import { createCharacterKeyframeAtTime, createKeyframeAtTime } from '@/game/timeline';
import backgroundItinerary from './fixtures/background-itinerary.md?raw';
import levelText from './fixtures/teleports.md?raw';
import { loadLevelForTest, loadValidLevelForTest } from './testLevelUtil';

const FILENAME = 'background-test.md';
const TELEPORT_LINE = ': teleports to Closet';
const BLACKOUT_ERROR = "Can't set background unless the scene is fully black.";

function _expectErrorAtLine(text:string, activityLine:string, message:string) {
  const { level, errors } = loadLevelForTest(text, FILENAME);
  const lineNo = text.split('\n').indexOf(activityLine) + 1;

  expect(level).toBeNull();
  expect(errors.describeErrors()).toContain(`${FILENAME}:${lineNo}:0: ${message}`);
}

describe('set activities', () => {
  it('accepts a zero-duration title change without any fades', () => {
    const text = levelText.replace('0:00:00 Sam goes (90%)', '0:00:00 Sam faces right')
      .replace('0:00:01 fade out', '0:00:01 set intertitle "Later"')
      .replace(TELEPORT_LINE, '').replace(': faces left', '').replace(': fade in', '');
    const { timeline } = loadValidLevelForTest(text, FILENAME);

    expect(timeline.endTime).toBe(1_000);
    expect(createKeyframeAtTime(timeline.keyframes, 999.5).intertitle).toBeNull();
    expect(createKeyframeAtTime(timeline.keyframes, 1_000)).toMatchObject({ intertitle:'Later', fadeOutAmount:0 });
  });

  it('changes the title during a fade without changing its opacity or duration', () => {
    const text = levelText.replace(TELEPORT_LINE, '0:00:02 set intertitle to "And more hours passed"')
      .replace(': fade in', '0:00:03 fade in');
    const { timeline } = loadValidLevelForTest(text, FILENAME);

    expect(createKeyframeAtTime(timeline.keyframes, 1_999.5).intertitle).toBeNull();
    expect(createKeyframeAtTime(timeline.keyframes, 2_000)).toMatchObject({
      intertitle:'And more hours passed', fadeOutAmount:0.5
    });
    expect(createKeyframeAtTime(timeline.keyframes, 4_000).intertitle).toBe('And more hours passed');
    expect(createKeyframeAtTime(timeline.keyframes, 5_000).intertitle).toBeNull();
  });

  it.each([[':', 4_710], ['0:00:03', 3_000]])('schedules a %s scene change after the ramp', (timestamp, changeTime) => {
    const text = levelText.replace('0:00:01 fade out', '0:00:01 fade out with "Some Hours Later..."')
      .replace(TELEPORT_LINE, `${timestamp} set background to "nightSky.png"`);
    const { timeline } = loadValidLevelForTest(text, FILENAME);
    const { keyframes } = timeline;

    expect(createKeyframeAtTime(keyframes, 2_000)).toMatchObject({ fadeOutAmount:0.5, intertitle:'Some Hours Later...' });
    expect(createKeyframeAtTime(keyframes, 3_000).fadeOutAmount).toBe(1);
    expect(createKeyframeAtTime(keyframes, changeTime - 0.5).backgroundImageUrl).toBeNull();
    expect(createKeyframeAtTime(keyframes, changeTime)).toMatchObject({ fadeOutAmount:1, backgroundImageUrl:'/assets/backgrounds/nightSky.png' });
    expect(createKeyframeAtTime(keyframes, changeTime + 1_000)).toMatchObject({ fadeOutAmount:0.5, intertitle:'Some Hours Later...' });
    expect(timeline.endTime).toBe(changeTime + 2_000);
    expect(createKeyframeAtTime(keyframes, timeline.endTime).intertitle).toBeNull();
  });

  it('lets an explicit intertitle and wait control an untitled fade', () => {
    const text = levelText.replace('0:00:01 fade out', '0:00:01 set intertitle to "I do it my way!"')
      .replace(TELEPORT_LINE, ': fade out').replace(': faces left', ': Sam waits 1');
    const { timeline } = loadValidLevelForTest(text, FILENAME);
    const { keyframes } = timeline;

    expect(createKeyframeAtTime(keyframes, 2_000)).toMatchObject({ fadeOutAmount:0.5, intertitle:'I do it my way!' });
    expect(createKeyframeAtTime(keyframes, 3_500)).toMatchObject({ fadeOutAmount:1, intertitle:'I do it my way!' });
    expect(createKeyframeAtTime(keyframes, 5_000)).toMatchObject({ fadeOutAmount:0.5, intertitle:'I do it my way!' });
    expect(timeline.endTime).toBe(6_000);
    expect(createKeyframeAtTime(keyframes, timeline.endTime).intertitle).toBeNull();
  });

  it('steps the last ordered URL at each boundary while retaining superseded asset references', () => {
    const { timeline, activityBackgroundImageUrls, backgroundImageUrl } = loadValidLevelForTest(backgroundItinerary, FILENAME);
    const first = '/assets/backgrounds/New Hall.PNG';
    const second = '/assets/backgrounds/Courtyard.png';
    const { keyframes } = timeline;

    expect(backgroundImageUrl).toBe('/assets/backgrounds/Initial.png');
    expect(activityBackgroundImageUrls).toEqual(['/assets/backgrounds/Superseded.png', first, second]);
    expect(keyframes.find(frame => frame.time === 4_000)?.backgroundImageUrl).toBe(first);
    expect(keyframes.find(frame => frame.time === 5_000)?.backgroundImageUrl).toBe(second);
    expect(createKeyframeAtTime(keyframes, 6_250).backgroundImageUrl).toBe(second);
    expect(createKeyframeAtTime(keyframes, 4_999.5).backgroundImageUrl).toBe(first);
    expect(createKeyframeAtTime(keyframes, 3_000).backgroundImageUrl).toBe(first);
    expect(createKeyframeAtTime(keyframes, 2_999.5).backgroundImageUrl).toBeNull();
  });

  it('allows a change at fade-out completion without advancing time or changing the implied character', () => {
    const text = levelText.replace(TELEPORT_LINE, ': set background to "  New Hall.PNG  "');
    const { timeline } = loadValidLevelForTest(text, FILENAME);
    const samI = timeline.characterIdToI.sam;

    expect(createCharacterKeyframeAtTime(timeline.keyframes, samI, 3_000).facingDirection).toBe('left');
    expect(timeline.endTime).toBe(5_000);
  });

  it('accepts the form without to during an opening blackout', () => {
    const text = levelText.replace('0:00:00 Sam goes (90%)', '0:00:00 set background "New Hall.PNG"')
      .replace('0:00:01 fade out', '0:00:01 fade in slowly')
      .replace(TELEPORT_LINE, '').replace(': faces left', '').replace(': fade in', '');

    expect(loadValidLevelForTest(text, FILENAME).timeline.keyframes[0].fadeOutAmount).toBe(1);
  });

  it('rejects unsupported settings', () => {
    const line = ': set music "Theme.ogg"';

    _expectErrorAtLine(levelText.replace(TELEPORT_LINE, line), line, 'Expected "intertitle" or "background"');
  });

  it('requires a quoted filename', () => {
    const line = ': set background Hall.png';

    _expectErrorAtLine(levelText.replace(TELEPORT_LINE, line), line, 'Expected quote-enclosed text');
  });

  it('rejects paths as filenames', () => {
    const line = ': set background to "../Hall.png"';

    _expectErrorAtLine(levelText.replace(TELEPORT_LINE, line), line, 'set background must be a filename, not a path or URL');
  });

  it('rejects a blank filename', () => {
    const line = ': set background "   "';

    _expectErrorAtLine(levelText.replace(TELEPORT_LINE, line), line, 'set background must be a filename');
  });

  it('rejects a change while the scene is visible', () => {
    const line = '0:00:00 set background "Hall.png"';
    const text = levelText.replace('0:00:00 Sam goes (90%)', line).replace(TELEPORT_LINE, '');

    _expectErrorAtLine(text, line, BLACKOUT_ERROR);
  });

  it('rejects a change before fade out finishes', () => {
    const line = '0:00:02 set background "Hall.png"';

    _expectErrorAtLine(levelText.replace(TELEPORT_LINE, line), line, BLACKOUT_ERROR);
  });

  it('rejects a same-time change when fade in is authored first', () => {
    const line = '0:00:03 set background "Hall.png"';
    const text = levelText.replace(TELEPORT_LINE, '0:00:03 fade in')
      .replace(': faces left', '').replace(': fade in', line);

    _expectErrorAtLine(text, line, BLACKOUT_ERROR);
  });

  it('rejects a change during an unfinished fade in', () => {
    const line = '0:00:04 set background "Hall.png"';
    const text = levelText.replace(TELEPORT_LINE, '0:00:03 fade in slowly')
      .replace(': faces left', '').replace(': fade in', line);

    _expectErrorAtLine(text, line, BLACKOUT_ERROR);
  });
});