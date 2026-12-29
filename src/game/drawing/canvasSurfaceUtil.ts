/* This module groups scratch-canvas creation helpers used by cached drawing surfaces and other offscreen rendering.
  If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

import { assert, assertNonNullable } from "decent-portal";
import { findMetaTimeNow } from "../metaTimeUtil";

let nextSurfaceId = 0;

export function createScratchCanvas(width:number, height:number):HTMLCanvasElement|OffscreenCanvas {
  assert(Number.isFinite(width) && width > 0);
  assert(Number.isFinite(height) && height > 0);
  const resolvedWidth = Math.round(width);
  const resolvedHeight = Math.round(height);
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(resolvedWidth, resolvedHeight);
  const canvas = document.createElement('canvas');
  canvas.width = resolvedWidth;
  canvas.height = resolvedHeight;
  assertNonNullable(canvas); // Anomalous fatal condition or debug error.
  return canvas;
}

export function getScratchCanvasContext2d(canvas:HTMLCanvasElement|OffscreenCanvas,
    willReadFrequently:boolean = false):CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D {
  // The literal context ID guarantees a 2D result despite the combined canvas overloads.
  const options = willReadFrequently ? { willReadFrequently:true } : undefined;
  const context = canvas.getContext('2d', options) as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D|null;
  if (context === null) throw new Error('Could not create scratch canvas 2D context');
  return context;
}

export function logCachedCanvasContextEvents(context:CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D,
  cacheKind:string, cacheKey:string, isCurrent:() => boolean):void {
  const { canvas } = context;
  const surfaceId = ++nextSurfaceId;
  function _log(event:Event):void {
    const { width, height } = canvas;
    const details = { eventType:event.type, metaTime:findMetaTimeNow(), cacheKind, cacheKey, surfaceId,
      width, height, isCurrent:isCurrent(), isContextLost:context.isContextLost?.() ?? null };
    if (event.type === 'contextlost') {
      console.warn('[cached canvas context]', details);
      return;
    }
    try {
      const { data } = context.getImageData(0, 0, width, height);
      const allBytesZero = data.every(value => value === 0);
      const allAlphaZero = allBytesZero || !data.some((value, index) => index % 4 === 3 && value !== 0);
      console.warn('[cached canvas context]', { ...details, allBytesZero, allAlphaZero });
    } catch (error) {
      console.warn('[cached canvas context]', { ...details, readbackError:String(error) });
    }
  }
  canvas.addEventListener('contextlost', _log);
  canvas.addEventListener('contextrestored', _log);
}