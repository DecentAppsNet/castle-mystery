/* For reading and writing player settings to persistent storage.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import PlayerSettings, { createDefaultPlayerSettings, isValidPlayerSettings } from "@/settings/types/PlayerSettings";
import { deleteByKey, getText, setText } from "./pathStore";

const PLAYER_SETTINGS_KEY = '/playerSettings.json';

function _isObject(something:unknown):something is object {
  return typeof something === 'object' && something !== null && !Array.isArray(something);
}

export async function loadPlayerSettings():Promise<PlayerSettings|null> {
  const text = await getText(PLAYER_SETTINGS_KEY);
  if (text === null) return null;

  let obj:unknown;
  const defaults = createDefaultPlayerSettings();
  try {
    obj = JSON.parse(text);
    if (!_isObject(obj)) { // Unexpected but possible.
      await deleteByKey(PLAYER_SETTINGS_KEY); // So next load won't repeat error.
      return null;
    }
    obj = { ...defaults, ...obj }; // Start with default values to allow for missing entries in stored player settings.
  } catch (error) { // Don't bother deleting key, because there may be a general problem with persistent storage.
    if (!(error instanceof SyntaxError)) throw error;
  }
  if (!isValidPlayerSettings(obj)) {
    await deleteByKey(PLAYER_SETTINGS_KEY); // So next load won't repeat error.
    return null;
  }
  return obj;
}

export async function setPlayerSettings(settings:PlayerSettings) {
  const text = JSON.stringify(settings);
  return await setText(PLAYER_SETTINGS_KEY, text);
}
