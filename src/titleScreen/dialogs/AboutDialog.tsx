import { convertStraightQuotesToDirectional } from "@/common/quoteUtil";
import OkayDialog from "@/components/modalDialogs/OkayDialog";

type Props = {
  onOkay:() => void,
  isOpen:boolean
}

const description = `This is an "alpha" release of Castle Mystery. ` + 
  `I'm not accepting bug reports yet, let alone fistfuls of cash. But you can try out this painfully early version. ` +
  `Hey! I haven't posted about the game at all. So how did you get here? Very suspicious. -Erik`;

function AboutDialog({onOkay, isOpen}:Props) {
  return <OkayDialog 
    title="About Castle Mystery"
    description={convertStraightQuotesToDirectional(description)}
    isOpen={isOpen} 
    onOkay={onOkay}
  />;
}

export default AboutDialog;