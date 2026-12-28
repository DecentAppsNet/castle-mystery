import { describe, it, expect } from 'vitest';
import defaultLevelText from './fixtures/items/items-base.md?raw';
import itemPlacementText from './fixtures/items/items-placement.md?raw';
import numberedItemsText from './fixtures/items/items-numbered.md?raw';
import explicitNumberedItemsText from './fixtures/items/items-numbered-explicit.md?raw';
import numberedActivitiesText from './fixtures/items/items-numbered-activities.md?raw';
import { loadLevelForTest, loadValidLevelForTest, replaceSection } from './testLevelUtil';
import { resolveItemDefinition } from '../itemLoading';
import { createDefaultPosition } from '@/game/types/Position';
import { createKeyframeAtTime } from '@/game/timeline';

describe('loading levels - items', () => {
  describe('item image scale', () => {
    function expectInvalidImageScale(value:string):void {
      const { level, errors } = loadLevelForTest(itemPlacementText.replace('## Key\n', `## Key\n* imageScale=${value}\n`));
      expect(level).toBeNull();
      expect(errors.describeErrors()).toContain('Expected imageScale to be a percentage');
    }

    it('defaults omitted image scale to 100 percent', () => {
      const level = loadValidLevelForTest(itemPlacementText);
      expect(level.itemsById.get('key')?.imageScale).toBe(1);
    });

    it('normalizes an authored whole percentage', () => {
      const level = loadValidLevelForTest(itemPlacementText.replace('## Key\n', '## Key\n* imageScale=150\n'));
      expect(level.itemsById.get('key')?.imageScale).toBe(1.5);
    });

    it('normalizes a decimal percentage without rounding', () => {
      const level = loadValidLevelForTest(itemPlacementText.replace('## Key\n', '## Key\n* imageScale=94.72\n'));
      expect(level.itemsById.get('key')?.imageScale).toBeCloseTo(0.9472, 12);
    });

    it('accepts 1000 percent', () => {
      const level = loadValidLevelForTest(itemPlacementText.replace('## Key\n', '## Key\n* imageScale=1000\n'));
      expect(level.itemsById.get('key')?.imageScale).toBe(10);
    });

    it('rejects a blank value', () => expectInvalidImageScale(''));
    it('rejects a nonnumeric value', () => expectInvalidImageScale('large'));
    it('rejects a numeric prefix with trailing text', () => expectInvalidImageScale('150px'));
    it('rejects a non-decimal numeric literal', () => expectInvalidImageScale('0x10'));
    it('rejects a nonfinite value', () => expectInvalidImageScale('1e999'));
    it('rejects zero', () => expectInvalidImageScale('0'));
    it('rejects a negative percentage', () => expectInvalidImageScale('-50'));
    it('rejects a percentage that normalizes to zero', () => expectInvalidImageScale('1e-323'));
    it('rejects 1000.01 percent', () => expectInvalidImageScale('1000.01'));
  });

  describe('numbered character and activity items', () => {
    it('retains converted item metadata through stub backfills and activity replacements', () => {
      const text = numberedActivitiesText.replace('* title=Copper Token', '* title=Copper "Token"')
        .replace('A small copper token.', 'A "small" copper token.').replace('* title=Broken Token', '* title=Broken "Token"');
      const level = loadValidLevelForTest(text);
      const sam = level.characters[0];
      expect(sam.items[0]).toMatchObject({ title:'Copper \u201CToken\u201D', description:'A \u201Csmall\u201D copper token.' });
      expect(sam.leftHandItem?.title).toBe('Copper \u201CToken\u201D');
      expect(sam.rightHandItem?.title).toBe('Copper \u201CToken\u201D');
      expect(createKeyframeAtTime(level.timeline.keyframes, level.timeline.endTime).characters[0].leftHandItem?.title).toBe('Broken \u201CToken\u201D');
      expect(level.itemsById.get('broken token #1')?.title).toBe('Broken \u201CToken\u201D');
    });

    it('resolves numbered inventory and both hands without indexing unused inventory or bases', () => {
      const text = replaceSection(numberedActivitiesText, 'itinerary', []);
      const level = loadValidLevelForTest(text);
      const sam = level.characters[0];

      expect(sam.items).toMatchObject([
        { id:'token #1', title:'Copper Token', description:'A small copper token.' },
        { id:'token #2', title:'Copper Token' }
      ]);
      expect(sam.leftHandItem).toBe(level.itemsById.get('token #3'));
      expect(sam.rightHandItem).toBe(level.itemsById.get('token #4'));
      expect(sam.leftHandItem).toMatchObject({ id:'token #3', title:'Copper Token' });
      expect(sam.rightHandItem).toMatchObject({ id:'token #4', title:'Copper Token' });
      expect([...level.itemsById.keys()].sort()).toEqual(['chair #1', 'chair #2', 'token #3', 'token #4']);
    });

    it('preserves shared inventory and hand reference identity without adding ownership restrictions', () => {
      const text = replaceSection(numberedActivitiesText, 'itinerary', [])
        .replace('* leftHand=Token #3', '* leftHand=Token #1');
      const level = loadValidLevelForTest(text);

      expect(level.characters[0].items[0]).toBe(level.characters[0].leftHandItem);
      expect(level.characters[0].leftHandItem).toBe(level.itemsById.get('token #1'));
    });

    it('materializes activity-only replacements for held and inventory items', () => {
      const level = loadValidLevelForTest(numberedActivitiesText);
      const snapshot = createKeyframeAtTime(level.timeline.keyframes, level.timeline.endTime);

      expect(level.itemsById.get('broken token #1')).toMatchObject({ title:'Broken Token' });
      expect(level.itemsById.get('broken token #2')).toMatchObject({ title:'Broken Token' });
      expect(level.itemsById.has('broken token')).toBe(false);
      expect(snapshot.characters[0].leftHandItem?.id).toBe('broken token #1');
      expect(snapshot.characters[0].items.map(item => item.id)).toEqual(['broken token #2', 'token #2']);
      expect(snapshot.characters[0].rightHandItem?.id).toBe('token #4');
    });

    it('reuses numbered activity identities without changing the other placed chair', () => {
      const level = loadValidLevelForTest(numberedActivitiesText);
      const originalChairs = level.rooms[0].items;
      const snapshot = createKeyframeAtTime(level.timeline.keyframes, level.timeline.endTime);
      const effects = new Set(level.timeline.keyframes.flatMap(frame => frame.characters[0].effects));

      expect([...effects].filter(effect => effect.kind === 'point')).toHaveLength(2);
      expect(snapshot.rooms[0].items.map(item => item.id)).toEqual(['chair #1', 'chair #2']);
      expect(snapshot.rooms[0].items[0]).toMatchObject({ id:'chair #1', position:originalChairs[0].position });
      expect(snapshot.rooms[0].items[1]).toMatchObject({ id:'chair #2', position:originalChairs[1].position });
      expect([...level.itemsById.values()].filter(item => item.id === 'chair #1')).toHaveLength(1);
    });

    it('keeps visibility changes independent for two generated IDs', () => {
      const text = replaceSection(numberedActivitiesText, 'itinerary', ['0:00:00 hide Chair #1']);
      const level = loadValidLevelForTest(text);
      const snapshot = createKeyframeAtTime(level.timeline.keyframes, 0);

      expect(snapshot.rooms[0].items).toMatchObject([
        { id:'chair #1', isVisible:false }, { id:'chair #2', isVisible:true }
      ]);
      expect(level.itemsById.get('chair #1')?.isVisible).toBe(true);
    });

    it('counts numbered discovery identities separately without counting their unused bases', () => {
      const level = loadValidLevelForTest(numberedActivitiesText);

      expect(level.discoveryConfig.discoverableItemCount).toBe(5);
      expect(level.itemsById.has('chair')).toBe(false);
      expect(level.itemsById.has('token')).toBe(false);
      expect(level.itemsById.has('token #2')).toBe(false);
    });

    it('does not place a generated activity subject implicitly', () => {
      const text = replaceSection(numberedActivitiesText, 'itinerary', ['0:00:00 Token #9 becomes Broken Token #1']);
      const { level, errors } = loadLevelForTest(text);

      expect(level).toBeNull();
      expect(errors.describeErrors()).toContain('"token #9" isn\'t placed in a room or on a character');
    });

    it('materializes targetItemId references without making unplaced targets available', () => {
      const text = replaceSection(numberedActivitiesText, 'itinerary', ['0:00:00 Sam points Chair #9']);
      const { level, errors } = loadLevelForTest(text);

      expect(level).toBeNull();
      expect(errors.describeErrors()).toContain('Pointing target "chair #9" is unavailable');
    });
  });

  describe('numbered room items', () => {
    it('converts default titles inherited by numbered room items without changing IDs', () => {
      const level = loadValidLevelForTest(numberedItemsText.replaceAll('Chair', 'Chair "seat"'));
      expect(level.itemsById.get('chair "seat" #1')?.title).toBe('Chair \u201Cseat\u201D');
      expect(level.rooms.find(room => room.id === 'hall')?.items[0].title).toBe('Chair \u201Cseat\u201D');
    });

    it('places distinct numbered items in different rooms', () => {
      const level = loadValidLevelForTest(numberedItemsText);
      const hallChair = level.itemsById.get('chair #1');
      const closetChair = level.itemsById.get('chair #2');

      expect(hallChair).toBeDefined();
      expect(closetChair).toBeDefined();
      expect(level.rooms.find(room => room.id === 'hall')?.items).toContain(hallChair);
      expect(level.rooms.find(room => room.id === 'closet')?.items).toContain(closetChair);
      expect(hallChair).not.toBe(closetChair);
      expect(hallChair?.position).not.toEqual(closetChair?.position);
    });

    it('keeps independently placed base and numbered items separate', () => {
      const level = loadValidLevelForTest(numberedItemsText);
      const base = level.itemsById.get('chair');
      const numbered = level.itemsById.get('chair #1');

      expect(base).toBeDefined();
      expect(numbered).toBeDefined();
      expect(numbered).not.toBe(base);
      expect(numbered?.position).not.toBe(base?.position);
      expect(numbered?.position).not.toEqual(base?.position);
    });

    it('preserves stack order and distinct identities within one room', () => {
      const level = loadValidLevelForTest(numberedItemsText);
      const items = level.rooms.find(room => room.id === 'closet')!.items;

      expect(items.map(item => item.id)).toEqual(['chair #2', 'chair #20', 'chair #01', 'chair #0']);
      expect(new Set(items).size).toBe(4);
      expect(items[1].position).toEqual(items[2].position);
      expect(items[1].position).not.toBe(items[2].position);
      expect(level.itemsById.has('chair #19')).toBe(false);
    });

    it('inherits authored properties and the unsuffixed default title', () => {
      const level = loadValidLevelForTest(numberedItemsText);

      expect(level.itemsById.get('chair #1')).toMatchObject({
        title:'Chair', description:'A sturdy wooden chair.', imageUrl:'/assets/items/chair.png',
        isVisible:false, drawOffset:{ x:1, y:2, z:3 }, stackOffset:{ x:4, y:5, z:6 }
      });
    });

    it('inherits a custom resolved title', () => {
      const level = loadValidLevelForTest(explicitNumberedItemsText);

      expect(level.itemsById.get('chair #4')?.title).toBe('Wooden Seat');
      expect(level.itemsById.has('chair')).toBe(false);
    });

    it('inherits omitted fields while applying explicit numbered overrides', () => {
      const level = loadValidLevelForTest(explicitNumberedItemsText);

      expect(level.itemsById.get('chair #2')).toMatchObject({
        title:'Wooden Seat', description:'Explicit description.', isVisible:false, imageUrl:null,
        drawOffset:{ x:0, y:2, z:0 }
      });
    });

    it('accepts a standalone numbered definition without a base', () => {
      const level = loadValidLevelForTest(explicitNumberedItemsText);

      expect(level.itemsById.get('stool #1')).toMatchObject({ title:'Stool #1', imageUrl:null, isVisible:true });
    });

    it('accepts exact authored IDs outside the generation grammar', () => {
      const level = loadValidLevelForTest(explicitNumberedItemsText);

      expect(level.itemsById.get('chair#3')?.title).toBe('Chair#3');
      expect(level.itemsById.get('chair #2 #3')?.title).toBe('Chair #2 #3');
    });

    it('registers repeated resolution once with fresh, unplaced state', () => {
      const level = loadValidLevelForTest(numberedItemsText);
      const items = [...level.itemsById.values()];
      const base = items.find(item => item.id === 'chair');
      const item = resolveItemDefinition(items, 'chair #7');

      expect(item).not.toBeNull();
      expect(item?.position).toEqual(createDefaultPosition());
      expect(item?.position).not.toBe(base?.position);
      expect(resolveItemDefinition(items, 'chair #7')).toBe(item);
      expect(items.filter(candidate => candidate.id === 'chair #7')).toHaveLength(1);
    });

    it('keeps zero-padded and ordinary suffixes as different IDs', () => {
      const level = loadValidLevelForTest(numberedItemsText);

      expect(level.itemsById.get('chair #01')).toBeDefined();
      expect(level.itemsById.get('chair #1')).toBeDefined();
      expect(level.itemsById.get('chair #01')).not.toBe(level.itemsById.get('chair #1'));
    });

    it('does not leak generated objects between level loads', () => {
      const first = loadValidLevelForTest(numberedItemsText);
      const second = loadValidLevelForTest(numberedItemsText);

      expect(first.itemsById.get('chair #1')).not.toBe(second.itemsById.get('chair #1'));
      expect(first.itemsById.get('chair #1')?.position).not.toBe(second.itemsById.get('chair #1')?.position);
    });

    it('reports unknown numbered bases through the room error path', () => {
      const text = numberedItemsText.replace('* A=Chair #1', '* A=Table #1');
      const { level, errors } = loadLevelForTest(text, 'unknown-numbered-base.md');

      expect(level).toBeNull();
      expect(errors.describeErrors()).toContain('"table #1" referenced in legend for "hall"');
      expect(errors.describeErrors()).toContain('unknown-numbered-base.md');
    });

    it('rejects malformed automatic references', () => {
      const text = numberedItemsText.replace('* A=Chair #1', '* A=Chair#1');
      const { level, errors } = loadLevelForTest(text);

      expect(level).toBeNull();
      expect(errors.describeErrors()).toContain('"chair#1" referenced in legend');
    });

    it('does not generate from an already generated numbered base', () => {
      const text = numberedItemsText.replace('* C=Chair #2', '* C=Chair #1 #3');
      const { level, errors } = loadLevelForTest(text);

      expect(level).toBeNull();
      expect(errors.describeErrors()).toContain('"chair #1 #3" referenced in legend');
    });

    it('does not generate from an explicitly numbered base', () => {
      const text = explicitNumberedItemsText.replace('* D=Chair #4', '* D=Chair #2 #4');
      const { level, errors } = loadLevelForTest(text);

      expect(level).toBeNull();
      expect(errors.describeErrors()).toContain('"chair #2 #4" referenced in legend');
    });

    it('does not generate items for known character-only legend references', () => {
      const text = numberedItemsText.replace('activeCharacter=Sam', 'activeCharacter=Chair #7')
        .replace('* S=Sam', '* S=Chair #7').replace('## Sam', '## Chair #7');
      const level = loadValidLevelForTest(text);

      expect(level.characters[0].id).toBe('chair #7');
      expect(level.itemsById.has('chair #7')).toBe(false);
      expect(level.rooms.flatMap(room => room.items).some(item => item.id === 'chair #7')).toBe(false);
    });
  });

  it('loads a level with no items section entries and leaves item collections empty on the returned level', () => {
    const { level, errors } = loadLevelForTest(defaultLevelText, 'items-success-minimal.md');

    expect(errors.describeErrors()).toBe('');
    expect(level).not.toBeNull();
    expect(level?.itemsById.size).toBe(0);
    expect(level?.rooms).toHaveLength(1);
    expect(level?.rooms[0]?.items).toEqual([]);
  });

  it('loads item metadata into room items found on the returned level', () => {
    let text = replaceSection(defaultLevelText, 'rooms', [
      '## Hall',
      '',
      '```',
      'K...',
      '..S.',
      '....',
      '```',
      '',
      '* K=Brass Key',
      '* S=Sam'
    ]);
    text = replaceSection(text, 'items', [
      '## Brass Key',
      '* title=Master Key',
      '* description=Opens the tower lock.',
      '* image=brass-key.png',
      '* visible=false',
      '* drawOffsetX=1.5',
      '* drawOffsetY=2',
      '* drawOffsetZ=3',
      '* stackOffsetX=4',
      '* stackOffsetY=5.25',
      '* stackOffsetZ=6'
    ]);
    const { level, errors } = loadLevelForTest(text, 'items-success-populated.md');

    expect(errors.describeErrors()).toBe('');
    expect(level).not.toBeNull();
    expect(level?.itemsById.size).toBe(1);
    expect(level?.rooms).toHaveLength(1);
    expect(level?.rooms[0]?.items).toHaveLength(1);
    expect(level?.rooms[0]?.items[0]).toEqual({
      id:'brass key',
      title:'Master Key',
      description:'Opens the tower lock.',
      imageUrl:'/assets/items/brass-key.png',
      imageScale:1,
      isVisible:false,
      position:{ x:2.5, y:19.999, z:0.1667 },
      drawOffset:{ x:1.5, y:2, z:3 },
      stackOffset:{ x:4, y:5.25, z:6 },
      randomSalt:expect.any(Number)
    });
  });

  it('indexes room and hand items but excludes an inventory-only item', () => {
    const { level, errors } = loadLevelForTest(itemPlacementText, 'items-placement.md');

    expect(errors.describeErrors()).toBe('');
    expect(level).not.toBeNull();
    expect([...level!.itemsById.keys()]).toEqual(['key', 'vase', 'eraser', 'paper']);
  });

  it('indexes an inventory item referenced by activity itemId', () => {
    const text = replaceSection(itemPlacementText, 'itinerary', ['0:00:00 Sam takes Pencil into inventory']);
    const { level, errors } = loadLevelForTest(text, 'items-activity-item.md');

    expect(errors.describeErrors()).toBe('');
    expect(level).not.toBeNull();
    expect(level!.itemsById.has('pencil')).toBe(true);
  });

  it('indexes an inventory item referenced by activity toItemId', () => {
    const text = replaceSection(itemPlacementText, 'itinerary', ['0:00:00 pencil becomes broken pencil']);
    const { level, errors } = loadLevelForTest(text, 'items-activity-to-item.md');

    expect(errors.describeErrors()).toBe('');
    expect(level).not.toBeNull();
    expect(level!.itemsById.has('pencil')).toBe(true);
  });

  it('fails if the items section contains duplicate subsections with the same heading text', () => {
    const text = replaceSection(defaultLevelText, 'items', ['## Brass Key', '', '## Brass Key']);
    const { level, errors } = loadLevelForTest(text, 'items-duplicate-heading.md');

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain("duplicate section 'Brass Key'");
  });

  it('fails if the items section contains different headings that normalize to the same item ID', () => {
    const text = replaceSection(defaultLevelText, 'items', ['## Brass Key', '', '## brass key']);
    const { level, errors } = loadLevelForTest(text, 'items-normalization-duplicate.md');

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain('After normalization');
  });

  it('fails if an item visible value is not boolean-like', () => {
    const text = replaceSection(defaultLevelText, 'items', ['## Brass Key', '* visible=maybe']);
    const { level, errors } = loadLevelForTest(text, 'items-invalid-visible.md');

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain('Expected "maybe" to be "true" or "false"');
  });

  it('fails if drawOffsetX is not numeric', () => {
    const text = replaceSection(defaultLevelText, 'items', ['## Brass Key', '* drawOffsetX=nope']);
    const { level, errors } = loadLevelForTest(text, 'items-invalid-draw-offset-x.md');

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain('Expected "nope" to be a numberValue.');
  });

  it('fails if drawOffsetY is not numeric', () => {
    const text = replaceSection(defaultLevelText, 'items', ['## Brass Key', '* drawOffsetY=nope']);
    const { level, errors } = loadLevelForTest(text, 'items-invalid-draw-offset-y.md');

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain('Expected "nope" to be a numberValue.');
  });

  it('fails if drawOffsetZ is not numeric', () => {
    const text = replaceSection(defaultLevelText, 'items', ['## Brass Key', '* drawOffsetZ=nope']);
    const { level, errors } = loadLevelForTest(text, 'items-invalid-draw-offset-z.md');

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain('Expected "nope" to be a numberValue.');
  });

  it('fails if stackOffsetX is not numeric', () => {
    const text = replaceSection(defaultLevelText, 'items', ['## Brass Key', '* stackOffsetX=nope']);
    const { level, errors } = loadLevelForTest(text, 'items-invalid-stack-offset-x.md');

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain('Expected "nope" to be a numberValue.');
  });

  it('fails if stackOffsetY is not numeric', () => {
    const text = replaceSection(defaultLevelText, 'items', ['## Brass Key', '* stackOffsetY=nope']);
    const { level, errors } = loadLevelForTest(text, 'items-invalid-stack-offset-y.md');

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain('Expected "nope" to be a numberValue.');
  });

  it('fails if stackOffsetZ is not numeric', () => {
    const text = replaceSection(defaultLevelText, 'items', ['## Brass Key', '* stackOffsetZ=nope']);
    const { level, errors } = loadLevelForTest(text, 'items-invalid-stack-offset-z.md');

    expect(level).toBeNull();
    expect(errors.describeErrors()).toContain('Expected "nope" to be a numberValue.');
  });
});
