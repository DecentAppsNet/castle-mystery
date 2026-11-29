import { describe, expect, it } from "vitest";
import BrickLayout from "./BrickLayout";
import type BrickRef from "./types/BrickRef";

describe("BrickLayout iteration", () => {
  it("yields higher layers first and preserves paint order within each layer", () => {
    const layout = new BrickLayout();
    const frontBrick = layout.addBrick(0, 0, 1);
    const leftBrick = layout.addBrick(0, 0, 0);
    const rightBrick = layout.addBrick(1, 0, 0);
    const lowestLayerBrick = layout.addBrick(0, -4, 0);
    const higherLayerBrick = layout.addBrick(0, 3, 0);
    const lowerLayerBrick = layout.addBrick(0, -1, 0);

    const paintedBricks:BrickRef[] = [];
    for (const brick of layout) paintedBricks.push(brick);

    expect(paintedBricks).toEqual([higherLayerBrick, rightBrick, leftBrick, frontBrick, lowerLayerBrick, lowestLayerBrick]);
  });

  it("moves, finds, and removes bricks on negative layers", () => {
    const layout = new BrickLayout();
    const brick = layout.addBrick(0, 0, 0);

    layout.moveBrick(brick, 0, -2, 0);

    expect([...layout]).toEqual([brick]);
    expect(layout.isCuboidEmpty(0, 0, 0, 1, 1)).toBe(true);
    expect(layout.findBricksInCuboid(0, -2, 0, 1, 1)).toEqual([brick]);

    layout.removeBrick(brick);
    expect(layout.isCuboidEmpty(0, -2, 0, 1, 1)).toBe(true);
    expect([...layout]).toEqual([]);
  });

  it("paints a deep left brick after a wide right brick that it occludes", () => {
    const layout = new BrickLayout(0.5, 0.25);
    const leftBrick = layout.addBrick(0, 0, 0, 1, 2);
    const rightBrick = layout.addBrick(1, 0, 1, 2, 1);

    expect([...layout]).toEqual([rightBrick, leftBrick]);
  });

  it("updates paint order after a move and preserves it after removal", () => {
    const layout = new BrickLayout();
    const rightBrick = layout.addBrick(1, 0, 1);
    const movingBrick = layout.addBrick(1, 0, 0);

    expect([...layout]).toEqual([movingBrick, rightBrick]);

    layout.moveBrick(movingBrick, 0, 0, 1);
    expect([...layout]).toEqual([rightBrick, movingBrick]);

    layout.removeBrick(rightBrick);
    expect([...layout]).toEqual([movingBrick]);
  });

  it("checks occupancy up to the far edge of a brick away from z zero", () => {
    const layout = new BrickLayout();
    const brick = layout.addBrick(0, 0, 3, 1, 2);

    expect(layout.findBricksInCuboid(0, 0, 2, 1, 4)).toEqual([brick]);
    expect(() => layout.addBrick(0, 0, 4)).toThrow(/overlaps/);
    expect(layout.isCuboidEmpty(0, 0, 5, 1, 1)).toBe(true);
  });

  it("sets fractional draw offsets without changing occupancy or paint order", () => {
    const layout = new BrickLayout();
    const frontBrick = layout.addBrick(0, 0, 1);
    const backBrick = layout.addBrick(0, 0, 0);

    expect(backBrick).toMatchObject({ drawOffsetX:0, drawOffsetY:0, drawOffsetZ:0 });
    layout.setBrickDrawOffsets(backBrick, 0.25, -2.5, 3.75);

    expect(backBrick).toMatchObject({ x:0, y:0, z:0, drawOffsetX:0.25, drawOffsetY:-2.5, drawOffsetZ:3.75 });
    expect(layout.findBricksInCuboid(0, 0, 0, 1, 1)).toEqual([backBrick]);
    expect([...layout]).toEqual([backBrick, frontBrick]);
  });
});