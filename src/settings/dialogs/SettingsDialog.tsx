import { useEffect, useState } from "react";

import ModalDialog from "@/components/modalDialogs/ModalDialog";
import styles from './SettingsDialog.module.css';
import PlayerSettings, { duplicatePlayerSettings } from "../types/PlayerSettings";
import SelectorSettingsRow from "./SelectorSettingsRow";
import SettingOption from "./types/SettingOption";
import EpistemicStyle from "../types/EpistemicStyle";
import DialogFooter from "@/components/modalDialogs/DialogFooter";
import DialogButton from "@/components/modalDialogs/DialogButton";
import { getPlayerSettings, updatePlayerSettings } from "../theSettings";
import Selector from "@/components/selector/Selector";

type GroupId = 'video'|'audio'|'gameplay'|'developer'|'controls';

type Props = {
  isOpen:boolean,
  initialGroupId:GroupId,
  onClose:() => void
}

const groupOptions:SettingOption[] = [
  {id:'gameplay', displayName:'Gameplay', explanation:null},
  {id:'video', displayName:'Video', explanation:null},
  {id:'audio', displayName:'Audio', explanation:null},
  {id:'controls', displayName:'Controls', explanation:null},
  {id:'developer', displayName:'Developer', explanation:null}
];

const epistemicStyleOptions:SettingOption[] = [
  {id:'purist', displayName:'The Purist', explanation:'Learn whether your conclusion is correct, but nothing more.'},
  {id:'reasoner', displayName:'The Reasoner', explanation:'Learn progressively more about which of your answers are correct.'},
  {id:'experimenter', displayName:'The Experimenter', explanation:'Receive increasingly precise clues that allow you to discover answers through trial and error.'},
];

const yesNoOptions:SettingOption[] = [
  {id:'true', displayName:'Yes', explanation:null},
  {id:'false', displayName:'No', explanation:null}
]

function _renderNoSettingsAvailable() {
  return <p className={styles.emptyMessage}>No settings available yet.</p>
}

function _renderDeveloperContent(settings:PlayerSettings, setSettings:(settings:PlayerSettings) => void) {
  return <>
    <SelectorSettingsRow 
      label='Show time on slider?' 
      options={yesNoOptions}
      selectedId={settings.showTimeOnSlider ? 'true' : 'false'} 
      onChange={(nextId) => setSettings({...duplicatePlayerSettings(settings), showTimeOnSlider:nextId === 'true'})}
    />
  </>;
}

function _renderGameplayContent(settings:PlayerSettings, setSettings:(settings:PlayerSettings) => void) {
  return <>
    <SelectorSettingsRow 
      label='Epistemology' 
      options={epistemicStyleOptions} 
      selectedId={settings.epistemicStyle} 
      onChange={(nextId) => setSettings({...duplicatePlayerSettings(settings), epistemicStyle:nextId as EpistemicStyle})}
    />
  </>
}

function _renderControlsContent() {
  return (
    <>
      <h2>Game (when book is closed)</h2>
      <ul>
        <li>Hover over things you want to learn about.</li>
        <li>Click on characters to change active character or press <span className={styles.key}>tab</span>.</li>
        <li>Click on time slider to change position in time or press <span className={styles.key}>left/right</span></li>
        <li>Click on play/pause button to toggle playback or press <span className={styles.key}>space</span>.</li>
        <li>Click on book button to open the book or press <span className={styles.key}>B</span>.</li>
        <li>Click on gear button to open main menu or press <span className={styles.key}>esc</span>.</li>
        <li>Use mousewheel to adjust zoom level.</li>
        <li>Other buttons on the screen can be hovered/clicked.</li>
      </ul>
      <h2>Book</h2>
      <ul>
        <li>Drag conclusion answers to fill in blanks.</li>
        <li>Click on book to create a freeform text note. It may be dragged, edited, deleted.</li>
        <li>Click on “X” button to close the book or press <span className={styles.key}>B</span></li>
        <li>Other buttons on the screen can be hovered/clicked.</li>
      </ul>
    </>
  );
}

function _renderGroupContent(groupId:GroupId, settings:PlayerSettings, setSettings:(settings:PlayerSettings) => void) {
  switch(groupId) {
    case 'video': return _renderNoSettingsAvailable();
    case 'audio': return _renderNoSettingsAvailable();
    case 'gameplay': return _renderGameplayContent(settings, setSettings);
    case 'controls': return _renderControlsContent();
    case 'developer': return _renderDeveloperContent(settings, setSettings);
  }
}

function _findGroupIById(groupId:GroupId):number {
  for(let i = 0; i < groupOptions.length; ++i) {
    if (groupOptions[i].id === groupId) return i;
  }
  return 0;
}

function SettingsDialog({isOpen, onClose, initialGroupId}:Props) {
  const [settings, setSettings] = useState<PlayerSettings|null>(null);
  const [groupI, setGroupI] = useState<number>(_findGroupIById(initialGroupId));

  useEffect(() => {
    if (settings) return;
    getPlayerSettings().then(setSettings);
  }, []);

  async function _saveAndClose() {
    if (!settings) return;
    try {
      await updatePlayerSettings(settings);
    } catch(err) {
      console.error(err);
      return;
    }
    onClose();
  }

  const groupNames = groupOptions.map(o => o.displayName);
  const groupId = groupOptions[groupI].id as GroupId;
  return (
    <ModalDialog title="Settings" onCancel={onClose} isOpen={isOpen}>
      <Selector optionNames={groupNames} selectedOptionNo={groupI} onChange={setGroupI} displayAsTabs/>
      <div className={styles.groupPanel}>
        {settings === null ? null : _renderGroupContent(groupId, settings, setSettings)}
      </div>
      <DialogFooter>
        <DialogButton text="Cancel" onClick={onClose} />
        <DialogButton text="Save" onClick={_saveAndClose} isPrimary disabled={settings === null}/>
      </DialogFooter>
    </ModalDialog>
  );
}

export default SettingsDialog;