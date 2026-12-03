/* This file defines canonical title artwork URLs.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

export const CASTLE_URL = '/assets/title/castle.png';
export const CLOUD_URLS = Array.from({ length:6 }, (_, index) => `/assets/title/cloud${index + 1}.png`);