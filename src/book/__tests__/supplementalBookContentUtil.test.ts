import { describe, expect, it } from 'vitest';
import { parseSections, parseUniqueNameValueLines } from '@/common/markdownUtil';
import { resolveSupplementalBookContent } from '../supplementalBookContentUtil';
import bookText from './fixtures/book-supplemental.md?raw';

const sections = parseSections(bookText, 1, true);
const { beforeLevelsContent } = parseUniqueNameValueLines(sections.general, 'book general', true);

describe('resolveSupplementalBookContent()', () => {
  it('accepts a book with neither optional field', () => {
    expect(resolveSupplementalBookContent(undefined, undefined)).toEqual([]);
  });

  it('returns no entries when definitions are present but no list is authored', () => {
    expect(resolveSupplementalBookContent(sections.contents, undefined)).toEqual([]);
  });

  it('resolves raw names in reference order, including repeated entries', () => {
    expect(resolveSupplementalBookContent(sections.contents, beforeLevelsContent).map(entry => entry.title))
      .toEqual(['Empty Entry', '\u201CA Foreword\u201D', 'Empty Entry']);
  });

  it('trims the body and converts directional quotes without removing internal breaks', () => {
    expect(resolveSupplementalBookContent(sections.contents, '"a foreword"')).toEqual([
      { title:'\u201CA Foreword\u201D', text:'\u201CWelcome,\u201D the translator said.\n\nThe tale begins here.' }
    ]);
  });

  it('allows an empty body', () => {
    expect(resolveSupplementalBookContent(sections.contents, 'empty entry')).toEqual([{ title:'Empty Entry', text:'' }]);
  });

  it('rejects duplicate normalized names even without a reference list', () => {
    const contents = sections.contents.replace('## Unused Entry', '## empty ENTRY');
    expect(() => resolveSupplementalBookContent(contents, undefined)).toThrow("Duplicate book content name 'empty ENTRY'");
  });

  it('rejects an empty reference list', () => {
    expect(() => resolveSupplementalBookContent(sections.contents, '')).toThrow('Empty book content reference');
  });

  it('rejects an empty reference between separators', () => {
    expect(() => resolveSupplementalBookContent(sections.contents, 'empty entry | | "a foreword"'))
      .toThrow('Empty book content reference');
  });

  it('rejects an unknown reference', () => {
    expect(() => resolveSupplementalBookContent(sections.contents, 'epilogue')).toThrow("Unknown book content reference 'epilogue'");
  });

  it('rejects a reference without a contents section', () => {
    expect(() => resolveSupplementalBookContent(undefined, 'foreword')).toThrow("Unknown book content reference 'foreword'");
  });
});