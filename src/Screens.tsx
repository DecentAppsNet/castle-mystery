import { useCallback, useState } from 'react';
import { botch } from 'decent-portal';

import GameScreen from './gameScreen/GameScreen.tsx';
import TitleScreen from './titleScreen/TitleScreen.tsx';
import styles from './Screens.module.css';

type ScreenState =
  | { screenId: string; phase: 'idle' | 'waiting' | 'revealing' }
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
      if (current.phase !== state.phase) return current;
      if (current.phase === 'covering') {
        return { screenId: current.nextScreenId, phase: 'waiting' };
      }
      if (current.phase === 'revealing') return { ...current, phase: 'idle' };
      return current;
    });
  }

  const finishInitialization = useCallback(() => {
    setState(current => current.phase === 'waiting' ? { ...current, phase: 'revealing' } : current);
  }, []);

  const inputDisabled = state.phase !== 'idle';
  let screen;
  switch (state.screenId) {
    case 'title': screen = <TitleScreen inputDisabled={inputDisabled} onChangeScreen={changeScreen} onInitComplete={finishInitialization} />; break;
    case 'game': screen = <GameScreen inputDisabled={inputDisabled} onChangeScreen={changeScreen} onInitComplete={finishInitialization} />; break;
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