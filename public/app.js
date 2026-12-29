const CATEGORY_LABELS = {
  all: '全部',
  quota: '额度重置',
  model: '新模型',
  agent: 'Agent & 工具',
  opensource: '开源',
  safety: '安全与政策'
};

const PAGE_SIZE = 18;
const WATCHLIST_KEY = 'ai-pulse-watchlist';
const DEFAULT_WATCHLIST = ['重置', 'Gemini', 'GPT-6', 'Claude', 'DeepSeek', '降价', '开源'];

function loadWatchlist() {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((s) => String(s).trim()).filter(Boolean).slice(0, 16);
    }
  } catch {
    // ignore storage errors
  }
  return [...DEFAULT_WATCHLIST];
}

function saveWatchlist(list) {
  try {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

const state = {
  data: null,
  region: 'all',
  category: 'all',
  vendor: 'all',
  days: 'all',
  query: '',
  showLive: true,
  visibleCount: PAGE_SIZE,
  watchlist: loadWatchlist(),
  videoFilter: 'all',
  sourceFilter: 'all',
  compareRegion: 'all',
  refreshing: false
};

const els = {
  themeToggle: document.getElementById('themeToggle'),
  navRefreshBtn: document.getElementById('navRefreshBtn'),
  heroRefreshBtn: document.getElementById('heroRefreshBtn'),
  sourcesRefreshBtn: document.getElementById('sourcesRefreshBtn'),
  heroEdition: document.getElementById('heroEdition'),
  metricTotalNews: document.getElementById('metricTotalNews'),
  metricAdded24h: document.getElementById('metricAdded24h'),
  metricFeedCount: document.getElementById('metricFeedCount'),
  metricTotalVideos: document.getElementById('metricTotalVideos'),
  metricUpdated: document.getElementById('metricUpdated'),
  metricLiveLabel: document.getElementById('metricLiveLabel'),
  heroAmbientVideo: document.getElementById('heroAmbientVideo'),
  heroVideoToggleBtn: document.getElementById('heroVideoToggleBtn'),
  heroVideoToggleText: document.getElementById('heroVideoToggleText'),
  heroVideoExpandBtn: document.getElementById('heroVideoExpandBtn'),
  promoGrid: document.getElementById('promoGrid'),
  autoPromoStrip: document.getElementById('autoPromoStrip'),
  autoPromoGrid: document.getElementById('autoPromoGrid'),
  bentoGrid: document.getElementById('bentoGrid'),
  videoFilterTabs: document.getElementById('videoFilterTabs'),
  videoGrid: document.getElementById('videoGrid'),
  regionTabs: document.getElementById('regionTabs'),
  categoryPills: document.getElementById('categoryPills'),
  timeframePills: document.getElementById('timeframePills'),
  watchlistChips: document.getElementById('watchlistChips'),
  watchlistForm: document.getElementById('watchlistForm'),
  watchlistInput: document.getElementById('watchlistInput'),
  vendorChips: document.getElementById('vendorChips'),
  searchInput: document.getElementById('searchInput'),
  showLiveToggle: document.getElementById('showLiveToggle'),
  liveCountBadge: document.getElementById('liveCountBadge'),
  resultsCount: document.getElementById('resultsCount'),
  clearFiltersBtn: document.getElementById('clearFiltersBtn'),
  newsGrid: document.getElementById('newsGrid'),
  loadMoreWrap: document.getElementById('loadMoreWrap'),
  loadMoreMeta: document.getElementById('loadMoreMeta'),
  loadMoreBtn: document.getElementById('loadMoreBtn'),
  emptyState: document.getElementById('emptyState'),
  emptyResetBtn: document.getElementById('emptyResetBtn'),
  compareRegionTabs: document.getElementById('compareRegionTabs'),
  compareTableBody: document.getElementById('compareTableBody'),
  growthRunCount: document.getElementById('growthRunCount'),
  growthAddedRun: document.getElementById('growthAddedRun'),
  growthTotalItems: document.getElementById('growthTotalItems'),
  growthArchiveSince: document.getElementById('growthArchiveSince'),
  growthChart: document.getElementById('growthChart'),
  sourceFilterTabs: document.getElementById('sourceFilterTabs'),
  sourcesGrid: document.getElementById('sourcesGrid'),
  sourcesSyncMeta: document.getElementById('sourcesSyncMeta'),
  footerUpdatedAt: document.getElementById('footerUpdatedAt'),
  detailModal: document.getElementById('detailModal'),
  modalBody: document.getElementById('modalBody'),
  modalCloseBtn: document.getElementById('modalCloseBtn'),
  videoModal: document.getElementById('videoModal'),
  videoModalCloseBtn: document.getElementById('videoModalCloseBtn'),
  videoModalEyebrow: document.getElementById('videoModalEyebrow'),
  videoModalTitle: document.getElementById('videoModalTitle'),
  videoModalStage: document.getElementById('videoModalStage'),
  videoModalSummary: document.getElementById('videoModalSummary'),
  videoModalExternalLink: document.getElementById('videoModalExternalLink'),
  toast: document.getElementById('toast')
};

let toastTimer = null;

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url) {
  const s = String(url || '').trim();
  return /^https?:\/\//i.test(s) || s.startsWith('./') ? s : '#';
}

function getFallbackEditorialImage(item) {
  if (item?.image) return item.image;
  const cat = item?.category || 'model';
  if (cat === 'quota') return './media/images/editorial-quota.png';
  if (cat === 'opensource') return './media/images/editorial-opensource.png';
  if (cat === 'safety') return './media/images/editorial-safety.png';
  if (item?.region === 'china') return './media/images/spot-china-ai.png';
  if (/anthropic|claude/i.test(item?.company || '')) return './media/images/spot-anthropic-claude.png';
  if (/openai|gpt/i.test(item?.company || '')) return './media/images/spot-openai-astra.png';
  if (/google|gemini/i.test(item?.company || '')) return './media/images/spot-google-helium.png';
  return './media/images/spot-openai-astra.png';
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 3200);
}

function formatShortTime(iso) {
  if (!iso) return '12/29 12:30';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '12/29 12:30';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${min}`;
}

function formatCountdown(isoTarget) {
  if (!isoTarget) return null;
  const diff = Date.parse(isoTarget) - Date.now();
  if (Number.isNaN(diff)) return null;
  if (diff <= 0) return '已结束';
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const hh = String(hrs).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return days > 0 ? `${days}天 ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
}

