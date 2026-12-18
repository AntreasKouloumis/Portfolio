// Runs in front of the static site on Cloudflare.
// While the site is not unveiled (src/data/flags.ts), every page sends visitors to /locked,
// where the access code unlocks the full site for 30 days. The code lives in the
// UNLOCK_CODE secret in Cloudflare, never in this repo.
import { unveiled } from '../src/data/flags';

interface Env {
  ASSETS: Fetcher;
  UNLOCK_CODE?: string;
}

const COOKIE = 'ak_access';
const MONTH = 60 * 60 * 24 * 30;

// Files the locked page itself needs
const OPEN = [/^\/locked\/?$/, /^\/_astro\//, /^\/favicon/, /^\/apple-touch-icon/, /^\/og\.png$/];

async function token(code: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`antreaskouloumis:${code}`));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readCookie(request: Request, name: string) {
  for (const part of (request.headers.get('Cookie') ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
}

// Only send people back to a page on this site
function safePath(value: unknown) {
  const path = String(value ?? '/');
  return path.startsWith('/') && !path.startsWith('//') ? path : '/';
}

function redirect(location: string, cookie?: string) {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
  if (cookie) headers.set('Set-Cookie', cookie);
  return new Response(null, { status: 303, headers });
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);

    // UNLOCK_CODE holds the access code, or OPEN to let everyone in without the code page,
    // or CLOSED to keep everyone out. Set it with "Set Password Portfolio.bat" in the Projects folder.
    const code = env.UNLOCK_CODE?.trim();
    const open = code?.toUpperCase() === 'OPEN';
    const closed = code?.toUpperCase() === 'CLOSED';

    if (unveiled || open) {
      if (url.pathname.startsWith('/locked')) return redirect('/');
      return env.ASSETS.fetch(request);
    }


    if (url.pathname === '/unlock' && request.method === 'POST') {
      const form = await request.formData();
      const next = safePath(form.get('next'));
      if (code && !closed && String(form.get('code') ?? '').trim() === code) {
        return redirect(next, `${COOKIE}=${await token(code)}; Path=/; Max-Age=${MONTH}; HttpOnly; Secure; SameSite=Lax`);
      }
      return redirect(`/locked/?e=1&next=${encodeURIComponent(next)}`);
    }

    if (OPEN.some((pattern) => pattern.test(url.pathname))) return env.ASSETS.fetch(request);

    if (code && !closed && readCookie(request, COOKIE) === (await token(code))) {
      const response = await env.ASSETS.fetch(request);
      const unlocked = new Response(response.body, response);
      // no-cache: the browser keeps its copy but checks for a newer one, so a deploy shows at once
      unlocked.headers.set('Cache-Control', 'private, no-cache');
      unlocked.headers.set('X-Robots-Tag', 'noindex');
      return unlocked;
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Not found', { status: 404 });
    return redirect(`/locked/?next=${encodeURIComponent(url.pathname + url.search)}`);
  },
};
