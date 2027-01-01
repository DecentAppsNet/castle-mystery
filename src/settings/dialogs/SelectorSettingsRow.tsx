import { useState, useEffect, ReactNode } from "react";

import Selector from "@/components/selector/Selector"
import commonStyles from '@/components/commonStyles.module.css';
import SettingOption from "./types/SettingOption";
import styles from './SettingsDialog.module.css';

type Props = {
  label:string,
  options:SettingOption[],
  selectedId:string,
  onChange:(nextId:string) => void
}

function _findOptionNoById(id:string, options:SettingOption[]):number {
  for(let optionNo = 0; optionNo < options.length; ++optionNo) {
    if (options[optionNo].id === id) return optionNo;
  }
  return 0;
}

function _optionsToPopoverContent(options:SettingOption[]):ReactNode[]|undefined {
  if (options.every(o => o.explanation === null)) return undefined;
  return options.map(o => {
    return o.explanation === null ? null : <p>{o.explanation}</p>
  });
}

function SelectorSettingsRow({label, options, selectedId, onChange}:Props) {
  const [displayNames, setDisplayNames] = useState<string[]>([]);
  const [selectedOptionNo, setSelectedOptionNo] = useState<number>(-1);
  const [popoverContent, setPopoverContent] = useState<ReactNode[]|undefined>(undefined);

  useEffect(() => {
    setDisplayNames(options.map(o => o.displayName));
    setPopoverContent(_optionsToPopoverContent(options));
    setSelectedOptionNo(_findOptionNoById(selectedId, options));
  }, [options, selectedId]);

  function _onChange(nextOptionNo:number) {
    onChange(options[nextOptionNo].id);
  }
  
  return (
    <div className={styles.selectorRow}>
      <span className={`${styles.selectorLabel} ${commonStyles.disableSelect}`}>{label}:</span>
      <Selector
        optionNames={displayNames}
        selectedOptionNo={selectedOptionNo}
        popoverContent={popoverContent}
        onChange={_onChange}
      />
    </div>
  );
}

export default SelectorSettingsRow;