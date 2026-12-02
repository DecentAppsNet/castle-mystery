import { useState } from 'react';
import { botch } from 'decent-portal';

import HomeScreen from './homeScreen/HomeScreen.tsx';
import TitleScreen from './titleScreen/TitleScreen.tsx';
import styles from './Screens.module.css';

type ScreenState =
  | { screenId: string; phase: 'idle' | 'revealing' }
  | { screenId: string; phase: 'covering'; nextScreenId: string };

export default function Screens() {
  const [state, setState] = useState<ScreenState>({ screenId: 'title', phase: 'idle' });

  function changeScreen(nextScreenId: string) {
    setState(current => {
      if (current.phase !== 'idle' || current.screenId === nextScreenId) return current;
      return { ...current, phase: 'covering', nextScreenId };
    });
  }

  function finishFade() {
    setState(current => {
      if (current.phase === 'covering') {
        return { screenId: current.nextScreenId, phase: 'revealing' };
      }
      if (current.phase === 'revealing') return { ...current, phase: 'idle' };
      return current;
    });
  }

  let screen;
  switch (state.screenId) {
    case 'title': screen = <TitleScreen onChangeScreen={changeScreen} />; break;
    case 'game': screen = <HomeScreen onChangeScreen={changeScreen} />; break;
    default: return botch();
  }

  return (
    <>
      {screen}
      {state.phase !== 'idle' && (
        <div
          aria-hidden="true"
          className={`${styles.overlay} ${styles[state.phase]}`}
          onAnimationEnd={finishFade}
        />
      )}
    </>
  );
}