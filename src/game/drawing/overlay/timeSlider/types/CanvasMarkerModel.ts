import ItineraryEncounter from "./ItineraryEncounter";
import TimeRange from "./TimeRange";

type CanvasMarkerModel = {
  roomEntryTimes:number[],
  speechRanges:TimeRange[],
  obscuredRanges:TimeRange[],
  encounters:ItineraryEncounter[]
};

export default CanvasMarkerModel;