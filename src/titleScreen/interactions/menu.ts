/* This file defines the title menu entries and their actions.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { clearBookAssociatedSaveState, DEFAULT_BOOK_URL } from "@/book";
import ConfirmNewGameDialog from "../dialogs/ConfirmNewGameDialog";

const theMenuItems = [
  { id:'continue', label:'Continue' },
  { id:'newGame', label:'New Game' },
  { id:'settings', label:'Settings' },
  { id:'about', label:'About' },
  { id:'community', label:'Community' }
] as const;
const menuItemsWithoutContinue = theMenuItems.slice(1);

export function getTitleMenuItems(canContinue:boolean) {
  return canContinue ? theMenuItems : menuItemsWithoutContinue;
}

async function _deleteSaveStateAndStartNewGame(onChangeScreen:(screenId:string) => void) {
  await clearBookAssociatedSaveState(DEFAULT_BOOK_URL);
  onChangeScreen('game');
}

export async function onNewGame(shouldConfirmNewGame:boolean, setModalDialogName:Function, onChangeScreen:(screenId:string) => void) {
  // If the book save state is missing, I don't need to confirm deletion of the existing save state, but 
  // I will still attempt to delete any orphaned level save state/queued changes that might have occured
  // in some edge cases. 
  if (!shouldConfirmNewGame) {
    await _deleteSaveStateAndStartNewGame(onChangeScreen);
    return;
  }
  // I can also learn from the result about some potential problems with the book save game state, but it is better to 
  // surface these when the player is attempting to load the game.

  // Ask player if they are willing to delete the existing game.
  setModalDialogName(ConfirmNewGameDialog.name);
}

export async function onConfirmNewGame(setModalDialogName:Function, onChangeScreen:(screenId:string) => void) {
  setModalDialogName(null);
  await _deleteSaveStateAndStartNewGame(onChangeScreen);
}

export function onContinue(setModalDialogName:Function, onChangeScreen:(screenId:string) => void) {
  setModalDialogName(null);
  onChangeScreen('game');
}

const DISCORD_URL = `https://discord.gg/Qu5c6qUH5w`;
export function onCommunity() {
  window.open(DISCORD_URL, '_blank', 'noopener,noreferrer');
}
