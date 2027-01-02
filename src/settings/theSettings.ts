import PlayerSettings, { createDefaultPlayerSettings } from "./types/PlayerSettings";
import { getPlayerSettings as loadPlayerSettings, setPlayerSettings } from "@/persistence/playerSettings";

let theSettings:PlayerSettings|null = null;

async function _loadPlayerSettings():Promise<PlayerSettings> {
  const nextSettings = await loadPlayerSettings();
  return nextSettings ?? createDefaultPlayerSettings();
}

export async function getPlayerSettings():Promise<PlayerSettings> {
  if (!theSettings) theSettings = await _loadPlayerSettings();
  return theSettings;
}

export async function updatePlayerSettings(settings:PlayerSettings):Promise<void> {
  theSettings = settings;
  await setPlayerSettings(settings);
}