/**
 * 豆包 AI CORS 代理 — Cloudflare Worker
 *
 * 部署后在前端「API 地址」填入 Worker URL，例如：
 *   https://kitty-tarot-proxy.<your-subdomain>.workers.dev
 *
 * 模式 A（推荐）：Worker 环境变量存密钥，浏览器不传 Key
 *   ARK_API_KEY    = 你的火山方舟 API Key
 *   ARK_MODEL_ID   = ep-xxxxxxxx（可选，前端 modelId 可覆盖）
 *   ALLOWED_ORIGINS = https://yourname.github.io,http://127.0.0.1:8080
 *
 * 模式 B：浏览器 BYOK，Worker 仅转发（解决 CORS）
 *   前端照常填 API Key，Worker 转发 Authorization 头
 */

const DEFAULT_UPSTREAM = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

export default {
  async fetch(request, env) {
    const allowed = parseOrigins(env.ALLOWED_ORIGINS);
    const origin = request.headers.get('Origin') || '';

    if (request.method === 'OPTIONS') {
      return corsResponse(null, 204, origin, allowed);
    }

    if (request.method !== 'POST') {
      return corsResponse(JSON.stringify({ error: { message: 'POST only' } }), 405, origin, allowed, 'application/json');
    }

    if (allowed.length && origin && !allowed.includes(origin)) {
      return corsResponse(JSON.stringify({ error: { message: 'Origin not allowed' } }), 403, origin, allowed, 'application/json');
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return corsResponse(JSON.stringify({ error: { message: 'Invalid JSON' } }), 400, origin, allowed, 'application/json');
    }

    const apiKey =
      env.ARK_API_KEY ||
      request.headers.get('X-Ark-Api-Key') ||
      (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');

    if (!apiKey) {
      return corsResponse(
        JSON.stringify({ error: { message: 'Missing API key. Set ARK_API_KEY on Worker or send Authorization header.' } }),
        401,
        origin,
        allowed,
        'application/json'
      );
    }

    const model = body.model || env.ARK_MODEL_ID;
    if (!model) {
      return corsResponse(JSON.stringify({ error: { message: 'Missing model id' } }), 400, origin, allowed, 'application/json');
    }

    const upstream = env.ARK_UPSTREAM || DEFAULT_UPSTREAM;

    try {
      const upstreamRes = await fetch(upstream, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          ...body,
          model,
          stream: false,
        }),
      });

      const text = await upstreamRes.text();
      return corsResponse(text, upstreamRes.status, origin, allowed, upstreamRes.headers.get('Content-Type') || 'application/json');
    } catch (err) {
      return corsResponse(
        JSON.stringify({ error: { message: `Upstream error: ${err.message}` } }),
        502,
        origin,
        allowed,
        'application/json'
      );
    }
  },
};

function parseOrigins(value) {
  if (!value) return [];
  return value.split(',').map(s => s.trim()).filter(Boolean);
}

function corsResponse(body, status, origin, allowed, contentType = 'text/plain') {
  const headers = new Headers();
  if (contentType) headers.set('Content-Type', contentType);
  if (origin && (!allowed.length || allowed.includes(origin))) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
  } else if (!allowed.length) {
    headers.set('Access-Control-Allow-Origin', '*');
  }
  headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Ark-Api-Key');
  headers.set('Access-Control-Max-Age', '86400');
  return new Response(body, { status, headers });
}
