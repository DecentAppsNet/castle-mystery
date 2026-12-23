import BookPageBase from './BookPageBase';

type ProsePage = BookPageBase<'prose'> & {
  readonly proseText:string
};

export default ProsePage;