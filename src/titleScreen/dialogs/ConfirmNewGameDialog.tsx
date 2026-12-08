import ConfirmCancelDialog from "@/components/modalDialogs/ConfirmCancelDialog";

type Props = {
  onConfirm:() => void,
  onCancel:() => void,
  isOpen:boolean
}

function ConfirmNewGameDialog({onConfirm, onCancel, isOpen}:Props) {
  return <ConfirmCancelDialog 
    title="Start New Game" 
    description="You will lose all progress in your current game if you start a new game." 
    isOpen={isOpen} 
    confirmText="Delete Existing Game"
    onCancel={onCancel} 
    onConfirm={onConfirm} 
  />;
}

export default ConfirmNewGameDialog;