// Site visibility. false: every page sends visitors to /locked, the coming soon screen,
// where the access code (UNLOCK_CODE in Cloudflare) opens the full site. See worker/index.ts.
// main keeps this false and develop keeps it true. .gitattributes tells merges to keep
// each branch's own value, so merge develop into main freely.
export const unveiled = false;
