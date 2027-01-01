import Effect from './Effect';

/* This specializes the existing animation, not a second effect scheduled alongside it.
  Takes assign the item at animation start; drops and gives retain it until animation end.
  In each case the character with the effect owns the item while it is in transit.

  Normally effect-specific data stays inside handler closures. The popover also needs
  the item ID so it can omit that item during the animation without changing ownership
  timing or storing a separate inventory for display. Keep this exception off Effect. */
type ItemTransferEffect = Effect & {
  kind:'takeItem'|'dropItem'|'giveItem',
  itemId:string
};

export function isItemTransferEffect(effect:Effect):effect is ItemTransferEffect {
  return effect.kind === 'takeItem' || effect.kind === 'dropItem' || effect.kind === 'giveItem';
}

export default ItemTransferEffect;