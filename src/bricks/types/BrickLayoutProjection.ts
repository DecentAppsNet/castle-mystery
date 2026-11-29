// "Height-ratio" and "width-ratio" mean "ratio of canvas height" or "...width". The height-ratio unit is sometimes used for 

import Point from "@/game/types/Point"

// horizontal calculations to preserve aspect ratio.
type BrickLayoutProjection = {
  canvasOrigin:Point, // Width-ratio and height-ratio units. Defines where the 0,0,0 world origin is drawn on canvas, e.g. [.5,.5] centers origin in canvas.
  worldToScreenScale:number, // Multiply by world X/width and world Y/height to scale these to height-ratio units, e.g. .1 gives a brick of width 1, a width of .1 in height-ratio units, and if the canvas was 400 pixels high, that would convert to 40 canvas pixels.
  horizontalDepthShift:number, // Multiply world Z by this value to determine horizontal offset used for drawing to canvas
  verticalDepthShift:number // Multiply world Z by this value to determine vertical offset used for drawing to canvas
}

export default BrickLayoutProjection;