function getDeepSeekBjStatus() {
  // Convert current time to Asia/Shanghai (UTC+8, no DST)
  const bjMs = Date.now() + 8 * 3600 * 1000;
  const bj = new Date(bjMs);
  const day = bj.getUTCDay(); // 0=Sun, 6=Sat
  const hour = bj.getUTCHours();
  const minute = bj.getUTCMinutes();
  const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const isWeekday = day >= 1 && day <= 5;
  const isPeak = isWeekday && ((hour >= 9 && hour < 12) || (hour >= 14 && hour < 18));
  if (isPeak) {
    return { isOffPeak: false, text: `高峰标准价 · 北京 ${timeStr}`, badge: '高峰时段' };
  }
  return { isOffPeak: true, text: `闲时 5 折生效 · 北京 ${timeStr}`, badge: '空闲半价中' };
}

function buildSpotlightSvg(type) {
  if (type === 'helium') {
    return `<svg viewBox="0 0 460 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="gHelium" x1="60" y1="20" x2="400" y2="170" gradientUnits="userSpaceOnUse">
          <stop stop-color="#2563EB"/>
          <stop offset="0.55" stop-color="#38BDF8"/>
          <stop offset="1" stop-color="#818CF8"/>
        </linearGradient>
        <radialGradient id="gHeliumHalo" cx="0.5" cy="0.5" r="0.5">
          <stop stop-color="#60A5FA" stop-opacity="0.38"/>
          <stop offset="1" stop-color="#60A5FA" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="230" cy="105" r="92" fill="url(#gHeliumHalo)"/>
      <circle cx="230" cy="105" r="64" stroke="url(#gHelium)" stroke-width="1.5" stroke-opacity="0.55"/>
      <circle cx="230" cy="105" r="42" fill="url(#gHelium)"/>
      <path d="M230 70L239 96L265 105L239 114L230 140L221 114L195 105L221 96L230 70Z" fill="#FFFFFF" fill-opacity="0.94"/>
      <rect x="64" y="128" width="96" height="32" rx="16" fill="#FFFFFF" fill-opacity="0.88"/>
      <text x="112" y="149" text-anchor="middle" fill="#1D4ED8" font-size="12" font-weight="700">-40% Tokens</text>
      <rect x="300" y="52" width="92" height="32" rx="16" fill="#FFFFFF" fill-opacity="0.88"/>
      <text x="346" y="73" text-anchor="middle" fill="#1D4ED8" font-size="12" font-weight="700">1M Context</text>
    </svg>`;
  }
  if (type === 'astra') {
    return `<svg viewBox="0 0 460 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="gAstra" x1="80" y1="30" x2="380" y2="165" gradientUnits="userSpaceOnUse">
          <stop stop-color="#34D399"/>
          <stop offset="1" stop-color="#059669"/>
        </linearGradient>
      </defs>
      <ellipse cx="230" cy="108" rx="150" ry="44" stroke="#34D399" stroke-opacity="0.28" stroke-width="1.5"/>
      <ellipse cx="230" cy="108" rx="108" ry="62" stroke="#10B981" stroke-opacity="0.4" stroke-width="1.5" transform="rotate(-14 230 108)"/>
      <circle cx="230" cy="106" r="38" fill="url(#gAstra)" fill-opacity="0.92"/>
      <circle cx="230" cy="106" r="18" fill="#06281E"/>
      <circle cx="348" cy="84" r="6" fill="#6EE7B7"/>
      <circle cx="122" cy="126" r="5" fill="#34D399"/>
      <rect x="180" y="150" width="100" height="24" rx="12" fill="rgba(52,211,153,0.16)" stroke="rgba(52,211,153,0.4)"/>
      <text x="230" y="166" text-anchor="middle" fill="#6EE7B7" font-size="11" font-weight="600">VOYAGER · ADA</text>
    </svg>`;
  }
  if (type === 'claude') {
    return `<svg viewBox="0 0 460 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g transform="translate(230 104)">
        <polygon points="0,-64 56,-32 56,32 0,64 -56,32 -56,-32" fill="#D97757" fill-opacity="0.18" stroke="#C96442" stroke-width="2"/>
        <polygon points="0,-64 56,-32 0,0 -56,-32" fill="#E5987E" fill-opacity="0.65"/>
        <polygon points="-56,-32 0,0 0,64 -56,32" fill="#C96442" fill-opacity="0.82"/>
        <polygon points="56,-32 0,0 0,64 56,32" fill="#9E4A30" fill-opacity="0.9"/>
      </g>
      <rect x="52" y="118" width="96" height="32" rx="16" fill="#FFFFFF" fill-opacity="0.88"/>
      <text x="100" y="139" text-anchor="middle" fill="#9E4A30" font-size="12" font-weight="700">3D Builds</text>
      <rect x="312" y="48" width="96" height="32" rx="16" fill="#C96442"/>
      <text x="360" y="69" text-anchor="middle" fill="#FFFFFF" font-size="12" font-weight="700">2× 用量翻倍</text>
    </svg>`;
  }
  return `<svg viewBox="0 0 460 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="gBar1" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#38BDF8"/>
        <stop offset="1" stop-color="#1D4ED8"/>
      </linearGradient>
      <linearGradient id="gBar2" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#FBBF24"/>
        <stop offset="1" stop-color="#D97706"/>
      </linearGradient>
      <linearGradient id="gBar3" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#FB7185"/>
        <stop offset="1" stop-color="#BE123C"/>
      </linearGradient>
      <linearGradient id="gBar4" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#60A5FA"/>
        <stop offset="1" stop-color="#4F46E5"/>
      </linearGradient>
    </defs>
    <rect x="76" y="72" width="58" height="92" rx="14" fill="url(#gBar1)"/>
    <rect x="158" y="90" width="58" height="74" rx="14" fill="url(#gBar2)"/>
    <rect x="240" y="54" width="58" height="110" rx="14" fill="url(#gBar3)"/>
    <rect x="322" y="84" width="58" height="80" rx="14" fill="url(#gBar4)"/>
    <text x="105" y="180" text-anchor="middle" fill="#A1A1A6" font-size="11" font-weight="600">DeepSeek</text>
    <text x="187" y="180" text-anchor="middle" fill="#A1A1A6" font-size="11" font-weight="600">Qwen4</text>
    <text x="269" y="180" text-anchor="middle" fill="#A1A1A6" font-size="11" font-weight="600">MiniMax</text>
    <text x="351" y="180" text-anchor="middle" fill="#A1A1A6" font-size="11" font-weight="600">混元 Hy4.1</text>
  </svg>`;
}

