import { expect, it } from 'vitest';
import { createKeyRepeatCheck } from '../keyRepeatUtil';

it('accepts the initial press immediately, then applies the first and subsequent repeat delays', () => {
  const shouldHandle = createKeyRepeatCheck();
  const press = (timeStamp:number, repeat:boolean) => shouldHandle({ code:'ArrowLeft', timeStamp, repeat });

  expect(press(100, false)).toBe(true);
  expect(press(449, true)).toBe(false);
  expect(press(450, true)).toBe(true);
  expect(press(539, true)).toBe(false);
  expect(press(540, true)).toBe(true);
});

it('tracks keys independently and restarts the delay on a fresh press', () => {
  const shouldHandle = createKeyRepeatCheck();

  expect(shouldHandle({ code:'ArrowLeft', timeStamp:0, repeat:false })).toBe(true);
  expect(shouldHandle({ code:'ArrowRight', timeStamp:200, repeat:false })).toBe(true);
  expect(shouldHandle({ code:'ArrowLeft', timeStamp:350, repeat:true })).toBe(true);
  expect(shouldHandle({ code:'ArrowRight', timeStamp:350, repeat:true })).toBe(false);
  expect(shouldHandle({ code:'ArrowLeft', timeStamp:360, repeat:false })).toBe(true);
  expect(shouldHandle({ code:'ArrowLeft', timeStamp:450, repeat:true })).toBe(false);
});