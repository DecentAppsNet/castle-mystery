import Rect from '@/game/types/Rect';
import ImageOccupancyGrid from './ImageOccupancyGrid';

type ImageAsset = Readonly<{
  image:ImageBitmap,
  punchMaskImage:ImageBitmap|null,
  visibleSourceRect:Rect|null,
  occupancyGrid:ImageOccupancyGrid|null
}>;

export default ImageAsset;