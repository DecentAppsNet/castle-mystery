/* This file resolves authored supplemental book content.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { parseSectionEntriesWithLines } from '@/common/markdownUtil';
import { convertStraightQuotesToDirectional } from '@/common/quoteUtil';
import { normalizeId } from '@/game/idUtil';

type SupplementalBookEntry = { readonly title:string; readonly text:string };

export function resolveSupplementalBookContent(contents:string|undefined, references:string|undefined):readonly SupplementalBookEntry[] {
  // Validate all definitions, including those outside the requested list.
  const entries = new Map<string, SupplementalBookEntry>();
  for (const { name, value } of parseSectionEntriesWithLines(contents ?? '', 2)) {
    const entryId = normalizeId(name);
    if (entries.has(entryId)) throw new Error(`Duplicate book content name '${name}'.`);
    entries.set(entryId, { title:convertStraightQuotesToDirectional(name), text:convertStraightQuotesToDirectional(value.trim()) });
  }

  // Resolve raw references before applying display conventions.
  if (references === undefined) return [];
  return references.split('|').map(reference => {
    const entryId = normalizeId(reference);
    if (entryId === '') throw new Error('Empty book content reference.');
    const entry = entries.get(entryId);
    if (!entry) throw new Error(`Unknown book content reference '${reference.trim()}'.`);
    return entry;
  });
}