function getAllNewsItems() {
  const curated = Array.isArray(state.data?.news) ? state.data.news : [];
  const live = Array.isArray(state.data?.liveItems) ? state.data.liveItems : [];
  return state.showLive ? [...live, ...curated] : [...curated];
}

function renderMetrics() {
  const d = state.data;
  if (!d) return;
  const totalNews = (d.news || []).length + (d.liveItems || []).length;
  const totalVideos = getAllVideos().length;
  const added24h = Number(d.growth?.addedLast24h || 0);
  els.heroEdition.textContent = `${d.meta?.edition || '2026 年末特别版'} · 21 信源自动成长归档`;
  if (els.metricTotalNews) els.metricTotalNews.textContent = String(totalNews);
  if (els.metricAdded24h) {
    els.metricAdded24h.hidden = added24h <= 0;
    els.metricAdded24h.textContent = `+${added24h} / 24h`;
  }
  if (els.metricFeedCount) els.metricFeedCount.textContent = String((d.feeds || []).length);
  if (els.metricTotalVideos) els.metricTotalVideos.textContent = String(totalVideos);
  els.liveCountBadge.textContent = String((d.liveItems || []).length);

  if (d.liveUpdatedAt) {
    els.metricUpdated.textContent = formatShortTime(d.liveUpdatedAt);
    els.metricLiveLabel.textContent = '最近自动采集';
  } else {
    els.metricUpdated.textContent = formatShortTime(d.meta?.updatedAt);
    els.metricLiveLabel.textContent = '每 3 小时自动成长';
  }
  els.footerUpdatedAt.textContent = `${formatShortTime(d.liveUpdatedAt || d.meta?.updatedAt)} (UTC+8)`;
}

function renderAutoPromos() {
  if (!els.autoPromoStrip || !els.autoPromoGrid) return;
  const list = Array.isArray(state.data?.autoPromos) ? state.data.autoPromos : [];
  if (list.length === 0) {
    els.autoPromoStrip.hidden = true;
    return;
  }
  els.autoPromoStrip.hidden = false;
  els.autoPromoGrid.innerHTML = list
    .map(
      (p) => `
      <button type="button" class="auto-promo-card" data-auto-news-id="${esc(p.newsId)}">
        <span class="auto-promo-meta">${esc(p.company)} · ${esc(p.sourceName)} · ${esc(p.date)}</span>
        <h4 class="auto-promo-title">${esc(p.title)}</h4>
      </button>
    `
    )
    .join('');

  els.autoPromoGrid.querySelectorAll('.auto-promo-card').forEach((card) => {
    card.addEventListener('click', () => {
      const targetId = card.dataset.autoNewsId;
      const found = getAllNewsItems().find((n) => n.id === targetId);
      if (found) {
        openNewsModal(found);
      } else {
        const promo = list.find((p) => p.newsId === targetId);
        if (promo) {
          openNewsModal({
            ...promo,
            category: 'quota',
            subtitle: `${promo.sourceName} 自动捕获信号`,
            bullets: ['由自动雷达从 21 个信源关键词匹配捕获', '点击下方「阅读官方原文」核验最新条款。'],
            tags: ['自动捕获', promo.company, promo.sourceName]
          });
        }
      }
    });
  });
}

function renderPromos() {
  const promos = state.data?.promos || [];
  els.promoGrid.innerHTML = promos
    .map((p) => {
      const ds = p.dynamicPeakCheck === 'deepseek_bj' ? getDeepSeekBjStatus() : null;
      const statusClass = ds ? (ds.isOffPeak ? 'ongoing' : 'peak') : p.status;
      const statusText = ds ? ds.badge : p.statusLabel;
      const cdVal = ds
        ? ds.text
        : p.endsAt
          ? formatCountdown(p.endsAt)
          : p.windowLabel;
      const cdClass = ds ? (ds.isOffPeak ? 'is-offpeak' : 'is-peak') : '';
      return `
        <button type="button" class="promo-card" data-promo-id="${esc(p.id)}">
          <div class="promo-card-top">
            <span class="promo-vendor">
              <span class="vendor-dot" style="background:${esc(p.accent || '#2997ff')}"></span>
              ${esc(p.company)} · ${esc(p.product)}
            </span>
            <span class="status-pill ${esc(statusClass)}" data-status-for="${esc(p.id)}">${esc(statusText)}</span>
          </div>
          <div class="promo-highlight-row">
            <span class="promo-highlight">${esc(p.highlight)}</span>
            <span class="promo-unit">${esc(p.highlightUnit)}</span>
          </div>
          <h3 class="promo-title">${esc(p.title)}</h3>
          <p class="promo-summary">${esc(p.summary)}</p>
          <div class="promo-meta">
            <span class="promo-countdown ${cdClass}" data-countdown-for="${esc(p.id)}">${esc(cdVal)}</span>
            <span class="promo-more">细则与入口 ›</span>
          </div>
        </button>
      `;
    })
    .join('');

  els.promoGrid.querySelectorAll('.promo-card').forEach((card) => {
    card.addEventListener('click', () => {
      const promo = promos.find((item) => item.id === card.dataset.promoId);
      if (promo) openPromoModal(promo);
    });
  });
}

function updateLiveClocks() {
  const promos = state.data?.promos || [];
  for (const p of promos) {
    const cdEl = document.querySelector(`[data-countdown-for="${CSS.escape(p.id)}"]`);
    if (!cdEl) continue;
    if (p.dynamicPeakCheck === 'deepseek_bj') {
      const ds = getDeepSeekBjStatus();
      cdEl.textContent = ds.text;
      cdEl.classList.toggle('is-offpeak', ds.isOffPeak);
      cdEl.classList.toggle('is-peak', !ds.isOffPeak);
      const badgeEl = document.querySelector(`[data-status-for="${CSS.escape(p.id)}"]`);
      if (badgeEl) {
        badgeEl.textContent = ds.badge;
        badgeEl.classList.toggle('ongoing', ds.isOffPeak);
        badgeEl.classList.toggle('peak', !ds.isOffPeak);
      }
    } else if (p.endsAt) {
      const text = formatCountdown(p.endsAt);
      if (text) cdEl.textContent = `${p.countdownLabel} ${text}`;
    }
  }
}

