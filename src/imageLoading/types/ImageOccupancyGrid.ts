type ImageOccupancyGrid = Readonly<{
  columnCount:number,
  rowCount:number,
  occupiedCells:Uint32Array
}>;

export default ImageOccupancyGrid;