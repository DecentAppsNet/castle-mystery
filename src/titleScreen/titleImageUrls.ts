/* This file defines canonical title artwork URLs.
   If this file grows beyond 500 lines of code, read the "Refactoring Large Files" section in CONTRIBUTING.md before making changes. */

import { getBodyImageAssetUrl } from '@/game/imageUrlUtil';

export const CASTLE_URL = '/assets/title/castle.png';
export const CLOUD_URLS = Array.from({ length:6 }, (_, index) => `/assets/title/cloud${index + 1}.png`);
export const FREDERICK_HEAD_URL = getBodyImageAssetUrl('kingFred.png');
export const FURIA_FLYING_URL = '/assets/title/furiaFlying.png';
export const FURIA_PERCHING_URL = '/assets/title/furiaPerching.png';