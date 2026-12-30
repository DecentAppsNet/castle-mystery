import { describe, expect, it, vi } from 'vitest';

import { calcScalingFactorsForRect, canvasToGamePosition } from '@/game/drawing/drawUtil';
import { getItemCanvasRectInRoom, getItemHoverRect } from '@/game/drawing/itemDrawUtil';
import { createGameState } from '@/game/gameUtil';
import levelText from '@/game/__tests__/fixtures/discovery-state.md?raw';
import { createRoomContentDisplayLayout } from '@/game/roomContentDisplayPositionUtil';
import { createCharacterKeyframeForTest } from '@/game/test/keyframeTestUtil';
import { createInitialTimelineSnapshot } from '@/game/timeline';
import { createDefaultCharacter } from '@/game/types/Character';
import { createDefaultItem } from '@/game/types/Item';
import { createDefaultRoom } from '@/game/types/Room';
import Timeline from '@/game/types/Timeline';
import { loadValidLevelForTest } from '@/levelLoading/__tests__/testLevelUtil';
import { findHoveredItem, findHoveredVisibleContent } from '../hoverStateUtil';
import { updateGameStateForMouseMove } from '../mouseMoveHandler';
import PlayerEventType from '../types/PlayerEventType';

describe('hoverStateUtil', () => {
  describe('updateGameStateForMouseMove()', () => {
    it('hovers a scaled item beyond the active room bounds before level completion', () => {
      const state = createGameState(loadValidLevelForTest(levelText));
      const room = state.timelineSnapshot.activeRoom;
      state.scalingFactors = calcScalingFactorsForRect(room.rect, 1000, 800);
      vi.spyOn(state.imageSet, 'findImage').mockReturnValue({
        image:{ width:256, height:256, close() {} }, punchMaskImage:null,
        visibleSourceRect:{ x:20, y:30, width:200, height:170 }, occupancyGrid:null
      });
      const position = { x:room.rect.x + room.rect.width / 2, y:room.rect.y + room.rect.height - 0.1, z:0.85 };
      const item = { ...createDefaultItem(), id:'scaled-item', description:'Interactive.', position, imageScale:0.5 };
      const targetRoom = { ...room, items:[item] };
      const layout = createRoomContentDisplayLayout(targetRoom, []);
      const displayPosition = layout.itemLayoutById.get(item.id)?.displayPosition;
      expect(displayPosition).toBeDefined();
      const rect = getItemCanvasRectInRoom(item, displayPosition!, state.scalingFactors, state.imageSet);
      const [gameX, gameY] = canvasToGamePosition(rect.x + rect.width / 2, rect.y + rect.height / 2, state.scalingFactors);

      expect(gameY).toBeGreaterThan(room.rect.y + room.rect.height);
      const hoverState = { ...state, isLevelComplete:false, baseRooms:[targetRoom],
        timelineSnapshot:{ ...state.timelineSnapshot, activeRoom:targetRoom, rooms:[targetRoom], characters:[] } };
      hoverState.discoveryState.discoveredRoomIds.add(room.id);
      updateGameStateForMouseMove(hoverState, [], { type:PlayerEventType.MOUSEMOVE, x:gameX, y:gameY });

      expect(hoverState.hoveredItemId).toBe(item.id);
    });

    it('hovers a scaled item beyond its room bounds after level completion', () => {
      const state = createGameState(loadValidLevelForTest(levelText));
      const room = state.timelineSnapshot.activeRoom;
      state.scalingFactors = calcScalingFactorsForRect(room.rect, 1000, 800);
      vi.spyOn(state.imageSet, 'findImage').mockReturnValue({
        image:{ width:256, height:256, close() {} }, punchMaskImage:null,
        visibleSourceRect:{ x:20, y:30, width:200, height:170 }, occupancyGrid:null
      });
      const position = { x:room.rect.x + room.rect.width / 2, y:room.rect.y + room.rect.height - 0.1, z:0.85 };
      const item = { ...createDefaultItem(), id:'scaled-item', description:'Interactive.', position, imageScale:0.5 };
      const targetRoom = { ...room, items:[item] };
      const layout = createRoomContentDisplayLayout(targetRoom, []);
      const displayPosition = layout.itemLayoutById.get(item.id)?.displayPosition;
      expect(displayPosition).toBeDefined();
      const rect = getItemCanvasRectInRoom(item, displayPosition!, state.scalingFactors, state.imageSet);
      const [gameX, gameY] = canvasToGamePosition(rect.x + rect.width / 2, rect.y + rect.height / 2, state.scalingFactors);

      expect(gameY).toBeGreaterThan(room.rect.y + room.rect.height);
      const hoverState = { ...state, isLevelComplete:true, baseRooms:[targetRoom],
        timelineSnapshot:{ ...state.timelineSnapshot, activeRoom:targetRoom, rooms:[targetRoom], characters:[] } };
      hoverState.discoveryState.discoveredRoomIds.add(room.id);
      updateGameStateForMouseMove(hoverState, [], { type:PlayerEventType.MOUSEMOVE, x:gameX, y:gameY });

      expect(hoverState.hoveredItemId).toBe(item.id);
    });
  });

  describe('findHoveredVisibleContent()', () => {
    it('hits an interactive item behind an overlapping decorative item', () => {
      const state = createGameState(loadValidLevelForTest(levelText));
      const room = state.timelineSnapshot.activeRoom;
      state.scalingFactors = calcScalingFactorsForRect(room.rect, 1000, 1000);
      vi.spyOn(state.imageSet, 'findImage').mockReturnValue({
        image:{ width:256, height:512, close() {} }, punchMaskImage:null, visibleSourceRect:null, occupancyGrid:null
      });
      const position = { x:room.rect.x + room.rect.width / 2, y:room.rect.y + room.rect.height, z:0.5 };
      const backItem = { ...createDefaultItem(), id:'behind', description:'Interactive.', position };
      const frontItem = { ...backItem, id:'in-front' };
      const rect = getItemHoverRect(backItem, position, state.scalingFactors, state.imageSet);
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 4;

      state.timelineSnapshot.activeRoom = { ...room, items:[backItem, frontItem] };
      expect(findHoveredVisibleContent(state, [], x, y))
        .toMatchObject({ type:'item', item:{ id:frontItem.id } });
      state.timelineSnapshot.activeRoom = { ...room, items:[backItem, { ...frontItem, description:'' }] };
      expect(findHoveredVisibleContent(state, [], x, y))
        .toMatchObject({ type:'item', item:{ id:backItem.id } });
    });
  });

  describe('findHoveredItem()', () => {
    it('does not resolve a retained hover ID to an invisible item without a layout', () => {
      const item = { ...createDefaultItem(), description:'An interactive item.', isVisible:false };
      const room = { ...createDefaultRoom(), items:[item] };

      expect(createRoomContentDisplayLayout(room, []).itemLayoutById.has(item.id)).toBe(false);
      expect(findHoveredItem([room], item.id, false, new Set([room.id]))).toBeNull();
    });

    it('keeps retained hover targets consistent with layouts when repeatedly seeking in both directions', () => {
      const item = { ...createDefaultItem(), description:'An interactive item.' };
      const room = { ...createDefaultRoom(), rect:{ x:0, y:0, width:10, height:10 }, items:[item] };
      const character = { ...createDefaultCharacter(), position:{ x:5, y:5, z:0 } };
      const characters = [{ ...createCharacterKeyframeForTest(), position:character.position }];
      const timeline:Timeline = {
        startTime:1000, endTime:2000,
        characterIds:[character.id], characterIdToI:{ [character.id]:0 }, roomIdToI:{ [room.id]:0 }, fadeMarkerTimes:[],
        keyframes:[
          { time:1000, characters, rooms:[{ items:[item], exits:[] }],
            fadeOutAmount:0, intertitle:null, backgroundImageUrl:null },
          { time:2000, characters, rooms:[{ items:[{ ...item, isVisible:false }], exits:[] }],
            fadeOutAmount:0, intertitle:null, backgroundImageUrl:null }
        ]
      };

      for (const time of [1000, 2000, 1500, 2000, 1000, 2000, 1000]) {
        const snapshot = createInitialTimelineSnapshot([character], [room], timeline, character.id, time, new Set());
        const target = findHoveredItem(snapshot.rooms, item.id, false, new Set([room.id]));
        const layout = createRoomContentDisplayLayout(snapshot.rooms[0], []);

        expect(target !== null).toBe(time < 2000);
        if (target) expect(layout.itemLayoutById.has(target.item.id)).toBe(true);
      }
    });
  });
});