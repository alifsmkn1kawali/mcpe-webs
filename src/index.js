// Cloudflare Worker: serve SPA but inject per-post Open Graph tags for /news/:id
// so WhatsApp/FB/Telegram previews show the shared post (title, desc, image).
const API_KEY = 'AIzaSyAbJ1uagwTEquR7hVVL2iOvsrMb2BeDhbc';
const PROJECT = 'minecraft-80bb0';
const DEFAULT_OG = '/assets/og-image.jpg';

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
      const id = decodeURIComponent(postMatch[1]);
      const post = await fetchPost(id);
      // Fetch the SPA shell
      const assetRes = await env.ASSETS.fetch(origin + '/index.html');
      let html = await assetRes.text();
      if (!html) {
        // fallback: fetch directly
        const r2 = await fetch(origin + '/index.html');
        html = await r2.text();
      }
      if (post && post.title) {
        const title = post.title;
        let body = (post.body || '').slice(0, 200);
        if (post.postType === 'poll' && Array.isArray(post.pollOptions) && post.pollOptions.length) {
          const opts = post.pollOptions.map((o, i) => `${i + 1}. ${o}`).join(' | ');
          body = ((body ? body + ' - ' : '') + 'Voting: ' + opts).slice(0, 200);
        }
        let ogImage = origin + DEFAULT_OG;
        if (post.imageUrl) ogImage = post.imageUrl;
        else if (post.imageData) ogImage = origin + '/og-image/' + encodeURIComponent(id);

        html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)} &middot; Zephyra SMP</title>`);
        html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(body)}">`);
        html = html.replace(/<meta property="og:type" content="[^"]*">/, `<meta property="og:type" content="article">`);
        html = html.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`);
        html = html.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(body)}">`);
        html = html.replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${esc(url.href)}">`);
        html = html.replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${esc(ogImage)}">`);
        html = html.replace(/<meta property="og:image:secure_url" content="[^"]*">/, `<meta property="og:image:secure_url" content="${esc(ogImage)}">`);
        html = html.replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(title)}">`);
        html = html.replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(body)}">`);
        html = html.replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${esc(ogImage)}">`);
      }
      return new Response(html, {
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' }
      });
    }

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
