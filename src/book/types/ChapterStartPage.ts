import BookPageBase from './BookPageBase';

type ChapterStartPage = BookPageBase<'chapterStart'> & {
  readonly levelUrl:string|null,
  title:string,
  chapterNo:number,
  description:string
}

export default ChapterStartPage;