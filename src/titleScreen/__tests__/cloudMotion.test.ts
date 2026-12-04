import { afterEach, describe, expect, it } from 'vitest';
import { clearSeed, setSeed } from '@/common/randUtil';
import { createCloudMotion, updateCloudMotion } from '../cloudMotion';

describe('cloud motion', () => {
  afterEach(clearSeed);

  it('drifts in either direction without a pointer', () => {
    setSeed(7);
    const left = createCloudMotion({ x:1, y:.5, width:1, height:.2 });
    setSeed(1);
    const right = createCloudMotion({ x:1, y:.5, width:1, height:.2 });

    updateCloudMotion(left, .1, 4, null);
    updateCloudMotion(right, .1, 4, null);

    expect(left.rect.x).toBeLessThan(1);
    expect(right.rect.x).toBeGreaterThan(1);
  });

  it('escapes right when entered on the left half', () => {
    setSeed(7);
    const cloud = createCloudMotion({ x:1, y:.5, width:1, height:.2 });

    updateCloudMotion(cloud, .1, 4, [1.25, .6]);

    expect(cloud.rect.x).toBeGreaterThan(1);
    expect(cloud.rect.y).toBe(.5);
  });

  it('escapes left when entered on the right half', () => {
    setSeed(1);
    const cloud = createCloudMotion({ x:1, y:.5, width:1, height:.2 });

    updateCloudMotion(cloud, .1, 4, [1.75, .6]);

    expect(cloud.rect.x).toBeLessThan(1);
  });

  it('can separate clouds with identical drift when both escape', () => {
    setSeed(1);
    const first = createCloudMotion({ x:1, y:.5, width:1, height:.2 });
    setSeed(1);
    const second = createCloudMotion({ x:1, y:.5, width:1, height:.2 });

    updateCloudMotion(first, .1, 4, [1.25, .6]);
    updateCloudMotion(second, .1, 4, [1.25, .6]);

    expect(first.rect.x).not.toBeCloseTo(second.rect.x, 6);
  });

  it('slows to ordinary drift while the pointer stays inside', () => {
    setSeed(1);
    const cloud = createCloudMotion({ x:1, y:.5, width:1, height:.2 });
    const pointer:[number, number] = [1.4, .6];

    updateCloudMotion(cloud, .1, 4, null);
    const ordinaryDistance = cloud.rect.x - 1;
    const entryX = cloud.rect.x;
    updateCloudMotion(cloud, .1, 4, pointer);
    expect(cloud.rect.x - entryX).toBeGreaterThan(ordinaryDistance);

    for (let frame = 0; frame < 10; frame++) updateCloudMotion(cloud, .1, 4, pointer);
    expect(cloud.rect.x).toBeLessThan(pointer[0]);
    const settledX = cloud.rect.x;
    updateCloudMotion(cloud, .1, 4, pointer);
    expect(cloud.rect.x - settledX).toBeCloseTo(ordinaryDistance, 8);
  });

  it('waits three seconds after drifting off the left edge, then returns inward', () => {
    setSeed(7);
    const cloud = createCloudMotion({ x:-.999, y:.5, width:1, height:.2 });

    updateCloudMotion(cloud, .1, 4, null);
    expect(cloud.rect.x + cloud.rect.width).toBeLessThanOrEqual(0);
    updateCloudMotion(cloud, 2.5, 4, null);
    expect(cloud.rect.x + cloud.rect.width).toBeLessThanOrEqual(0);
    updateCloudMotion(cloud, .5, 4, null);
    updateCloudMotion(cloud, 0, 4, null);
    updateCloudMotion(cloud, .1, 4, null);
    expect(cloud.rect.x + cloud.rect.width).toBeGreaterThan(0);
    expect(cloud.rect.x).toBeLessThan(0);
  });

  it('waits three seconds after escaping off the right edge, then returns inward', () => {
    setSeed(7);
    const cloud = createCloudMotion({ x:3.99, y:.5, width:1, height:.2 });

    updateCloudMotion(cloud, .1, 4, [3.995, .6]);
    expect(cloud.rect.x).toBeGreaterThanOrEqual(4);
    updateCloudMotion(cloud, 2.9, 4, null);
    expect(cloud.rect.x).toBeGreaterThanOrEqual(4);
    updateCloudMotion(cloud, .2, 4, null);
    expect(cloud.rect.x).toBeLessThan(4);
    expect(cloud.rect.x + cloud.rect.width).toBeGreaterThan(4);
  });
});