/* This file defines the title menu entries and their actions.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { assertNonNullable } from "decent-portal";
import { DEFAULT_BOOK_URL } from "@/book";
import ConfirmNewGameDialog from "../dialogs/ConfirmNewGame";
import { getBookSaveState } from "@/persistence/bookSaveState";

type MenuItem = {
  id:string,
  label:string,
  onActivate:() => void
}

const doNothing = () => {};

export const theMenuItems:MenuItem[] =[
  { id:'continue', label:'Continue', onActivate:doNothing },
  { id:'newGame', label:'New Game', onActivate:doNothing }
] as const;

function _findMenuItem(id:string):MenuItem {
  const menuItem = theMenuItems.find(mi => mi.id === id);
  assertNonNullable(menuItem);
  return menuItem;
}

async function _deleteSaveStateAndStartNewGame(onChangeScreen:(screenId:string) => void) {
  // TODO delete the book save state for the default book URL and associated level state.
  onChangeScreen('game');
}

export async function onNewGame(setModalDialogName:Function, onChangeScreen:(screenId:string) => void) {
  const result = await getBookSaveState(DEFAULT_BOOK_URL);
  if (result.kind === 'missing') { 
    // If there is no existing game, there is nothing to overwrite.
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

export function setMenuItemHandler(id:string, onActivate:() => void) {
  _findMenuItem(id).onActivate = onActivate;
}
