import { assertNonNullable } from "decent-portal";
import PlayerSettings, { createDefaultPlayerSettings } from "./types/PlayerSettings";
import { getPlayerSettings as loadPlayerSettings, setPlayerSettings } from "@/persistence/playerSettings";

let theSettings:PlayerSettings|null = null;

async function _loadPlayerSettings():Promise<PlayerSettings> {
  const nextSettings = await loadPlayerSettings();
  return nextSettings ?? createDefaultPlayerSettings();
}

export function getPlayerSettings():PlayerSettings {
  assertNonNullable(theSettings);
  return theSettings;
}

export async function updatePlayerSettings(settings:PlayerSettings):Promise<void> {
  theSettings = settings;
  await setPlayerSettings(settings);
}

export async function initPlayerSettingsAsNeeded():Promise<void> {
  if (theSettings) return;
  theSettings = await _loadPlayerSettings();
}