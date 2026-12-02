import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { botch } from 'decent-portal';

import { initApp } from './init/init.ts';
import './index.css';
import HomeScreen from './homeScreen/HomeScreen.tsx';
import TitleScreen from './titleScreen/TitleScreen.tsx';

function Screens() {
  const [screenId, setScreenId] = useState<string>('title');
  switch(screenId) {
    case 'title': return <TitleScreen onChangeScreen={setScreenId} />;
    case 'game': return <HomeScreen onChangeScreen={setScreenId} />
    default: botch();
  }
}

initApp().then(isSupported => {
  if (!isSupported) return;
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Screens />
    </React.StrictMode>
  );
});