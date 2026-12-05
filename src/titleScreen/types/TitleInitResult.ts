import type { ImageSet } from '@/imageLoading';

type TitleInitResult = {
  imageSet:ImageSet,
  isBookSaveStateAvailable:boolean,
  shouldConfirmNewGame:boolean
};

export default TitleInitResult;