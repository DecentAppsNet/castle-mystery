/* For reading and writing player settings to persistent storage.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import PlayerSettings, { isValidPlayerSettings } from "@/settings/types/PlayerSettings";
import { deleteByKey, getText, setText } from "./pathStore";

const PLAYER_SETTINGS_KEY = '/playerSettings.json';

export async function getPlayerSettings():Promise<PlayerSettings|null> {
  const text = await getText(PLAYER_SETTINGS_KEY);
  if (text === null) return null;

  // Only malformed JSON is corruption; storage failures retain their rejection.
  let obj:unknown;
  try {
    obj = JSON.parse(text);
  } catch (error) {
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
