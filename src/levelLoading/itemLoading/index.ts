/* This file parses authored item definitions and references, then indexes items used by a loaded level.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { parseUniqueNameValueLines, SectionEntryWithLine } from "@/common/markdownUtil";
import { ErrorCollector } from "../errorCollection";
import { createNormalizedSectionEntryMap, parseBoolean, parseNumber } from "../levelFileSectionUtil";
import { assertNonNullable } from "decent-portal";
import SectionEntryMap from "../types/SectionEntryMap";
import Item, { createDefaultItem, MutableItem } from "@/game/types/Item";
import { getItemImageAssetUrl } from "@/game/imageUrlUtil";
import { rand } from "@/common/randUtil";
import { normalizeId } from "@/game/idUtil";
import { createDefaultPosition } from "@/game/types/Position";
import { MutableLevel } from "../types/Level";
import Room from "@/game/types/Room";
import Activity from "../activityLoading/types/Activity";
import { getNumberedItemBaseId } from "../numberedItemIdUtil";
import { convertStraightQuotesToDirectional } from "@/common/quoteUtil";

/** Resolves exact definitions first, registering numbered copies once in this load's item collection. */
export function resolveItemDefinition(items:MutableItem[], itemId:string):MutableItem|null {
  const existingItem = items.find(item => item.id === itemId);
  if (existingItem) return existingItem;
  const baseId = getNumberedItemBaseId(itemId);
  if (baseId === null) return null;
  const base = items.find(item => item.id === baseId);
  if (!base) return null;

  const item = { ...base, id:itemId, position:createDefaultPosition(), randomSalt:rand() };
  items.push(item);
  return item;
}

function _createStubItem(itemId:string):Item {
  return {...createDefaultItem(), id:itemId, description:'Stub Item'};
}

/** Parses pipe-delimited item references into normalized stub items. */
export function parseItems(itemsText:string):Item[] {
  if (!itemsText) return [];
  const items = itemsText
    .split('|')
    .map(normalizeId)
    .map(itemId => _createStubItem(itemId));
  return items;
}

/** Parses one item reference into a normalized stub item, or returns null for empty text. */
export function parseItem(itemText:string):Item|null {
  if (!itemText) return null;
  const itemId = normalizeId(itemText);
  return _createStubItem(itemId);
}

function _isDecimalNumberText(value:string):boolean {
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value);
}

function _parseItemImageScale(value:string|undefined, itemId:string, errors:ErrorCollector):number {
  if (value === undefined) return 1;

  const percent = _isDecimalNumberText(value) ? Number(value) : NaN;
  const multiplier = percent / 100;
  if (!Number.isFinite(percent) || percent > 1000 || multiplier <= 0) {
    errors.addAt('Expected imageScale to be a percentage greater than 0 and at most 1000.',
      ['items', itemId], '* imageScale=', value);
  }
  return multiplier;
}

function _parseItem(itemId:string, itemSectionEntry:SectionEntryWithLine, errors:ErrorCollector, base:Item|null):MutableItem {
  const authoredItemName = itemSectionEntry.name;
  const itemSection = itemSectionEntry.value;
  const nameValues = parseUniqueNameValueLines(itemSection, `item ${itemId}`, false, itemSectionEntry.lineNo);

  const title = nameValues.title === undefined && base ? base.title
    : convertStraightQuotesToDirectional(nameValues.title ?? authoredItemName);
  const description = nameValues.description === undefined ? base?.description ?? ''
    : convertStraightQuotesToDirectional(nameValues.description);
  const imageUrl = nameValues.image === undefined ? base?.imageUrl ?? null
    : nameValues.image ? getItemImageAssetUrl(nameValues.image.trim()) : null;
  const imageScale = nameValues.imageScale === undefined && base ? base.imageScale
    : _parseItemImageScale(nameValues.imageScale, itemId, errors);
  const isVisible = nameValues.visible === undefined ? base?.isVisible ?? true
    : parseBoolean(nameValues.visible, errors, ['items', itemId], 'visible');
  function _parseOffset(name:string, inherited:number|undefined):number {
    const value = nameValues[name];
    return value === undefined ? inherited ?? 0 : parseNumber(value, errors, ['items', itemId], name);
  }
  const drawOffset = {
    x:_parseOffset('drawOffsetX', base?.drawOffset.x),
    y:_parseOffset('drawOffsetY', base?.drawOffset.y),
    z:_parseOffset('drawOffsetZ', base?.drawOffset.z)
  };
  const stackOffset = {
    x:_parseOffset('stackOffsetX', base?.stackOffset.x),
    y:_parseOffset('stackOffsetY', base?.stackOffset.y),
    z:_parseOffset('stackOffsetZ', base?.stackOffset.z)
  }
  const position = createDefaultPosition(); // Set later based on room legends.

  const item:Item = {
    id:itemId,
    randomSalt:rand(),
    title,
    description,
    imageUrl,
    imageScale,
    isVisible,
    position,
    drawOffset,
    stackOffset
  }

  return item;
}

