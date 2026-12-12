type ScalingFactors = Readonly<{
  sourceX: number,
  sourceY: number,
  sourceWidth: number,
  sourceHeight: number,
  scaleX: number,
  translateX: number,
  scaleY: number,
  translateY: number,
  roomFontHeight: number,
  roomLineWidth: number,
  unclampedRoomLineWidth: number,
  destWidth: number,
  destHeight: number
}>

export default ScalingFactors;
