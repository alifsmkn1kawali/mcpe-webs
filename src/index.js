// Cloudflare Worker: inject Open Graph tags for social crawlers on /news/:id
// and proxy base64 post images so WhatsApp/FB can preview them.
const API_KEY = 'AIzaSyAbJ1uagwTEquR7hVVL2iOvsrMb2BeDhbc';
const PROJECT = 'minecraft-80bb0';
const DEFAULT_OG = '/assets/og-image.jpg';
const BOT_RE = /whatsapp|facebookexternalhit|twitterbot|slackbot|telegrambot|discordbot|linkedinbot|googlebot|bingbot|crawler|spider|preview/i;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = url.origin;

    // Image proxy for base64 post images
    const imgMatch = url.pathname.match(/^\/og-image\/([^/?#]+)/);
    if (imgMatch) {
      const id = decodeURIComponent(imgMatch[1]);
      const post = await fetchPost(id);
      if (!post) return new Response('Not found', { status: 404 });
      const data = post.imageData || '';
      const m = data.match(/^data:([^;]+);base64,(.+)$/s);
      if (!m) return new Response('No image', { status: 404 });
      const bytes = Uint8Array.from(atob(m[2]), c => c.charCodeAt(0));
      return new Response(bytes, {
        headers: { 'content-type': m[1], 'cache-control': 'public, max-age=86400' }
      });
    }

    const postMatch = url.pathname.match(/^\/news\/([^/?#]+)/);
    if (postMatch) {
      const ua = request.headers.get('user-agent') || '';
      if (BOT_RE.test(ua)) {
        const id = decodeURIComponent(postMatch[1]);
        const post = await fetchPost(id);
        const title = post?.title || 'Zephyra SMP';
        let body = (post?.body || '').slice(0, 200);
        if (post?.postType === 'poll' && Array.isArray(post.pollOptions) && post.pollOptions.length) {
          const opts = post.pollOptions.map((o, i) => `${i + 1}. ${o}`).join(' | ');
          body = (body ? body + ' — ' : '') + 'Voting: ' + opts;
          body = body.slice(0, 200);
        }
        let ogImage = origin + DEFAULT_OG;
        if (post?.imageUrl) ogImage = post.imageUrl;
        else if (post?.imageData) ogImage = origin + '/og-image/' + encodeURIComponent(id);
        const html = `<!doctype html><html lang="id"><head>
<meta charset="utf-8">
<title>${esc(title)} &middot; Zephyra SMP</title>
<meta name="description" content="${esc(body)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(body)}">
<meta property="og:url" content="${esc(url.href)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:site_name" content="Zephyra SMP">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(body)}">
<meta name="twitter:image" content="${esc(ogImage)}">
</head><body><h1>${esc(title)}</h1><p>${esc(body)}</p></body></html>`;
        return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } });
      }
    }

    // Default: serve static assets (SPA fallback handled by assets config)
    return env.ASSETS.fetch(request);
  }
};

async function fetchPost(id) {
  try {
    const res = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/news/${encodeURIComponent(id)}?key=${API_KEY}`);
    if (!res.ok) return null;
    const data = await res.json();
    const f = data.fields || {};
    const get = (k) => f[k]?.stringValue ?? '';
    const pollOptions = (f.pollOptions?.arrayValue?.values || []).map(v => v.stringValue).filter(Boolean);
    return {
      title: get('title'),
      body: get('body'),
      imageData: get('imageData'),
      imageFormat: get('imageFormat'),
      imageUrl: get('imageUrl'),
      postType: get('postType'),
      pollOptions
    };
  } catch (e) {
    return null;
  }
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