/** Parses item metadata while leaving positions to be assigned from room legends. */
export function loadItemsPartially(itemsSectionText:string, errors:ErrorCollector):MutableItem[]|null {
  const originalErrorCount = errors.count;

  if (!itemsSectionText) return [];

  const itemSectionsById:SectionEntryMap = createNormalizedSectionEntryMap(itemsSectionText, 2, 'items', errors);
  const parsedItems = new Map<string, MutableItem>();
  function _parseDefinition(itemId:string):MutableItem {
    const parsed = parsedItems.get(itemId);
    if (parsed) return parsed;
    const sectionEntry = itemSectionsById.get(itemId);
    assertNonNullable(sectionEntry);
    const baseId = getNumberedItemBaseId(itemId);
    const base = baseId !== null && itemSectionsById.has(baseId) ? _parseDefinition(baseId) : null;
    const item = _parseItem(itemId, sectionEntry, errors, base);
    parsedItems.set(itemId, item);
    return item;
  }
  const items = [...itemSectionsById.keys()].map(_parseDefinition);
  
  return errors.count <= originalErrorCount ? items : null;
}

function _getActivityItemIds(activity:Activity):string[] {
  const { itemId, toItemId, targetItemId } = activity.parts;
  return [itemId, toItemId, targetItemId].filter((value):value is string => typeof value === 'string');
}

/** Adds missing numbered definitions to items and reports unresolved activity references. */
export function resolveActivityItemDefinitions(items:Item[], activities:readonly Activity[], errors:ErrorCollector):boolean {
  const originalErrorCount = errors.count;
  activities.forEach(activity => {
    _getActivityItemIds(activity).forEach(itemId => {
      if (!resolveItemDefinition(items, itemId)) {
        errors.addAtLine(`Could not find item definition matching "${itemId}".`, activity.lineI);
      }
    });
  });
  return errors.count <= originalErrorCount;
}

/** Finds items placed in rooms or character hands, or referenced by an activity. */
function _findUsedItemIds(activities:readonly Activity[], rooms:readonly Room[], level:MutableLevel):Set<string> {
  const itemIds = new Set<string>();
  rooms.forEach(room => room.items.forEach(item => itemIds.add(item.id)));
  level.characters.forEach(character => {
    if (character.leftHandItem) itemIds.add(character.leftHandItem.id);
    if (character.rightHandItem) itemIds.add(character.rightHandItem.id);
  });
  activities.forEach(activity => {
    _getActivityItemIds(activity).forEach(itemId => itemIds.add(itemId));
  });
  return itemIds;
}

/** Indexes item definitions referenced by initial placement or activities. */
export function indexUsedItemsInLevel(items:readonly Item[], activities:readonly Activity[], rooms:readonly Room[],
    level:MutableLevel, _errors:ErrorCollector):boolean {
  const usedItemIds = _findUsedItemIds(activities, rooms, level);
  items
    .filter(item => usedItemIds.has(item.id))
    .forEach(item => level.itemsById.set(item.id, item));
  return true;
}