import { describe, expect, it } from "vitest";
import BrickLayout from "./BrickLayout";
import type BrickRef from "./types/BrickRef";

describe("BrickLayout iteration", () => {
  it("yields bricks in paint order across sparse layers", () => {
    const layout = new BrickLayout();
    const upperBrick = layout.addBrick(0, 3, 0);
    const frontBrick = layout.addBrick(0, 0, 1);
    const leftBrick = layout.addBrick(0, 0, 0);
    const rightBrick = layout.addBrick(1, 0, 0);

    const paintedBricks:BrickRef[] = [];
    for (const brick of layout) paintedBricks.push(brick);

    expect(paintedBricks).toEqual([rightBrick, leftBrick, frontBrick, upperBrick]);
  });
});