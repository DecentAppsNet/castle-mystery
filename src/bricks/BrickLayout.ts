import { assert } from "decent-portal";
import BrickLayer, { createDefaultBrickLayer } from "./types/BrickLayer";
import { addBrickToLayer, areBrickCoordinatesValid, findBricksInLayerCuboid, removeBrickFromLayer } from "./brickUtil";
import BrickKind from "./types/BrickKind";
import Brick from "./types/Brick";
import { rand } from "@/common/randUtil";
import BrickRef from "./types/BrickRef";

class BrickLayout implements Iterable<BrickRef> {
  private readonly _layers = new Map<number, BrickLayer>();
  private _layersInPaintOrder:BrickLayer[] = [];

  constructor(private readonly _horizontalDepthShift:number = 0.5, private readonly _verticalDepthShift:number = 0.5) {
    assert(_horizontalDepthShift > 0 && _horizontalDepthShift < 1);
    assert(_verticalDepthShift > 0 && _verticalDepthShift < 1);
  }

  *[Symbol.iterator]():IterableIterator<BrickRef> {
    for (const layer of this._layersInPaintOrder) {
      yield* layer.bricks;
    }
  }

  private _getOrAddLayer(y:number):BrickLayer {
    const existingLayer = this._layers.get(y);
    if (existingLayer) return existingLayer;

    const layer = createDefaultBrickLayer();
    this._layers.set(y, layer);
    this._layersInPaintOrder = [...this._layers]
      .sort(([firstY], [secondY]) => secondY - firstY)
      .map(([, brickLayer]) => brickLayer);
    return layer;
  }

  findBricksInCuboid(x:number, y:number, z:number, width:number, depth:number):Brick[] {
    assert(areBrickCoordinatesValid(x, y, z, width, depth));
    const layer = this._layers.get(y);
    if (!layer) return [];
    return findBricksInLayerCuboid(layer, x, z, width, depth);
  }

  isCuboidEmpty(x:number, y:number, z:number, width:number, depth:number):boolean {
    assert(areBrickCoordinatesValid(x, y, z, width, depth));
    const layer = this._layers.get(y);
    if (!layer) return true;
    return findBricksInLayerCuboid(layer, x, z, width, depth, false).length === 0;
  }

  addBrick(x:number, y:number, z:number, width:number = 1, depth:number = 1, kind:BrickKind = 'limestone'):BrickRef {
    assert(areBrickCoordinatesValid(x, y, z, width, depth));
    // The problem below is really a debug error, but safer to do a runtime check rather than an assertion that compiles out.
    if (!this.isCuboidEmpty(x, y, z, width, depth)) throw Error(`At least one existing brick overlaps brick placement at (${x},${y},${z}).`);
    const brick:Brick = { x, y, z, width, depth, kind, randomSalt:rand(), drawOffsetX:0, drawOffsetY:0, drawOffsetZ:0 };
    const layer = this._getOrAddLayer(y);
    addBrickToLayer(brick, layer, this._horizontalDepthShift, this._verticalDepthShift);
    return brick;
  }

  setBrickDrawOffsets(brick:BrickRef, drawOffsetX:number, drawOffsetY:number, drawOffsetZ:number) {
    const writable = brick as Brick;
    writable.drawOffsetX = drawOffsetX;
    writable.drawOffsetY = drawOffsetY;
    writable.drawOffsetZ = drawOffsetZ;
  }

  removeBrick(brick:BrickRef) {
    assert(areBrickCoordinatesValid(brick.x, brick.y, brick.z, brick.width, brick.depth));
    const layer = this._layers.get(brick.y);
    if (!layer) return;
    removeBrickFromLayer(brick, layer);
  }

  moveBrick(brick:BrickRef, x:number, y:number, z:number) {
    assert(areBrickCoordinatesValid(x, y, z, brick.width, brick.depth));
    this.removeBrick(brick);
    if (!this.isCuboidEmpty(x, y, z, brick.width, brick.depth)) throw Error(`At least one existing brick overlaps brick placement at (${x},${y},${z}).`);
    const layer = this._getOrAddLayer(y);
    const writable = brick as Brick;
    writable.x = x; writable.y = y; writable.z = z;
    addBrickToLayer(brick, layer, this._horizontalDepthShift, this._verticalDepthShift);
  }
}

export default BrickLayout;