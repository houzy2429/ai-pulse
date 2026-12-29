import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadMergedData, refreshAllFeeds } from '../server.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DATA_DIR = path.join(ROOT, 'public', 'data');
const LATEST_JSON_PATH = path.join(PUBLIC_DATA_DIR, 'latest.json');
const FALLBACK_JS_PATH = path.join(ROOT, 'public', 'fallback-data.js');

async function main() {
  let merged;
  try {
    merged = await refreshAllFeeds();
    const okCount = (merged.feedStatus || []).filter((s) => s.state === 'ok').length;
    const total = (merged.feedStatus || []).length;
    const g = merged.growth || {};
    console.log(
      `[build_static_snapshot] Run #${g.runCount || 1}: ${okCount}/${total} feeds ok | ` +
        `+${g.addedLastRun || 0} new | archive=${g.totalArchivedItems || 0} items, ` +
        `${g.totalArchivedVideos || 0} videos | autoPromos=${(merged.autoPromos || []).length}`
    );
  } catch (err) {
    console.warn('[build_static_snapshot] Live refresh failed, falling back to merged local data:', err?.message || err);
    merged = await loadMergedData();
  }

  await fs.mkdir(PUBLIC_DATA_DIR, { recursive: true });
  const serialized = JSON.stringify(merged, null, 2);
  await fs.writeFile(LATEST_JSON_PATH, serialized + '\n', 'utf-8');
  await fs.writeFile(FALLBACK_JS_PATH, `window.__AI_PULSE_DATA__ = ${serialized};\n`, 'utf-8');
  console.log(`[build_static_snapshot] Wrote ${LATEST_JSON_PATH}`);
  console.log(`[build_static_snapshot] Wrote ${FALLBACK_JS_PATH}`);
}

main().catch((err) => {
  console.error('[build_static_snapshot] Fatal error:', err);
  process.exit(1);
});
