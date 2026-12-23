import BookStartPage from './BookStartPage';
import ChapterStartPage from './ChapterStartPage';
import ConclusionPage from './ConclusionPage';
import BlankPage from './BlankPage';
import TallyPage from './TallyPage';
import ChapterEndPage from './ChapterEndPage';
import ProsePage from './ProsePage';

type BookPage = BookStartPage | ChapterStartPage | ConclusionPage | BlankPage | TallyPage | ChapterEndPage | ProsePage;

export default BookPage;