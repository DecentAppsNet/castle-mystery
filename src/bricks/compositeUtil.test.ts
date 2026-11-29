import { describe, expect, it } from "vitest";
import BrickLayout from "./BrickLayout";
import { addBrickFloorWithBrickSize } from "./compositeUtil";

describe("addBrickFloorWithBrickSize", () => {
  it.each([
    { brickWidth: 1, brickDepth: 1, offsetX: 0, offsetZ: 1, width: 1, depth: 1 },
    { brickWidth: 3, brickDepth: 3, offsetX: 0, offsetZ: 3, width: 1, depth: 3 },
    { brickWidth: 5, brickDepth: 2, offsetX: 0, offsetZ: 2, width: 2, depth: 2 },
    { brickWidth: 2, brickDepth: 5, offsetX: 2, offsetZ: 0, width: 2, depth: 2 },
  ])("fills the floor with $brickWidth x $brickDepth bricks", ({ brickWidth, brickDepth, offsetX, offsetZ, width, depth }) => {
    const layout = new BrickLayout();
    const floorX = -2, floorY = -1, floorZ = -3, floorWidth = 7, floorDepth = 7;
    addBrickFloorWithBrickSize(floorX, floorY, floorZ, floorWidth, floorDepth, brickWidth, brickDepth, layout);

    const bricks = [...layout];
    expect(bricks).toContainEqual(expect.objectContaining({ x: floorX, z: floorZ, width: brickWidth, depth: brickDepth }));
    expect(bricks).toContainEqual(expect.objectContaining({ x: floorX + offsetX, z: floorZ + offsetZ, width, depth }));
    for (const brick of bricks) {
      expect(brick.y).toBe(floorY);
      expect(brick.x).toBeGreaterThanOrEqual(floorX);
      expect(brick.z).toBeGreaterThanOrEqual(floorZ);
      expect(brick.x + brick.width).toBeLessThanOrEqual(floorX + floorWidth);
      expect(brick.z + brick.depth).toBeLessThanOrEqual(floorZ + floorDepth);
      expect(brick.width).toBeLessThanOrEqual(brickWidth);
      expect(brick.depth).toBeLessThanOrEqual(brickDepth);
    }
    expect(bricks.reduce((area, brick) => area + brick.width * brick.depth, 0)).toBe(floorWidth * floorDepth);
  });
});