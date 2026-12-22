import CharacterWithEffects from "./CharacterWithEffects"
import Room from "./Room"

type TimelineSnapshot = {
  activeCharacter:CharacterWithEffects,
  activeRoom:Room,
  characters:CharacterWithEffects[],
  rooms:Room[],
  movingCharacterIds:ReadonlySet<string>,
  fadeOutAmount:number,
  intertitle:string|null,
  backgroundImageUrl:string|null
}

export default TimelineSnapshot;