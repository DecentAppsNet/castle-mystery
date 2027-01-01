import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { drawCharacterPopover, drawObscuredActiveCharacter, getCharacterCanvasRect } from '../characterDrawUtil';
import { drawPopover } from '../popoverDrawUtil';
import { drawEmitBubble } from '../characters/characterBubbleDrawUtil';
import { ImageSet } from '@/imageLoading';
import { createDefaultCharacter } from '@/game/types/Character';
import { createDefaultItem } from '@/game/types/Item';
import { createDefaultRoom } from '@/game/types/Room';
import type ScalingFactors from '@/game/types/ScalingFactors';
import { stubOffscreenCanvas } from '@/game/test/stubOffscreenCanvas';
import { createRoomContentDisplayLayout } from '@/game/roomContentDisplayPositionUtil';
import { createDefaultCharacterBody, replaceHeadImage } from '@/game/characterBody';

vi.mock('../popoverDrawUtil', () => ({ drawPopover:vi.fn() }));

const SCALING_FACTORS:ScalingFactors = {
  sourceX:0,
  sourceY:0,
  sourceWidth:100,
  sourceHeight:100,
  scaleX:1,
  translateX:0,
  scaleY:1,
  translateY:0,
  roomFontHeight:12,
  roomLineWidth:10,
  unclampedRoomLineWidth:10,
  destWidth:100,
  destHeight:100
};

describe('characterDrawUtil', () => {
  beforeEach(() => {
    stubOffscreenCanvas();
    vi.stubGlobal('window', { location:{ pathname:'/castle-mystery/' } });
    vi.stubGlobal('fetch', vi.fn(async () => new Response(new Blob())));
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width:120, height:120 })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  describe('drawCharacterPopover()', () => {
    it.each([
      { isVisible:true, carryText:'Carrying 1 other hidden item.' },
      { isVisible:false, carryText:'Carrying nothing.' }
    ])('omits invisible items when the other items have isVisible=$isVisible', ({ isVisible, carryText }) => {
      const character = {
        ...createDefaultCharacter(),
        effects:[],
        description:'Test character',
        items:[
          { ...createDefaultItem(), id:'pocket-item', isVisible },
          { ...createDefaultItem(), id:'invisible-pocket-item', isVisible:false }
        ],
        leftHandItem:{ ...createDefaultItem(), title:'Invisible hand item', isVisible:false },
        rightHandItem:{ ...createDefaultItem(), title:'Hand item', isVisible }
      };

      drawCharacterPopover(character, SCALING_FACTORS, {} as CanvasRenderingContext2D, 0, new ImageSet(), true, new Set());

      expect(drawPopover).toHaveBeenCalledWith(expect.objectContaining({
        bodyEntries:[
          { type:'text', text:character.description },
          ...(isVisible ? [
            { type:'separator' },
            expect.objectContaining({ type:'imageTextRow', text:'Hand item (right hand)|' })
          ] : []),
          { type:'separator' },
          { type:'text', text:carryText }
        ]
      }));
    });
  });

  describe('getCharacterCanvasRect()', () => {
    it('raises the rendered rect when a room item stack shares the character square', () => {
      const room = {
        ...createDefaultRoom(),
        rect:{ x:0, y:0, width:40, height:30 },
        items:[
          { ...createDefaultItem(), id:'crate', position:{ x:12.5, y:29.999, z:0.5 } },
          { ...createDefaultItem(), id:'box', position:{ x:12.5, y:29.999, z:0.5 } }
        ]
      };
      const character = {
        ...createDefaultCharacter(),
        position:{ x:12.5, y:29.999, z:0.5 }
      };

      const displayPosition = createRoomContentDisplayLayout(room, [character])
        .characterLayoutById.get(character.id)!.displayPosition;
      const floorRect = getCharacterCanvasRect(character, character.position, SCALING_FACTORS, 0);
      const stackedRect = getCharacterCanvasRect(character, displayPosition, SCALING_FACTORS, 0);

      expect(stackedRect.y).toBeLessThan(floorRect.y);
      expect(stackedRect.height).toBe(floorRect.height);
    });
  });

  describe('drawObscuredActiveCharacter()', () => {
    it('keeps the obscured head silhouette fixed regardless of the active character facing direction', async () => {
      const room = { ...createDefaultRoom(), rect:{ x:0, y:0, width:20, height:20 }, title:'Test Room' };
      const imageSet = new ImageSet();
      await imageSet.loadImage('/assets/bodies/test.png');

      const rightFacingScales = _drawObscuredAndCaptureScales({
        ...createDefaultCharacter(),
        rootBodyPart:replaceHeadImage(createDefaultCharacterBody(), '/assets/bodies/test.png'),
        facingDirection:'right'
      }, room, imageSet);
      const leftFacingScales = _drawObscuredAndCaptureScales({
        ...createDefaultCharacter(),
        rootBodyPart:replaceHeadImage(createDefaultCharacterBody(), '/assets/bodies/test.png'),
        facingDirection:'left'
      }, room, imageSet);

      expect(rightFacingScales).not.toContainEqual([-1, 1]);
      expect(leftFacingScales).not.toContainEqual([-1, 1]);
    });
  });

  describe('drawEmitBubble()', () => {
    it('keeps the text layout fixed while the bubble chrome shrinks to normal size', () => {
      const fillTextCalls:{ text:string, x:number, y:number }[] = [];
      const rectCalls:{ left:number, top:number, width:number, height:number }[] = [];
      const context = {
        save() {},
        restore() {},
        beginPath() {},
        fill() {},
        stroke() {},
        measureText(text:string) { return { width:text.length * 6 }; },
        fillText(text:string, x:number, y:number) { fillTextCalls.push({ text, x, y }); },
        rect(left:number, top:number, width:number, height:number) { rectCalls.push({ left, top, width, height }); },
        canvas:{ width:200, height:200 },
        lineWidth:0,
        strokeStyle:'',
        fillStyle:'',
        textAlign:'left',
        textBaseline:'alphabetic',
        font:''
      } as unknown as CanvasRenderingContext2D;

      drawEmitBubble({ plainText:'Hello', spans:[] }, 100, 80, SCALING_FACTORS, context, 1_000, 1_000, 0);
      drawEmitBubble({ plainText:'Hello', spans:[] }, 100, 80, SCALING_FACTORS, context, 1_000, 1_300, 300);

      expect(fillTextCalls[0]).toEqual(fillTextCalls[1]);
      expect(fillTextCalls[0]).toEqual({ text:'Hello', x:100, y:40 });
      expect(rectCalls[0].width).toBeGreaterThan(rectCalls[1].width);
      expect(rectCalls[0].height).toBeGreaterThan(rectCalls[1].height);
    });
  });
});

function _drawObscuredAndCaptureScales(character:ReturnType<typeof createDefaultCharacter>, room:ReturnType<typeof createDefaultRoom>, imageSet:ImageSet):[number, number][] {
  const scales:[number, number][] = [];
  const context = {
    save() {},
    restore() {},
    translate() {},
    scale(x:number, y:number) { scales.push([x, y]); },
    drawImage() {},
    beginPath() {},
    ellipse() {},
    fill() {},
    measureText(text:string) { return { width:text.length * 6 }; },
    lineWidth:0,
    strokeStyle:'',
    fillStyle:'',
    textAlign:'left',
    textBaseline:'alphabetic',
    font:''
  } as unknown as CanvasRenderingContext2D;

  drawObscuredActiveCharacter(room, character, SCALING_FACTORS, context, imageSet);
  return scales;
}