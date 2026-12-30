import { afterEach, expect, it, vi } from 'vitest';
import { ImageSet } from '@/imageLoading';
import { loadLevelFromUrl } from '@/levelLoading';
import { getBookSaveState } from '@/persistence/bookSaveState';
import { init } from '../interactions/initialization';
import updatedBookText from './fixtures/updated-book.md?raw';

vi.mock('@/persistence/bookSaveState', () => ({ getBookSaveState:vi.fn() }));
vi.mock('@/levelLoading', () => ({ loadLevelFromUrl:vi.fn() }));
vi.mock('@/imageLoading', async importOriginal => ({
  ...await importOriginal<typeof import('@/imageLoading')>(), updateImageSetForLevel:vi.fn()
}));
vi.mock('../levelPreparation', () => ({ prepareLevelState:vi.fn() }));

afterEach(() => vi.unstubAllGlobals());

it('refreshes authored chapters when resuming without discarding book progress', async () => {
  const firstUrl = '/levels/first.md';
  const resumeUrl = '/levels/second.md';
  const note = { kind:'note', pageI:1, styleNo:0, text:'Check the key', xPercent:20, yPercent:30 } as const;
  vi.mocked(getBookSaveState).mockResolvedValue({ kind:'found', saveState:{
    version:1, pageNo:2, levelUrls:[firstUrl, resumeUrl], lastLevelUrl:resumeUrl,
    pages:[
      { kind:'blank', chapterNo:0, headingText:'' },
      { kind:'bookStart', chapterNo:0, headingText:'', title:'Saved title', subtitle:null, author:'Author' }
    ],
    pieceStack:[note]
  } });
  vi.mocked(loadLevelFromUrl).mockResolvedValue({ level:{} } as Awaited<ReturnType<typeof loadLevelFromUrl>>);
  vi.stubGlobal('window', { location:{ pathname:'/' } });
  const fetchMock = vi.fn().mockResolvedValue(new Response(updatedBookText));
  vi.stubGlobal('fetch', fetchMock);

  const { bookState, bookLoadKind } = await init(new ImageSet(), vi.fn());

  expect(bookLoadKind).toBe('restored');
  expect(fetchMock).toHaveBeenCalledWith('/levels/book.md', { cache:'no-store' });
  expect(bookState.levelUrls).toEqual([firstUrl, resumeUrl, '/levels/third.md']);
  expect(loadLevelFromUrl).toHaveBeenCalledWith(resumeUrl);
  expect(bookState.pageNo).toBe(2);
  expect(bookState.pages[1]).toMatchObject({ title:'Saved title' });
  expect(bookState.pieceStack).toEqual([note]);
});