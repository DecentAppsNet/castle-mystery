import { afterEach, expect, it, vi } from 'vitest';
import CanvasTimeSlider from '../CanvasTimeSlider';
import { calcBottomControlGeometry } from '../bottomControlGeometry';
import { drawTimeSlider } from '../timeSliderDrawUtil';
import type CanvasMarkerModel from '../types/CanvasMarkerModel';
import type Point from '@/game/types/Point';
import { createDefaultPlayerSettings } from '@/settings/types/PlayerSettings';

vi.mock('@/settings', () => ({ getPlayerSettings:() => createDefaultPlayerSettings() }));

afterEach(() => vi.unstubAllGlobals());

it('delays timeline hints and reports the target under the pointer', () => {
  vi.stubGlobal('Path2D', class {
    arc() {}
    closePath() {}
    lineTo() {}
    moveTo() {}
    roundRect() {}
  });
  const fillText = vi.fn();
  const context = {
    canvas:{ width:1000, height:800 }, globalAlpha:1,
    save:vi.fn(), restore:vi.fn(), resetTransform:vi.fn(), translate:vi.fn(), rotate:vi.fn(),
    drawImage:vi.fn(), fill:vi.fn(), stroke:vi.fn(), fillRect:vi.fn(), strokeRect:vi.fn(), strokeText:vi.fn(),
    fillText, measureText:() => ({ width:200 })
  } as unknown as CanvasRenderingContext2D;
  const slider = new CanvasTimeSlider();
  const { grooveStartX, grooveEndX, centerY, unit } = calcBottomControlGeometry(1000, 800);
  const x = (fraction:number) => grooveStartX + fraction * (grooveEndX - grooveStartX);
  const markers:CanvasMarkerModel = {
    roomEntryTimes:[200], speechRanges:[{ startTime:300, endTime:400 }], obscuredRanges:[], encounters:[
      { time:600, characterId:'first', skinId:'first-default', isSpeaking:false },
      { time:800, characterId:'first', skinId:'first-default', isSpeaking:false },
      { time:800, characterId:'second', skinId:'second-default', isSpeaking:false }
    ]
  };
  const draw = (pointer:Point|null, metaTime:number) => drawTimeSlider(context, 500,
    { startTime:0, endTime:1000, fadeMarkerTimes:[] }, null, {} as ImageBitmap, markers, () => null, slider, metaTime, pointer);
  const cases = [
    [[x(.5), centerY], 'The current point in time.'],
    [[x(.6), centerY + unit * .016], 'Encounters this person.'],
    [[x(.8), centerY + unit * .016], 'Encounters 2 people.'],
    [[x(.35), centerY - unit * .01], 'Speaks, thinks, or hears.'],
    [[x(.2), centerY], 'Enters a room.'],
    [[x(.1), centerY], 'Move to this earlier point in time.'],
    [[x(.9), centerY], 'Move to this later point in time.']
  ] as const;
  cases.forEach(([pointer, label], index) => {
    const start = index * 1000;
    fillText.mockClear();
    draw(null, start);
    draw(pointer, start);
    draw(pointer, start + 499);
    expect(fillText.mock.calls.some(([text]) => text === label)).toBe(false);
    draw(pointer, start + 500);
    expect(fillText.mock.calls.some(([text]) => text === label)).toBe(true);
  });

  fillText.mockClear();
  slider.isScrubbing = true;
  draw(cases[6][0], 7000);
  expect(fillText.mock.calls.some(([text]) => text === cases[6][1])).toBe(false);
});