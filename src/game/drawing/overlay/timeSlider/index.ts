/* This file exposes the canvas time slider and its marker APIs.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

export { calcBottomControlGeometry, TIME_SLIDER_BOTTOM_RATIO } from "./bottomControlGeometry";
export { drawCanvasPlaybackButton, drawTimeSlider } from "./timeSliderDrawUtil";
export { getPreparedCanvasTimeSlider, prepareCanvasTimeSlider } from "./canvasMarkerCache";
export { default as CanvasTimeSlider } from "./CanvasTimeSlider";