import CharacterEffectDrawContext from "@/game/effects/types/CharacterEffectDrawContext"
import CharacterWithEffects from "@/game/types/CharacterWithEffects"
import ResolvedBodyPart from "@/game/characterBody/types/ResolvedBodyPart";

type CharacterEffectDrawEntry = Readonly<{
  character:CharacterWithEffects,
  characterContext:CharacterEffectDrawContext,
  renderedParts:readonly ResolvedBodyPart[]
}>;

export default CharacterEffectDrawEntry;