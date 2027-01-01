import PlayerSettings, { createDefaultPlayerSettings } from "./types/PlayerSettings";

let theSettings:PlayerSettings|null = null;

async function _loadPlayerSettings():Promise<PlayerSettings> {
  // TODO - add loading from persistence. A function under /src/persistence/playerSettings.ts will check that all expected type 
  // members are present. This function would be the place for any additional validation of the data needed. (if any)
  return createDefaultPlayerSettings();
}

export async function getPlayerSettings():Promise<PlayerSettings> {
  if (!theSettings) theSettings = await _loadPlayerSettings();
  return theSettings;
}

export async function updatePlayerSettings(settings:PlayerSettings):Promise<void> {
  theSettings = settings;
  // TODO - add saving to persistence.
}