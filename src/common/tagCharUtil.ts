import { assert } from "decent-portal";

// Return an unprintable character that encodes a number.
export function tag(code:number):string {
  assert(code >= 0 && code < 95); // Available range of unprintable unicode chars.
  return String.fromCodePoint(0xE0020 + code);
}

/** @internal Used by tests to check for a tag without matching the surrounding text. */
export function hasTag(text:string, code:number):boolean {
  const tagChar = tag(code);
  return text.indexOf(tagChar) !== -1;
}