function renderSpotlights() {
  const spots = state.data?.spotlights || [];
  const news = state.data?.news || [];
  els.bentoGrid.innerHTML = spots
    .map(
      (s) => `
      <button type="button" class="bento-card theme-${esc(s.theme)}" data-news-id="${esc(s.newsId)}">
        <div>
          <p class="bento-eyebrow">${esc(s.eyebrow)}</p>
          <h3 class="bento-title">${esc(s.title)}</h3>
          <p class="bento-subtitle">${esc(s.subtitle)}</p>
          <span class="bento-cta">${esc(s.ctaText)} ›</span>
        </div>
        <div class="bento-art">
          ${s.image ? `<img src="${esc(s.image)}" alt="${esc(s.title)}" loading="lazy" />` : buildSpotlightSvg(s.svgType)}
        </div>
      </button>
    `
    )
    .join('');

  els.bentoGrid.querySelectorAll('.bento-card').forEach((card) => {
    card.addEventListener('click', () => {
      const item = news.find((n) => n.id === card.dataset.newsId);
      if (item) openNewsModal(item);
    });
  });
}

function getAllVideos() {
  const curated = Array.isArray(state.data?.videos) ? state.data.videos : [];
  const live = Array.isArray(state.data?.liveVideos) ? state.data.liveVideos : [];
  const seen = new Set();
  const merged = [];
  for (const v of [...curated, ...live]) {
    const key = v.videoId || v.id;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(v);
  }
  return merged;
}

function renderVideos() {
  if (!els.videoGrid) return;
  const all = getAllVideos();
  const filtered = all.filter((v) => {
    if (state.videoFilter === 'all') return true;
    if (state.videoFilter === 'local') return v.sourceType === 'local';
    if (state.videoFilter === 'china') return v.region === 'china';
    if (state.videoFilter === 'global') return v.region === 'global';
    return true;
  });

  els.videoGrid.innerHTML = filtered
    .map((v, idx) => {
      const featuredClass = idx === 0 && state.videoFilter === 'all' && v.featured ? 'is-featured' : '';
      const srcLabel = v.sourceType === 'local' ? '本地 720p' : v.sourceType === 'youtube' ? 'YouTube 官方' : 'B 站专题';
      const fallback = esc(v.fallbackImage || './media/images/spot-openai-astra.png');
      return `
        <button type="button" class="video-card ${featuredClass}" data-video-id="${esc(v.id)}">
          <div class="video-thumb-wrap">
            <img
              class="video-thumb"
              src="${esc(v.thumbnail || fallback)}"
              alt="${esc(v.title)}"
              loading="lazy"
              data-fallback="${fallback}"
            />
            <span class="video-thumb-scrim" aria-hidden="true"></span>
            <span class="video-source-badge">${esc(srcLabel)}${v.isLive ? ' · LIVE' : ''}</span>
            <span class="video-play-btn" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                <path d="M7 4.5v15l12-7.5z" />
              </svg>
            </span>
            <span class="video-duration-badge">${esc(v.duration || '播放')}</span>
          </div>
          <div class="video-card-body">
            <div class="video-card-meta">
              <span>${esc(v.company)}</span>
              <span>·</span>
              <span>${esc(v.sourceName)}</span>
              <span>·</span>
              <span>${esc(v.date || '')}</span>
            </div>
            <h3 class="video-card-title">${esc(v.title)}</h3>
            <p class="video-card-summary">${esc(v.summary || '')}</p>
          </div>
        </button>
      `;
    })
    .join('');

  els.videoGrid.querySelectorAll('img[data-fallback]').forEach((img) => {
    img.addEventListener(
      'error',
      () => {
        if (img.dataset.fallback && img.src !== img.dataset.fallback) {
          img.src = img.dataset.fallback;
        }
      },
      { once: true }
    );
  });

  els.videoGrid.querySelectorAll('.video-card').forEach((card) => {
    card.addEventListener('click', () => {
      const video = filtered.find((item) => item.id === card.dataset.videoId);
      if (video) openVideoModal(video);
    });
  });
}

function renderVendorChips() {
  const all = getAllNewsItems();
  const counts = new Map();
  for (const item of all) {
    const c = item.company || '其他';
    counts.set(c, (counts.get(c) || 0) + 1);
  }
  const preferred = ['Google', 'OpenAI', 'Anthropic', 'DeepSeek', '阿里 Qwen', 'MiniMax', '腾讯混元', 'Meta', 'Mistral', 'xAI', 'GitHub', '国产阵营'];
  const ordered = preferred.filter((v) => counts.has(v));
  for (const k of counts.keys()) {
    if (!ordered.includes(k) && ordered.length < 16) ordered.push(k);
  }

  els.vendorChips.innerHTML = [
    `<button type="button" class="chip ${state.vendor === 'all' ? 'active' : ''}" data-vendor="all">全部厂商</button>`,
    ...ordered.map(
      (v) =>
        `<button type="button" class="chip ${state.vendor === v ? 'active' : ''}" data-vendor="${esc(v)}">${esc(v)} (${counts.get(v)})</button>`
    )
  ].join('');

  els.vendorChips.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.vendor = chip.dataset.vendor;
      renderVendorChips();
      renderNews();
    });
  });
}

