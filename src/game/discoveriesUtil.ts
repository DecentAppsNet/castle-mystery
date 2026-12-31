/* This file records discoveries and resolves their display icons and counts.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { isCharacterInteractive, isItemInteractive } from "./interactivityUtil";
import GameState from "./types/GameState";
import Discoveries from "./types/Discoveries";
import Item from "./types/Item";
import Character from "./types/Character";
import { parseSkinId } from "@/levelLoading/generalLoading";
import { assertNonNullable } from "decent-portal";
import { NO_SKIN_DEFAULT } from "@/levelLoading/activityLoading/activitySchedulers/appearsScheduler";
import { getHeadImageUrl } from './characterBody';

const DISCOVERY_DWELL_MSECS = 500;
const pendingHoverDiscoveries = new WeakMap<GameState, Map<string, number>>();

export function updateHoverDiscoveries(gameState:GameState, metaTime:number, item:Item|null, character:Character|null) {
  if (!item && !character) {
    pendingHoverDiscoveries.delete(gameState);
    return;
  }
  const previous = pendingHoverDiscoveries.get(gameState);
  const pending = new Map<string, number>();
  const hasDwelled = (key:string) => {
    const since = previous?.get(key) ?? metaTime;
    pending.set(key, since);
    return metaTime - since >= DISCOVERY_DWELL_MSECS;
  };
  if (item && hasDwelled(`item:${item.id}`)) _markItemDiscovered(gameState, item);
  if (character) {
    const hoverKey = `skin:${character.skinId}`;
    if (hasDwelled(hoverKey)) _markCharacterDiscovered(gameState, character);
    for (const heldItem of [character.rightHandItem, character.leftHandItem]) {
      if (heldItem && hasDwelled(`${hoverKey}:item:${heldItem.id}`)) _markItemDiscovered(gameState, heldItem);
    }
  }
  pendingHoverDiscoveries.set(gameState, pending);
}

export function clearHoverDiscoveryDwell(gameState:GameState) {
  pendingHoverDiscoveries.delete(gameState);
}

function _skinIdsToCharacterIconUrls(skinIdSet:Set<string>, baseCharacters:Character[]):string[] {
  const skinIds = [...skinIdSet];
  return skinIds.map(skinId => {
    const { characterId, skinName } = parseSkinId(skinId);
    const character = baseCharacters.find(character => character.id === characterId);
    assertNonNullable(character);
    if (skinName === NO_SKIN_DEFAULT) return getHeadImageUrl(character.rootBodyPart) ?? '';
    const skin = character.skins.find(s => s.id === skinId);
    assertNonNullable(skin);
    return skin.headImageUrl ?? '';
  });
}

// Each potential appearance (skin) of a character is treated as a separate "character" for discovery purposes.
// For characters without skins, the default appearance has its own skin ID.
function _markCharacterDiscovered(gameState:GameState, character:Character) {
  if (!isCharacterInteractive(character)) return;
  gameState.discoveryState.discoveredSkinIds.add(character.skinId);
}

function _markItemDiscovered(gameState:GameState, item:Item) {
  if (!isItemInteractive(item)) return;
  gameState.discoveryState.discoveredItemIds.add(item.id);
}

export function createDiscoveries(gameState:GameState):Discoveries {
  const { discoveryState } = gameState;
  return {
    discoveredCharacterIconUrls:_skinIdsToCharacterIconUrls(discoveryState.discoveredSkinIds, gameState.baseCharacters),
    characterCount:discoveryState.discoverableCharacterCount,
    discoveredItemIconUrls:[...discoveryState.discoveredItemIds].map(itemId => gameState.baseItemsById.get(itemId)?.imageUrl || ""),
    itemCount:discoveryState.discoverableItemCount,
    discoveredRoomCount:discoveryState.discoveredRoomIds.size,
    roomCount:discoveryState.discoverableRoomCount
  };
}