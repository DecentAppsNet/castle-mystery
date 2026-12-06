import { afterEach, describe, expect, it } from 'vitest';
import { clearSeed, setSeed } from '@/common/randUtil';
import { createFrederickMotion, updateFrederickMotion } from '../frederickMotion';

describe('Frederick title motion', () => {
  afterEach(clearSeed);

  it('walks to different tower positions and stops to idle or hold his arm out', () => {
    setSeed(1);
    const motion = createFrederickMotion();
    const stops = new Set<string>();
    const directions = new Set<string>();

    for (let trip = 0; trip < 20; trip++) {
      const departure = motion.to;
      updateFrederickMotion(motion, motion.duration);
      expect(motion.action).toBe('walk');
      expect(motion.from).toBe(departure);
      expect(motion.to).not.toBe(departure);
      expect(motion.to).toBeGreaterThan(0);
      expect(motion.to).toBeLessThan(1);
      expect(motion.facingDirection).toBe(motion.to < departure ? 'left' : 'right');
      directions.add(motion.facingDirection);

      const destination = motion.to;
      updateFrederickMotion(motion, motion.duration);
      expect(motion.from).toBe(destination);
      expect(motion.to).toBe(destination);
      stops.add(motion.action);
    }

    expect(stops).toEqual(new Set(['idle', 'holdArm']));
    expect(directions).toEqual(new Set(['left', 'right']));
  });
});