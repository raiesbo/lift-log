/**
 * Client-side routing, done so that a *missing asset* is still a 404.
 *
 * Cloudflare's own not-found handling answers anything it cannot find with `index.html` and a
 * 200 — routes and assets alike. For `/history` that is exactly right. For `/assets/index-<hash>.js`
 * it is the bug that took this app down: a deploy that lands between a document's request and its
 * script's leaves the browser asking for a chunk the new deployment no longer carries, and a
 * 200 + text/html where a module should be does not throw. It renders nothing, and `#root` is
 * left empty behind a painted ground.
 *
 * Workbox is the half that makes it permanent. It precaches on a 200 without inspecting the body,
 * so the HTML is written into the precache under a `.js` URL and served from there on every later
 * load, offline included. Install is atomic — a real 404 would have failed it and left the last
 * working service worker in place, which is the behaviour this file restores.
 *
 * So the fallback is gated on the request wanting a document at all. A navigation sends
 * `Accept: text/html`; a `<script>`, a stylesheet and a `fetch()` do not, and they get the 404
 * they should have had. `_routes.json` keeps `/assets/*` out of here entirely, so the hot path
 * never invokes a Worker and this runs only for the handful of requests that can need it.
 *
 * **This file is inert until Pages' not-found handling is set back to "none".** While that setting
 * is on, `next()` resolves to the 200 fallback rather than a 404 and every request returns
 * unchanged.
 */
export async function onRequest(context) {
  const response = await context.next()
  if (response.status !== 404) return response

  const { request, env } = context
  const accept = request.headers.get('Accept') ?? ''
  if (request.method !== 'GET' || !accept.includes('text/html')) return response

  // ASSETS.fetch applies `_headers`, so the copy carries the CSP; a Response built from scratch here
  // would serve the app's document with no policy at all.
  const index = await env.ASSETS.fetch(new URL('/index.html', request.url))
  const headers = new Headers(index.headers)
  headers.set('content-type', 'text/html; charset=utf-8')
  // Same reason nginx.conf gives it `no-cache`: this document names the hashed chunks and gates
  // every service-worker update.
  headers.set('cache-control', 'public, max-age=0, must-revalidate')
  return new Response(index.body, { status: 200, headers })
}