function matchesWatchlist(item) {
  if (!state.watchlist.length) return [];
  const hay = `${item.title || ''} ${item.subtitle || ''} ${item.summary || ''} ${item.company || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
  return state.watchlist.filter((kw) => kw && hay.includes(kw.toLowerCase()));
}

function renderWatchlist() {
  if (!els.watchlistChips) return;
  const activeQ = state.query.trim().toLowerCase();
  els.watchlistChips.innerHTML = state.watchlist
    .map((kw) => {
      const isActive = activeQ === kw.toLowerCase();
      return `
        <span class="watch-chip ${isActive ? 'active' : ''}" data-watch-kw="${esc(kw)}" role="button" tabindex="0">
          <span>${esc(kw)}</span>
          <span class="watch-remove" data-remove-kw="${esc(kw)}" title="移除关注" aria-label="移除 ${esc(kw)}">×</span>
        </span>
      `;
    })
    .join('');

  els.watchlistChips.querySelectorAll('.watch-chip').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      const rem = e.target.closest('.watch-remove');
      if (rem) {
        e.stopPropagation();
        const kw = rem.dataset.removeKw;
        state.watchlist = state.watchlist.filter((k) => k !== kw);
        saveWatchlist(state.watchlist);
        renderWatchlist();
        renderNews();
        return;
      }
      const kw = chip.dataset.watchKw;
      const next = state.query.trim().toLowerCase() === kw.toLowerCase() ? '' : kw;
      state.query = next;
      els.searchInput.value = next;
      state.visibleCount = PAGE_SIZE;
      renderWatchlist();
      renderNews();
    });
  });
}

function getFilteredNews() {
  const q = state.query.trim().toLowerCase();
  const daysLimit = state.days === 'all' ? null : Number(state.days);
  const cutoffMs = daysLimit ? Date.now() - daysLimit * 86400 * 1000 : null;
  const items = getAllNewsItems().filter((item) => {
    if (state.region !== 'all' && item.region !== state.region) return false;
    if (state.category !== 'all' && item.category !== state.category) return false;
    if (state.vendor !== 'all' && item.company !== state.vendor) return false;
    if (cutoffMs !== null) {
      const ts = Date.parse(item.date || item.firstSeenAt || '');
      if (Number.isNaN(ts) || ts < cutoffMs) return false;
    }
    if (q) {
      const hay = `${item.title} ${item.subtitle} ${item.summary} ${item.company} ${(item.tags || []).join(' ')} ${item.sourceName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Sort featured curated first when unfiltered, otherwise newest first
  const unfiltered = state.region === 'all' && state.category === 'all' && state.vendor === 'all' && state.days === 'all' && !q;
  items.sort((a, b) => {
    if (unfiltered && Boolean(a.featured) !== Boolean(b.featured)) {
      return a.featured ? -1 : 1;
    }
    return String(b.date || '').localeCompare(String(a.date || '')) || String(b.firstSeenAt || '').localeCompare(String(a.firstSeenAt || ''));
  });
  return items;
}

function renderNews() {
  const filtered = getFilteredNews();
  const isFiltered =
    state.region !== 'all' ||
    state.category !== 'all' ||
    state.vendor !== 'all' ||
    state.days !== 'all' ||
    state.query.trim() !== '';
  const visible = filtered.slice(0, state.visibleCount);
  els.resultsCount.textContent = `共匹配 ${filtered.length} 条情报${filtered.length > visible.length ? ` · 当前显示前 ${visible.length} 条` : ''}${state.showLive ? '' : '（已隐藏实时快讯）'}`;
  els.clearFiltersBtn.hidden = !isFiltered;

  if (filtered.length === 0) {
    els.newsGrid.innerHTML = '';
    els.emptyState.hidden = false;
    if (els.loadMoreWrap) els.loadMoreWrap.hidden = true;
    return;
  }

  els.emptyState.hidden = true;
  els.newsGrid.innerHTML = visible
    .map((item, idx) => {
      const featuredClass = idx === 0 && !isFiltered ? 'is-featured' : '';
      const catLabel = CATEGORY_LABELS[item.category] || '动态';
      const regionLabel = item.region === 'china' ? '国内' : '海外';
      const theme = item.visualTheme || 'slate';
      const coverImg = getFallbackEditorialImage(item);
      const watchHits = matchesWatchlist(item);
      return `
        <button type="button" class="news-card ${featuredClass}" data-news-id="${esc(item.id)}">
          <div class="news-visual visual-${esc(theme)}">
            <img class="news-cover-img" src="${esc(coverImg)}" alt="${esc(item.company)}" loading="lazy" />
            <div class="visual-top">
              <span class="visual-badge">${esc(catLabel)}</span>
              <span class="visual-region">${esc(regionLabel)}</span>
            </div>
            <div class="visual-brand-mark">${esc(item.company)}</div>
          </div>
          <div class="news-body">
            <div class="news-meta">
              <span>${esc(item.date)}</span>
              <span>·</span>
              <span>${esc(item.sourceName)}</span>
              ${item.isLive ? '<span class="live-dot-badge">LIVE</span>' : ''}
              ${watchHits.length ? `<span class="watch-hit-badge">★ 关注</span>` : ''}
            </div>
            <h3 class="news-title">${esc(item.title)}</h3>
            <p class="news-summary">${esc(item.summary)}</p>
            <div class="news-footer">
              <span>${esc((item.tags || []).slice(0, 3).join(' · '))}</span>
              <span class="news-read-more">阅读详情 ›</span>
            </div>
          </div>
        </button>
      `;
    })
    .join('');

  els.newsGrid.querySelectorAll('.news-card').forEach((card) => {
    card.addEventListener('click', () => {
      const item = filtered.find((n) => n.id === card.dataset.newsId);
      if (item) openNewsModal(item);
    });
  });

  if (els.loadMoreWrap && els.loadMoreMeta) {
    const remaining = filtered.length - visible.length;
    els.loadMoreWrap.hidden = remaining <= 0;
    if (remaining > 0) {
      els.loadMoreMeta.textContent = `已显示 ${visible.length} / ${filtered.length} 条，还有 ${remaining} 条历史归档`;
    }
  }
}

function renderCompareTable() {
  const models = (state.data?.models || []).filter((m) =>
    state.compareRegion === 'all' ? true : m.region === state.compareRegion
  );
  els.compareTableBody.innerHTML = models
    .map(
      (m) => `
      <tr>
        <td class="model-name-cell">
          ${esc(m.name)}
          <span class="region-tag ${m.region === 'china' ? 'china' : ''}">${m.region === 'china' ? '国内' : '海外'}</span>
        </td>
        <td>${esc(m.company)}</td>
        <td>${esc(m.releaseDate)}</td>
        <td>${esc(m.highlight)}</td>
        <td>${esc(m.context)}</td>
        <td>${esc(m.pricing)}</td>
        <td><span class="promo-tag">${esc(m.promo)}</span></td>
      </tr>
    `
    )
    .join('');
}

function renderGrowthPulse() {
  const g = state.data?.growth || {};
  if (els.growthRunCount) els.growthRunCount.textContent = String(g.runCount || 1);
  if (els.growthAddedRun) els.growthAddedRun.textContent = `+${g.addedLastRun || 0}`;
  if (els.growthTotalItems) els.growthTotalItems.textContent = String((g.totalArchivedItems || (state.data?.liveItems || []).length) + (state.data?.news || []).length);
  if (els.growthArchiveSince) els.growthArchiveSince.textContent = `存档起点：${g.firstArchiveDate || '—'}`;

  if (!els.growthChart) return;
  const stats = Array.isArray(g.dailyStats) ? g.dailyStats : [];
  if (!stats.length) {
    els.growthChart.innerHTML = '';
    return;
  }
  const maxVal = Math.max(1, ...stats.map((s) => s.count || 0));
  const w = 640;
  const h = 128;
  const padX = 10;
  const padTop = 20;
  const padBot = 24;
  const chartW = w - padX * 2;
  const chartH = h - padTop - padBot;
  const gap = 8;
  const barW = Math.max(12, (chartW - gap * (stats.length - 1)) / stats.length);

  const bars = stats
    .map((s, i) => {
      const val = s.count || 0;
      const bh = val > 0 ? Math.max(6, (val / maxVal) * chartH) : 3;
      const x = padX + i * (barW + gap);
      const y = padTop + chartH - bh;
      const label = (s.date || '').slice(5);
      const fill = val > 0 ? 'var(--accent)' : 'var(--border-strong)';
      return `
        <g>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="5" fill="${fill}" opacity="${val > 0 ? 0.92 : 0.45}">
            <title>${esc(s.date)}: ${val} 条</title>
          </rect>
          ${val > 0 ? `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" fill="var(--text-secondary)" font-size="10" font-weight="600">${val}</text>` : ''}
          ${i % 2 === 0 || i === stats.length - 1 ? `<text x="${(x + barW / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle" fill="var(--text-tertiary)" font-size="10">${esc(label)}</text>` : ''}
        </g>
      `;
    })
    .join('');

  els.growthChart.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="近 14 天情报收录趋势图">${bars}</svg>`;
}

function renderSources() {
  renderGrowthPulse();
  const allFeeds = state.data?.feeds || [];
  const statusMap = new Map((state.data?.feedStatus || []).map((s) => [s.id, s]));
  const feeds = allFeeds.filter((f) => {
    if (state.sourceFilter === 'all') return true;
    if (state.sourceFilter === 'video') return f.type === 'youtube_atom';
    if (state.sourceFilter === 'china_text') return f.type !== 'youtube_atom' && f.region === 'china';
    if (state.sourceFilter === 'global_text') return f.type !== 'youtube_atom' && f.region === 'global';
    return true;
  });

  els.sourcesGrid.innerHTML = feeds
    .map((f) => {
      const st = statusMap.get(f.id);
      const stateCls = st ? st.state : 'idle';
      const stateLabel = st
        ? st.state === 'ok'
          ? `已同步 · ${st.count} ${f.type === 'youtube_atom' ? '视频' : '条'}`
          : st.state === 'timeout'
            ? '超时'
            : '连接受限'
        : '待同步';
      const kindLabel = f.type === 'youtube_atom' ? 'YouTube' : f.type === 'hn_json' ? 'JSON API' : 'RSS / Atom';
      const metaText = st
        ? `${f.region === 'china' ? '国内' : '海外'} · ${kindLabel} · ${st.latencyMs} ms${st.error ? ` · ${st.error}` : ''}`
        : `${f.region === 'china' ? '国内' : '海外'} · ${kindLabel}`;
      return `
        <div class="source-card">
          <div class="source-card-head">
            <span class="source-name">${esc(f.name)}</span>
            <span class="source-state ${esc(stateCls)}">${esc(stateLabel)}</span>
          </div>
          <div class="source-meta">
            <span>${esc(metaText)}</span>
            <a class="source-link" href="${safeUrl(f.homepage)}" target="_blank" rel="noopener noreferrer">官方站点 ↗</a>
          </div>
        </div>
      `;
    })
    .join('');

  if (state.data?.liveUpdatedAt) {
    const okCount = (state.data.feedStatus || []).filter((s) => s.state === 'ok').length;
    els.sourcesSyncMeta.textContent = `上次联网同步：${new Date(state.data.liveUpdatedAt).toLocaleString('zh-CN')} · 成功 ${okCount}/${allFeeds.length} 个信源 · 归档 ${(state.data.liveItems || []).length} 条快讯与 ${(state.data.liveVideos || []).length} 个官方视频。`;
  }
}

function openPromoModal(promo) {
  const ds = promo.dynamicPeakCheck === 'deepseek_bj' ? getDeepSeekBjStatus() : null;
  const cdText = ds ? ds.text : promo.endsAt ? formatCountdown(promo.endsAt) : promo.windowLabel;
  els.modalBody.innerHTML = `
    <p class="modal-eyebrow">${esc(promo.company)} · ${esc(promo.product)} · ${esc(promo.region === 'china' ? '国内' : '海外')}</p>
    <h2 class="modal-title" id="modalTitle">${esc(promo.title)}</h2>
    <p class="modal-subtitle">${esc(promo.windowLabel)} · ${esc(cdText)}</p>
    <p class="modal-summary">${esc(promo.summary)}</p>
    <ul class="modal-bullets">
      ${(promo.bullets || []).map((b) => `<li>${esc(b)}</li>`).join('')}
    </ul>
    ${promo.caveat ? `<p class="modal-caveat">${esc(promo.caveat)}</p>` : ''}
    <div class="modal-actions">
      <span class="modal-source-label">入口：${esc(promo.sourceName)}</span>
      <a class="btn btn-primary" href="${safeUrl(promo.sourceUrl)}" target="_blank" rel="noopener noreferrer">前往官方查看 ↗</a>
    </div>
  `;
  showModal();
}

function openNewsModal(item) {
  const catLabel = CATEGORY_LABELS[item.category] || '动态';
  const coverImg = getFallbackEditorialImage(item);
  els.modalBody.innerHTML = `
    <img class="modal-hero-img" src="${esc(coverImg)}" alt="${esc(item.title)}" />
    <p class="modal-eyebrow">${esc(item.company)} · ${esc(catLabel)} · ${esc(item.date)}</p>
    <h2 class="modal-title" id="modalTitle">${esc(item.title)}</h2>
    <p class="modal-subtitle">${esc(item.subtitle || '')}</p>
    <p class="modal-summary">${esc(item.summary)}</p>
    ${(item.bullets || []).length ? `<ul class="modal-bullets">${item.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
    <div class="modal-tags">
      ${(item.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}
    </div>
    <div class="modal-actions">
      <span class="modal-source-label">来源：${esc(item.sourceName)}</span>
      <a class="btn btn-primary" href="${safeUrl(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">阅读官方原文 ↗</a>
    </div>
  `;
  showModal();
}

function openVideoModal(video) {
  els.videoModalEyebrow.textContent = `${video.company} · ${video.sourceName}${video.date ? ` · ${video.date}` : ''}`;
  els.videoModalTitle.textContent = video.title;
  els.videoModalSummary.textContent = video.summary || '';
  const watchUrl = safeUrl(video.watchUrl || video.videoUrl || '#');
  els.videoModalExternalLink.href = watchUrl;

  if (video.sourceType === 'local' && video.videoUrl) {
    els.videoModalExternalLink.textContent = '新窗口打开 MP4 ↗';
    els.videoModalStage.innerHTML = `
      <video src="${esc(video.videoUrl)}" poster="${esc(video.fallbackImage || '')}" controls autoplay playsinline></video>
    `;
  } else if (video.sourceType === 'youtube' && video.videoId) {
    els.videoModalExternalLink.textContent = '在 YouTube 原页观看 ↗';
    const embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.videoId)}?autoplay=1&rel=0`;
    els.videoModalStage.innerHTML = `
      <iframe
        src="${embedSrc}"
        title="${esc(video.title)}"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen
      ></iframe>
    `;
  } else {
    els.videoModalExternalLink.textContent = '前往 B 站观看实测 ↗';
    const cover = esc(video.fallbackImage || './media/images/spot-china-ai.png');
    els.videoModalStage.innerHTML = `
      <div class="cinema-external-cover">
        <img src="${cover}" alt="${esc(video.title)}" />
        <div class="cinema-external-overlay">
          <p style="margin:0;max-width:480px;font-size:15px;line-height:1.5;">该专题为外部平台实测合集，点击下方按钮直达 B 站观看最新 UP 主评测与对比视频。</p>
          <a class="btn btn-primary" href="${watchUrl}" target="_blank" rel="noopener noreferrer">前往 B 站观看 ↗</a>
        </div>
      </div>
    `;
  }

  els.videoModal.hidden = false;
  document.body.style.overflow = 'hidden';
  els.videoModalCloseBtn.focus();
}

function closeVideoModal() {
  if (!els.videoModal) return;
  els.videoModalStage.innerHTML = '';
  els.videoModal.hidden = true;
  document.body.style.overflow = '';
}

function showModal() {
  els.detailModal.hidden = false;
  document.body.style.overflow = 'hidden';
  els.modalCloseBtn.focus();
}

function closeModal() {
  els.detailModal.hidden = true;
  document.body.style.overflow = '';
}

function resetFilters() {
  state.region = 'all';
  state.category = 'all';
  state.vendor = 'all';
  state.days = 'all';
  state.query = '';
  state.visibleCount = PAGE_SIZE;
  els.searchInput.value = '';
  els.regionTabs.querySelectorAll('.seg-btn').forEach((b) => {
    const active = b.dataset.region === 'all';
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
  els.categoryPills.querySelectorAll('.pill').forEach((p) => {
    p.classList.toggle('active', p.dataset.category === 'all');
  });
  if (els.timeframePills) {
    els.timeframePills.querySelectorAll('.pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.days === 'all');
    });
  }
  renderWatchlist();
  renderVendorChips();
  renderNews();
}

function setRefreshing(loading) {
  state.refreshing = loading;
  [els.navRefreshBtn, els.heroRefreshBtn, els.sourcesRefreshBtn].forEach((btn) => {
    if (!btn) return;
    btn.disabled = loading;
    btn.classList.toggle('is-loading', loading);
  });
}

const isLocalServer =
  location.protocol !== 'file:' &&
  (location.hostname === '127.0.0.1' || location.hostname === 'localhost');

async function handleRefresh() {
  if (state.refreshing) return;
  setRefreshing(true);
  if (isLocalServer) {
    showToast('正在并行联网抓取海内外 RSS 与快讯…');
    try {
      const res = await fetch('/api/refresh', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
      renderAll();
      const okCount = (state.data.feedStatus || []).filter((s) => s.state === 'ok').length;
      const total = (state.data.feedStatus || []).length;
      const vidCount = (state.data.liveVideos || []).length;
      showToast(`同步完成：${okCount}/${total} 个信源成功，${(state.data.liveItems || []).length} 条图文 · ${vidCount} 个官方视频`);
    } catch {
      showToast('无法连接本地刷新服务，已保留当前数据。');
    } finally {
      setRefreshing(false);
    }
    return;
  }

  try {
    const res = await fetch(`./data/latest.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.data = await res.json();
    renderAll();
    showToast('已从云端最新快照刷新（GitHub Actions 每 3 小时自动采集并归档）');
  } catch {
    showToast('当前为离线静态模式，已保留内置精选数据。');
  } finally {
    setRefreshing(false);
  }
}

function initTheme() {
  els.themeToggle.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('ai-pulse-theme', next);
    } catch {
      // ignore storage errors
    }
  });
}

function initReveal() {
  const nodes = Array.from(document.querySelectorAll('.reveal'));
  const revealInView = () => {
    const vh = window.innerHeight || document.documentElement.clientHeight || 900;
    for (const n of nodes) {
      if (n.classList.contains('is-visible')) continue;
      const rect = n.getBoundingClientRect();
      if (rect.top < vh + 120) n.classList.add('is-visible');
    }
  };
  revealInView();
  if (!('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.01, rootMargin: '0px 0px 140px 0px' }
  );
  nodes.forEach((n) => {
    if (!n.classList.contains('is-visible')) io.observe(n);
  });
  window.addEventListener('scroll', revealInView, { passive: true });
}

function bindEvents() {
  els.regionTabs.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.region = btn.dataset.region;
      state.visibleCount = PAGE_SIZE;
      els.regionTabs.querySelectorAll('.seg-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderNews();
    });
  });

  els.categoryPills.querySelectorAll('.pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.category = pill.dataset.category;
      state.visibleCount = PAGE_SIZE;
      els.categoryPills.querySelectorAll('.pill').forEach((p) => {
        p.classList.toggle('active', p === pill);
      });
      renderNews();
    });
  });

  if (els.timeframePills) {
    els.timeframePills.querySelectorAll('.pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.days = pill.dataset.days;
        state.visibleCount = PAGE_SIZE;
        els.timeframePills.querySelectorAll('.pill').forEach((p) => {
          p.classList.toggle('active', p === pill);
        });
        renderNews();
      });
    });
  }

  if (els.watchlistForm && els.watchlistInput) {
    els.watchlistForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const kw = els.watchlistInput.value.trim();
      if (!kw) return;
      if (!state.watchlist.some((k) => k.toLowerCase() === kw.toLowerCase())) {
        state.watchlist.push(kw);
        if (state.watchlist.length > 16) state.watchlist.shift();
        saveWatchlist(state.watchlist);
      }
      els.watchlistInput.value = '';
      renderWatchlist();
      renderNews();
      showToast(`已添加关注关键词「${kw}」`);
    });
  }

  if (els.loadMoreBtn) {
    els.loadMoreBtn.addEventListener('click', () => {
      state.visibleCount += PAGE_SIZE;
      renderNews();
    });
  }

  if (els.sourceFilterTabs) {
    els.sourceFilterTabs.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sourceFilter = btn.dataset.sourceFilter;
        els.sourceFilterTabs.querySelectorAll('.seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderSources();
      });
    });
  }

  els.compareRegionTabs.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.compareRegion = btn.dataset.compareRegion;
      els.compareRegionTabs.querySelectorAll('.seg-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderCompareTable();
    });
  });

  els.searchInput.addEventListener('input', (e) => {
    state.query = e.target.value;
    state.visibleCount = PAGE_SIZE;
    renderWatchlist();
    renderNews();
  });

  els.showLiveToggle.addEventListener('change', (e) => {
    state.showLive = e.target.checked;
    state.visibleCount = PAGE_SIZE;
    renderVendorChips();
    renderNews();
  });

  els.clearFiltersBtn.addEventListener('click', resetFilters);
  els.emptyResetBtn.addEventListener('click', resetFilters);
  els.navRefreshBtn.addEventListener('click', handleRefresh);
  els.heroRefreshBtn.addEventListener('click', handleRefresh);
  els.sourcesRefreshBtn.addEventListener('click', handleRefresh);

  els.modalCloseBtn.addEventListener('click', closeModal);
  els.detailModal.addEventListener('click', (e) => {
    if (e.target === els.detailModal) closeModal();
  });

  if (els.videoFilterTabs) {
    els.videoFilterTabs.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.videoFilter = btn.dataset.videoFilter;
        els.videoFilterTabs.querySelectorAll('.seg-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderVideos();
      });
    });
  }

  if (els.videoModalCloseBtn) {
    els.videoModalCloseBtn.addEventListener('click', closeVideoModal);
    els.videoModal.addEventListener('click', (e) => {
      if (e.target === els.videoModal) closeVideoModal();
    });
  }

  if (els.heroAmbientVideo && els.heroVideoToggleBtn) {
    const iconPause = els.heroVideoToggleBtn.querySelector('.icon-pause');
    const iconPlay = els.heroVideoToggleBtn.querySelector('.icon-play');
    const syncToggleUi = () => {
      const paused = els.heroAmbientVideo.paused;
      if (iconPause) iconPause.toggleAttribute('hidden', paused);
      if (iconPlay) iconPlay.toggleAttribute('hidden', !paused);
      if (els.heroVideoToggleText) els.heroVideoToggleText.textContent = paused ? '播放' : '暂停';
    };
    els.heroVideoToggleBtn.addEventListener('click', () => {
      if (els.heroAmbientVideo.paused) {
        els.heroAmbientVideo.play().catch(() => {});
      } else {
        els.heroAmbientVideo.pause();
      }
      syncToggleUi();
    });
    els.heroAmbientVideo.addEventListener('play', syncToggleUi);
    els.heroAmbientVideo.addEventListener('pause', syncToggleUi);
  }

  if (els.heroVideoExpandBtn) {
    els.heroVideoExpandBtn.addEventListener('click', () => {
      const localVid = (state.data?.videos || []).find((v) => v.sourceType === 'local');
      if (localVid) openVideoModal(localVid);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (els.videoModal && !els.videoModal.hidden) closeVideoModal();
    else if (!els.detailModal.hidden) closeModal();
  });
}

function renderAll() {
  renderMetrics();
  renderPromos();
  renderAutoPromos();
  renderSpotlights();
  renderVideos();
  renderWatchlist();
  renderVendorChips();
  renderNews();
  renderCompareTable();
  renderSources();
  updateLiveClocks();
}

async function bootstrap() {
  initTheme();
  bindEvents();
  initReveal();

  const fallback = window.__AI_PULSE_DATA__ || {
    meta: {},
    promos: [],
    spotlights: [],
    videos: [],
    news: [],
    models: [],
    feeds: [],
    liveItems: [],
    liveVideos: [],
    feedStatus: []
  };

  if (location.protocol === 'file:') {
    state.data = fallback;
    showToast('已启用内置离线精选数据');
  } else if (isLocalServer) {
    try {
      const res = await fetch('/api/data', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
    } catch {
      try {
        const res2 = await fetch(`./data/latest.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res2.ok) throw new Error(`HTTP ${res2.status}`);
        state.data = await res2.json();
      } catch {
        state.data = fallback;
        showToast('已启用内置离线精选数据');
      }
    }
  } else {
    try {
      const res = await fetch(`./data/latest.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
    } catch {
      state.data = fallback;
      showToast('已启用内置离线精选数据');
    }
  }

  renderAll();
  setInterval(updateLiveClocks, 1000);
}

bootstrap();
