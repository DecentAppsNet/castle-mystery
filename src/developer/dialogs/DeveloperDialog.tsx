import { useEffect, useState } from "react";
import ModalDialog from "@/components/modalDialogs/ModalDialog";
import DialogButton from "@/components/modalDialogs/DialogButton";
import DialogFooter from "@/components/modalDialogs/DialogFooter";

type Props = {
  levelUrls:readonly string[],
  isLoadingLevels:boolean,
  levelLoadError:string|null,
  isOpen:boolean,
  onLoadLevel:(levelUrl:string) => void,
  onRevealLevel:() => void,
  onResetLevel:() => void,
  onReturn:() => void
}

function DeveloperDialog({levelUrls, isLoadingLevels, levelLoadError, onLoadLevel, onRevealLevel, onResetLevel, onReturn, isOpen}:Props) {
  const [selectedUrl, setSelectedUrl] = useState('');
  const levelUrl = levelUrls.includes(selectedUrl) ? selectedUrl : levelUrls[0];

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event:KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      switch (event.key.toLowerCase()) {
        case 'r':
          event.preventDefault();
          onResetLevel();
          break;
        case 'v':
          if (!levelUrl) return;
          event.preventDefault();
          onLoadLevel(levelUrl);
          break;
        case 'c':
          event.preventDefault();
          onRevealLevel();
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, levelUrl, onLoadLevel, onResetLevel, onRevealLevel]);

  return (
    <ModalDialog title="Developer Tools" onCancel={onReturn} isOpen={isOpen}>
      <p>You can't see this dialog unless you're a developer. Amazing, eh?</p>
      <label>
        Level URL{' '}
        <select value={levelUrl ?? ''} disabled={!levelUrl} onChange={event => setSelectedUrl(event.target.value)}>
          {levelUrls.map(url => <option key={url} value={url}>{url}</option>)}
        </select>
      </label>
      {isLoadingLevels && <p role="status">Loading levels...</p>}
      {levelLoadError && <p role="alert">{levelLoadError}</p>}
      <DialogFooter>
        <DialogButton text="Visit Level" disabled={!levelUrl} onClick={() => { if (levelUrl) onLoadLevel(levelUrl); }}/>
        <DialogButton text="Complete Level" onClick={() => onRevealLevel()}/>
        <DialogButton text="Reset Level" onClick={() => onResetLevel()}/>
        <DialogButton text="Exit" onClick={() => onReturn()}/>
      </DialogFooter>
    </ModalDialog>
  );
}

export default DeveloperDialog;
