/* This file defines the title menu entries and their actions.
  If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

export function onNewGame(onChangeScreen:(screenId:string) => void) {
  onChangeScreen('game');
}

export function onContinue(onChangeScreen:(screenId:string) => void) {
  onChangeScreen('game');
}

export const TITLE_MENU_ITEMS = [
  { label:'Continue', activate:onContinue },
  { label:'New Game', activate:onNewGame }
] as const;