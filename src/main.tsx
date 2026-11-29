import React from 'react';
import ReactDOM from 'react-dom/client';
import { initApp } from './init/init.ts';
import './index.css';
import HomeScreen from './homeScreen/HomeScreen.tsx';
import TitleScreen from './titleScreen/TitleScreen.tsx';

initApp().then(isSupported => {
  if (!isSupported) return;
  const currentScreen = window.location.href.includes('/game') ? <HomeScreen /> : <TitleScreen />;
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      { currentScreen }
    </React.StrictMode>
  );
});