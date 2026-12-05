/* This file defines the title menu entries and their actions.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { clearBookAssociatedSaveState, DEFAULT_BOOK_URL } from "@/book";
import ConfirmNewGameDialog from "../dialogs/ConfirmNewGame";
import { getBookSaveState } from "@/persistence/bookSaveState";

export const theMenuItems = [
  { id:'continue', label:'Continue' },
  { id:'newGame', label:'New Game' }
] as const;

async function _deleteSaveStateAndStartNewGame(onChangeScreen:(screenId:string) => void) {
  await clearBookAssociatedSaveState(DEFAULT_BOOK_URL);
  onChangeScreen('game');
}

export async function onNewGame(setModalDialogName:Function, onChangeScreen:(screenId:string) => void) {
  const result = await getBookSaveState(DEFAULT_BOOK_URL);

  // If the book save state is missing, I don't need to confirm deletion of the existing save state, but 
  // I will still attempt to delete any orphaned level save state/queued changes that might have occured
  // in some edge cases. 
  if (result.kind === 'missing') { 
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

