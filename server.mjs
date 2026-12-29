import http from 'node:http';
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const CURATED_PATH = path.join(DATA_DIR, 'curated.json');
const LIVE_CACHE_PATH = path.join(DATA_DIR, 'live_cache.json');
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 3456;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon'
};

const AI_KEYWORD_RE =
  /\b(ai|llm|gpt|openai|chatgpt|codex|anthropic|claude|google|gemini|deepmind|antigravity|deepseek|qwen|alibaba|meta|llama|muse|mistral|grok|xai|copilot|cursor|windsurf|minimax|hunyuan|glm|kimi|ernie|model|agent|token|quota|reset)\b|(开源|大模型|智能体|千问|混元|豆包|智谱|文心|月之暗面|额度|重置|降价|算力|昇腾)/i;

const COMPANY_RULES = [
  { name: 'Anthropic', re: /\b(anthropic|claude)\b/i, region: 'global', theme: 'terracotta' },
  { name: 'OpenAI', re: /\b(openai|chatgpt|gpt-\d|gpt-ada|codex|voyager|skydive)\b/i, region: 'global', theme: 'emerald' },
  { name: 'Google', re: /\b(google|deepmind|gemini|antigravity)\b/i, region: 'global', theme: 'blue' },
  { name: 'DeepSeek', re: /\b(deepseek)\b/i, region: 'china', theme: 'blue' },
  { name: '阿里 Qwen', re: /\b(qwen|千问|百炼|alibaba)\b/i, region: 'china', theme: 'amber' },
  { name: 'Meta', re: /\b(meta ai|llama|muse glimmer)\b/i, region: 'global', theme: 'blue' },
  { name: 'Mistral', re: /\b(mistral)\b/i, region: 'global', theme: 'amber' },
  { name: 'xAI', re: /\b(xai|grok)\b/i, region: 'global', theme: 'slate' },
  { name: 'GitHub', re: /\b(github|copilot)\b/i, region: 'global', theme: 'indigo' },
  { name: 'MiniMax', re: /\b(minimax|海螺)\b/i, region: 'china', theme: 'rose' },
  { name: '腾讯混元', re: /\b(hunyuan|混元|workbuddy)\b/i, region: 'china', theme: 'blue' },
  { name: '字节豆包', re: /\b(doubao|豆包|seedance|字节)\b/i, region: 'china', theme: 'indigo' },
  { name: '智谱 GLM', re: /\b(zhipu|智谱|glm|autoglm)\b/i, region: 'china', theme: 'blue' },
  { name: 'Kimi', re: /\b(kimi|moonshot|月之暗面)\b/i, region: 'china', theme: 'slate' },
  { name: '百度文心', re: /\b(ernie|文心|百度)\b/i, region: 'china', theme: 'blue' }
];

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function stripTags(str = '') {
  return decodeHtmlEntities(str)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/([’'])\s+(s|t|re|ve|ll|d|m)\b/gi, '$1$2')
    .trim();
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(re);
  return m ? m[1].trim() : '';
}

function extractAtomLink(block) {
  const alt = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (alt) return decodeHtmlEntities(alt[1]);
  const any = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (any) return decodeHtmlEntities(any[1]);
  return stripTags(extractTag(block, 'link'));
}

function normalizeDate(raw) {
  if (!raw) return new Date().toISOString().slice(0, 10);
  const ts = Date.parse(raw);
  if (Number.isNaN(ts)) return new Date().toISOString().slice(0, 10);
  return new Date(ts).toISOString().slice(0, 10);
}

function inferMeta(title, summary, feed) {
  const text = `${title} ${summary}`;
  let company = feed.defaultCompany || 'AI';
  let region = feed.region || 'global';
  let visualTheme = region === 'china' ? 'amber' : 'slate';

  for (const rule of COMPANY_RULES) {
    if (rule.re.test(text)) {
      company = rule.name;
      region = rule.region;
      visualTheme = rule.theme;
      break;
    }
  }

  let category = 'model';
  if (/\b(quota|reset|rate[- ]?limit|usage[- ]?limit|credits?|discount|promo|holiday|sale|price drop)\b|(额度|重置|福利|降价|优惠|5折|7折|活动|半价)/i.test(text)) {
    category = 'quota';
  } else if (/\b(secret scanning|safety|policy|guardrail|constitution|cyber|security|alignment|vulnerabilit(?:y|ies))\b|(安全|护栏|政策|漏洞|合规)/i.test(text)) {
    category = 'safety';
  } else if (/\b(open[- ]?source|open[- ]?weight|apache 2\.0|mit license|hugging\s*face|weights)\b|(开源|开放权重)/i.test(text)) {
    category = 'opensource';
  } else if (/\b(agent|copilot|codex|cursor|windsurf|workflow|mcp|ide|cli|desktop|private preview)\b|(智能体|工作流|桌面)/i.test(text)) {
    category = 'agent';
  }

  return { company, region, category, visualTheme };
}

function parseRssOrAtom(xml, feed) {
  const items = [];
  const isAtom = /<entry[\s>]/i.test(xml) && !/<item[\s>]/i.test(xml);
  const pattern = isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi;
  const blocks = xml.match(pattern) || [];

  for (const block of blocks.slice(0, 20)) {
    const rawTitle = extractTag(block, 'title');
    const title = stripTags(rawTitle);
    if (!title) continue;

    const rawLink = isAtom ? extractAtomLink(block) : stripTags(extractTag(block, 'link'));
    const link = /^https?:\/\//i.test(rawLink) ? rawLink : feed.homepage;

    const rawDesc = isAtom
      ? extractTag(block, 'summary') || extractTag(block, 'content')
      : extractTag(block, 'description') || extractTag(block, 'content:encoded');
    const descFull = stripTags(rawDesc);
    const summary = descFull.length > 180 ? `${descFull.slice(0, 178)}…` : descFull || `来自 ${feed.name} 的最新联网抓取动态。`;

    const rawDate = isAtom
      ? extractTag(block, 'published') || extractTag(block, 'updated')
      : extractTag(block, 'pubDate') || extractTag(block, 'dc:date');

    // Keep all items from dedicated AI labs; filter general feeds (36Kr / GitHub) for AI relevance.
    const needsFilter = feed.id === '36kr-newsflash' || feed.id === 'github-changelog';
    if (needsFilter && !AI_KEYWORD_RE.test(`${title} ${summary}`)) continue;

    const meta = inferMeta(title, summary, feed);
    items.push({
      id: `live-${feed.id}-${Buffer.from(link + title).toString('base64url').slice(0, 14)}`,
      title,
      subtitle: `${feed.name} 实时快讯`,
      company: meta.company,
      region: meta.region,
      category: meta.category,
      date: normalizeDate(rawDate),
      summary,
      bullets: [
        `信源：${feed.name}（实时抓取）`,
        `归类：${meta.region === 'china' ? '国内' : '海外'} · ${meta.company}`,
        '点击下方「阅读原文」前往官方页面查看完整细节。'
      ],
      tags: ['实时抓取', feed.name, meta.company],
      sourceName: feed.name,
      sourceUrl: link,
      featured: false,
      isLive: true,
      visualTheme: meta.visualTheme
    });
  }

  return items;
}

function parseHnJson(payload, feed) {
  const hits = Array.isArray(payload?.hits) ? payload.hits : [];
  const items = [];
  for (const hit of hits.slice(0, 15)) {
    const title = stripTags(hit.title || hit.story_title || '');
    if (!title || !AI_KEYWORD_RE.test(title)) continue;
    const url = hit.url && /^https?:\/\//i.test(hit.url)
      ? hit.url
      : `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID || '')}`;
    const points = Number(hit.points || 0);
    const comments = Number(hit.num_comments || 0);
    const meta = inferMeta(title, '', feed);
    items.push({
      id: `live-hn-${hit.objectID || Math.random().toString(36).slice(2, 10)}`,
      title,
      subtitle: `Hacker News · ${points} pts · ${comments} 评论`,
      company: meta.company,
      region: meta.region,
      category: meta.category,
      date: normalizeDate(hit.created_at),
      summary: `Hacker News 社区热议（${points} 赞同 / ${comments} 讨论）。点击原文查看最新技术讨论与开发者反馈。`,
      bullets: [
        `社区热度：${points} points · ${comments} comments`,
        `识别厂商：${meta.company}`,
        '数据来自 Hacker News Algolia 实时索引。'
      ],
      tags: ['实时抓取', 'Hacker News', meta.company],
      sourceName: 'Hacker News',
      sourceUrl: url,
      featured: false,
      isLive: true,
      visualTheme: meta.visualTheme
    });
  }
  return items;
}

function parseYoutubeAtom(xml, feed) {
  const videos = [];
  const blocks = xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const block of blocks.slice(0, 8)) {
    const videoId = stripTags(extractTag(block, 'yt:videoId'));
    if (!videoId || !/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) continue;
    const title = stripTags(extractTag(block, 'media:title') || extractTag(block, 'title'));
    if (!title) continue;
    const descFull = stripTags(extractTag(block, 'media:description'));
    const summary = descFull.length > 140
      ? `${descFull.slice(0, 138)}…`
      : descFull || `来自 ${feed.defaultCompany} 官方频道的最新视频。`;
    const published = extractTag(block, 'published') || extractTag(block, 'updated');
    const fallbackImage = feed.fallbackImage || './media/images/spot-google-helium.png';
    videos.push({
      id: `live-yt-${videoId}`,
      videoId,
      title,
      company: feed.defaultCompany || 'AI',
      sourceName: feed.name,
      sourceType: 'youtube',
      region: 'global',
      date: normalizeDate(published),
      duration: '官方视频',
      summary,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      fallbackImage,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
      featured: false,
      isLive: true
    });
  }
  return videos;
}

async function readJsonSafe(filePath, fallback = null) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function loadMergedData() {
  const curated = await readJsonSafe(CURATED_PATH, { meta: {}, promos: [], spotlights: [], videos: [], news: [], models: [], feeds: [] });
  const cache = await readJsonSafe(LIVE_CACHE_PATH, null);
  return {
    ...curated,
    liveUpdatedAt: cache?.updatedAt || null,
    liveItems: Array.isArray(cache?.items) ? cache.items : [],
    liveVideos: Array.isArray(cache?.videos) ? cache.videos : [],
    feedStatus: Array.isArray(cache?.feedStatus) ? cache.feedStatus : []
  };
}

async function fetchSingleFeed(feed) {
  const started = Date.now();
  try {
    const res = await fetch(feed.url, {
      headers: {
        'User-Agent': 'AI-Pulse-Apple-Dashboard/1.0 (+http://127.0.0.1:3456)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, application/json, text/xml;q=0.9, */*;q=0.8'
      },
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    let items = [];
    let videos = [];
    if (feed.type === 'hn_json') {
      items = parseHnJson(await res.json(), feed);
    } else if (feed.type === 'youtube_atom') {
      const text = await res.text();
      if (!/<feed[\s>]/i.test(text.slice(0, 1200))) {
        throw new Error('信源返回非 Atom 视频列表');
      }
      videos = parseYoutubeAtom(text, feed);
    } else {
      const text = await res.text();
      if (!/<(rss|feed|channel|entry|item)\b/i.test(text.slice(0, 1200))) {
        throw new Error('信源返回非 RSS/Atom 页面');
      }
      items = parseRssOrAtom(text, feed);
    }
    const count = feed.type === 'youtube_atom' ? videos.length : items.length;
    return {
      status: {
        id: feed.id,
        name: feed.name,
        type: feed.type,
        region: feed.region,
        homepage: feed.homepage,
        url: feed.url,
        state: 'ok',
        count,
        latencyMs: Date.now() - started,
        error: null,
        checkedAt: new Date().toISOString()
      },
      items,
      videos
    };
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return {
      status: {
        id: feed.id,
        name: feed.name,
        type: feed.type,
        region: feed.region,
        homepage: feed.homepage,
        url: feed.url,
        state: isTimeout ? 'timeout' : 'error',
        count: 0,
        latencyMs: Date.now() - started,
        error: isTimeout ? '请求超时 (6s)' : String(err?.message || err),
        checkedAt: new Date().toISOString()
      },
      items: [],
      videos: []
    };
  }
}

async function refreshAllFeeds() {
  const curated = await readJsonSafe(CURATED_PATH, { feeds: [] });
  const feeds = Array.isArray(curated.feeds) ? curated.feeds : [];
  const results = await Promise.allSettled(feeds.map((f) => fetchSingleFeed(f)));

  const feedStatus = [];
  const allItems = [];
  const allVideos = [];
  for (const r of results) {
    if (r.status === 'fulfilled') {
      feedStatus.push(r.value.status);
      allItems.push(...r.value.items);
      allVideos.push(...r.value.videos);
    }
  }

  // Deduplicate news items by normalized URL or lowercased title
  const seen = new Set();
  const deduped = [];
  for (const item of allItems) {
    const urlKey = item.sourceUrl.replace(/\/+$/, '').toLowerCase();
    const titleKey = item.title.toLowerCase().trim();
    if (seen.has(urlKey) || seen.has(titleKey)) continue;
    seen.add(urlKey);
    seen.add(titleKey);
    deduped.push(item);
  }
  deduped.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  // Deduplicate videos by videoId
  const seenVideos = new Set();
  const dedupedVideos = [];
  for (const v of allVideos) {
    const key = v.videoId || v.watchUrl;
    if (seenVideos.has(key)) continue;
    seenVideos.add(key);
    dedupedVideos.push(v);
  }
  dedupedVideos.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const livePayload = {
    updatedAt: new Date().toISOString(),
    feedStatus,
    items: deduped.slice(0, 48),
    videos: dedupedVideos.slice(0, 24)
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(LIVE_CACHE_PATH, JSON.stringify(livePayload, null, 2), 'utf-8');
  return loadMergedData();
}

function sendJson(res, statusCode, body) {
  const data = Buffer.from(JSON.stringify(body), 'utf-8');
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': data.length,
    'Cache-Control': 'no-store'
  });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, time: new Date().toISOString(), port: PORT });
    }

    if (req.method === 'GET' && pathname === '/api/data') {
      const data = await loadMergedData();
      return sendJson(res, 200, data);
    }

    if (req.method === 'POST' && pathname === '/api/refresh') {
      const data = await refreshAllFeeds();
      return sendJson(res, 200, data);
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { error: 'Method Not Allowed' });
    }

    const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const resolved = path.resolve(PUBLIC_DIR, relativePath);
    if (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== PUBLIC_DIR) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    let filePath = resolved;
    let fileStat;
    try {
      fileStat = await fs.stat(filePath);
      if (fileStat.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        fileStat = await fs.stat(filePath);
      }
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isMedia = ext === '.mp4' || ext === '.webm';
    const rangeHeader = req.headers.range;

    if (isMedia && rangeHeader && req.method === 'GET') {
      const m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
      if (!m) {
        res.writeHead(416, { 'Content-Range': `bytes */${fileStat.size}` });
        res.end();
        return;
      }
      const start = m[1] === '' ? 0 : Number(m[1]);
      const end = m[2] === '' ? fileStat.size - 1 : Math.min(Number(m[2]), fileStat.size - 1);
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileStat.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${fileStat.size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Type': contentType,
        'Content-Range': `bytes ${start}-${end}/${fileStat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Cache-Control': 'public, max-age=3600'
      });
      createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    const baseHeaders = {
      'Content-Type': contentType,
      'Content-Length': fileStat.size,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300'
    };
    if (isMedia) baseHeaders['Accept-Ranges'] = 'bytes';
    res.writeHead(200, baseHeaders);
    if (req.method === 'HEAD') {
      res.end();
    } else {
      createReadStream(filePath).pipe(res);
    }
  } catch (err) {
    console.error('[AI Pulse Server Error]', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Internal Server Error' });
    } else {
      res.end();
    }
  }
});

export { loadMergedData, refreshAllFeeds };

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  server.listen(PORT, HOST, () => {
    console.log(`\n  AI Pulse 已启动`);
    console.log(`  本地访问: http://${HOST}:${PORT}`);
    console.log(`  按 Ctrl+C 停止服务\n`);
  });
}
