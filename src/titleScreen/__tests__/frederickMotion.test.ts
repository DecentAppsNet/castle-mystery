import { afterEach, describe, expect, it } from 'vitest';
import { clearSeed, setSeed } from '@/common/randUtil';
import { createFrederickMotion, getFrederickPosition, startFrederickLaunch, updateFrederickMotion } from '../frederickMotion';
import { updateFuriaLaunch, updateFuriaPerch } from '../furiaPerchMotion';
import type FuriaState from '../types/FuriaState';

describe('Frederick title motion', () => {
  afterEach(clearSeed);

  const tower = { xChr:.5, topChr:.25, widthChr:1 };
  const furia:FuriaState = { xCwr:.45, yChr:.3, facingDirection:'right', speedChrPerSecond:.3, action:'gliding' };

  it('walks toward the projected side even when Furia is currently on the other side', () => {
    setSeed(1);
    const motion = createFrederickMotion();
    updateFrederickMotion(motion, motion.duration, furia, 2, tower);
    expect(motion).toMatchObject({ action:'walk', facingDirection:'right' });
    expect(motion.to).toBeGreaterThan(motion.from);
    updateFrederickMotion(motion, motion.duration, furia, 2, tower);
    expect(motion.action).toBe('idle');
  });

  it('stops mid-walk without moving and raises his arm only for a qualifying approach', () => {
    const motion = createFrederickMotion();
    updateFrederickMotion(motion, motion.duration + 50, furia, 2, tower);
    const approach:FuriaState = { ...furia, xCwr:.47, yChr:.2, speedChrPerSecond:.19 };
    for (const miss of [{ ...approach, speedChrPerSecond:.3 }, { ...approach, yChr:.25 },
      { ...approach, xCwr:.2 }, { ...approach, facingDirection:'left' as const }]) {
      updateFrederickMotion(motion, 0, miss, 2, tower);
      expect(motion.action).toBe('walk');
    }
    const position = getFrederickPosition(motion);
    updateFrederickMotion(motion, 50, approach, 2, tower);
    expect(motion).toMatchObject({ action:'holdArm', facingDirection:'left' });
    expect(getFrederickPosition(motion)).toBe(position);
    updateFrederickMotion(motion, 50, furia, 2, tower);
    expect(motion.action).toBe('holdArm');
    expect(getFrederickPosition(motion)).toBe(position);
  });

  it('waits on the perch, then returns Furia to gliding before Frederick finishes launching', () => {
    const motion = createFrederickMotion();
    const approach:FuriaState = { ...furia, xCwr:.47, yChr:.2, speedChrPerSecond:.19 };
    updateFrederickMotion(motion, 0, approach, 2, tower);
    expect(motion.action).toBe('holdArm');
    const position = getFrederickPosition(motion);
    const perched:FuriaState = { ...approach, action:'perched', perchedMsecs:0, speedChrPerSecond:0 };
    const waiting = updateFuriaPerch(perched, 2999, [.48, .22]);
    expect(waiting.action).toBe('perched');
    const launching = updateFuriaPerch(waiting, 1, [.48, .22]);
    expect(launching.action).toBe('launching');
    if (launching.action !== 'launching') return;

    startFrederickLaunch(motion);
    const rising = updateFuriaLaunch(launching, 199, .1, motion.facingDirection);
    expect(rising.action).toBe('launching');
    if (rising.action !== 'launching') return;
    const gliding = updateFuriaLaunch(rising, 1, .1, motion.facingDirection);
    expect(gliding).toMatchObject({ action:'gliding', facingDirection:'left' });
    updateFrederickMotion(motion, 499, gliding, 2, tower);
    expect(motion.action).toBe('launching');
    updateFrederickMotion(motion, 1, gliding, 2, tower);
    expect(motion.action).toBe('idle');
    expect(getFrederickPosition(motion)).toBe(position);
  });
});