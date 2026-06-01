# Configure img.yurizaka.com for Supabase-stored images (Cloudflare)

This document explains how to (A) point the custom image hostname `img.yurizaka.com` to your Supabase storage (via Cloudflare), and (B) configure this app to use that hostname for uploaded images.

Summary
- The server upload endpoint (`/api/uploads/image`) already supports returning a proxied public URL when `IMAGE_PROXY_BASE_URL` or `NEXT_PUBLIC_IMAGE_PROXY_BASE_URL` is set.
- Set `IMAGE_PROXY_BASE_URL=https://img.yurizaka.com` in your runtime environment.
- Configure Cloudflare DNS and a proxy (recommended: Cloudflare Worker or a CNAME + Page Rule) to forward requests to your Supabase project's public storage URL.

Option A — Simple CNAME + Cloudflare proxy (quick, may require HTTP->HTTPS handling)
1. In your DNS provider (or Cloudflare), create a CNAME record:

   - Name: `img` (so `img.yurizaka.com`)
   - Target: `<your-project>.supabase.co` (replace with your Supabase project host)
   - TTL: Auto
   - Proxy status: Proxied (the orange cloud) — this enables Cloudflare to proxy traffic through `img.yurizaka.com`.

2. In Cloudflare, ensure SSL/TLS is set to `Full` or `Full (strict)`.

3. Set `IMAGE_PROXY_BASE_URL` (or `NEXT_PUBLIC_IMAGE_PROXY_BASE_URL`) in your app’s environment to `https://img.yurizaka.com`.

Notes about Option A:
- This method proxies all paths under `img.yurizaka.com/*` to `https://<your-project>.supabase.co/*`. Supabase public storage URLs look like `https://<project>.supabase.co/storage/v1/object/public/<bucket>/<path>` so the proxied path will match and serve the same object.
- Some hosting/CDN edge cases might require adding Page Rules or worker logic to rewrite or preserve query strings.

Option B — Cloudflare Worker (recommended for robust control)
1. Create a Cloudflare Worker that rewrites incoming requests to Supabase storage and returns the proxied response. Example Worker script (simplified):

```js
addEventListener('fetch', event => {
  event.respondWith(handle(event.request));
});

async function handle(req) {
  const url = new URL(req.url);
  // forward to your Supabase storage host
  const supabaseHost = '<your-project>.supabase.co';
  const target = `https://${supabaseHost}${url.pathname}${url.search}`;
  const res = await fetch(target, {
    method: req.method,
    headers: req.headers,
  });
  // return response as-is (you can adjust cache headers here)
  return res;
}
```

2. Deploy the Worker and bind it to the route `img.yurizaka.com/*`.
3. Set `IMAGE_PROXY_BASE_URL=https://img.yurizaka.com` in your app environment.

Why use a Worker?
- You can set caching headers, authentication, or modifications without changing Supabase.
- Workers give better control over TLS/headers and can add short TTL caching at the edge.

Environment variables to set in your deployment (Vercel/Cloud/Env file)
- `NEXT_PUBLIC_SUPABASE_URL` — new Supabase project URL (e.g. https://<project>.supabase.co)
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (server-side only)
- `IMAGE_PROXY_BASE_URL` or `NEXT_PUBLIC_IMAGE_PROXY_BASE_URL` — set to `https://img.yurizaka.com`
- `SUPABASE_STORAGE_BUCKET` — (optional) bucket name, default `article_images`.

Testing locally
1. Start your app and ensure `IMAGE_PROXY_BASE_URL` is set in your local `.env.local`.
2. Upload an image using the editor paste — the `/api/uploads/image` route will return a JSON like:

```json
{ "url": "https://img.yurizaka.com/storage/v1/object/public/article_images/posts/2026/05/<id>-file.jpg", "originUrl": "https://<project>.supabase.co/storage/v1/object/public/..." }
```

3. Open the returned `url` in a browser — it should load via `img.yurizaka.com`.

Security
- Keep `SUPABASE_SERVICE_ROLE_KEY` secret — only set it in server environments (Vercel secret, etc.).
- If you allow public uploads, consider adding virus scanning or size limits (the upload route already enforces 10MB).

If you want, I can:
- Add an example Cloudflare Worker script with cache-control headers and CORS handling.
- Add a small integration test that uploads an image and validates the proxied URL returns 200.
