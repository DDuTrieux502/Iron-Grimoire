// wger Workout Manager — free, open-source exercise library. Its public read
// endpoints need no key or account. Exercise text and images are CC-BY-SA, so
// the UI always shows the author and license next to anything shown from here.
// Docs: https://wger.readthedocs.io/en/latest/api/api.html

import { getJSON } from "./http";

const API = "https://wger.de/api/v2";
const EN = 2; // wger's language id for English
const LICENSES = {
  1: { name: "CC-BY-SA 3.0", url: "https://creativecommons.org/licenses/by-sa/3.0/" },
  2: { name: "CC-BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
};

export const exercisePageUrl = (id) => `https://wger.de/en/exercise/${id}/view`;

// Search English exercise names. Returns slim, display-ready entries.
export async function searchExercises(term, { signal, limit = 6 } = {}) {
  const t = (term || "").trim();
  if (t.length < 2) return [];
  const url = `${API}/exerciseinfo/?name__search=${encodeURIComponent(t)}&language__code=en&limit=${limit}`;
  const data = await getJSON(url, { signal });
  return (data.results || []).map(slim).filter((x) => x.name);
}

// One exercise by id. Served from the on-device cache when fresh, and from a
// stale copy when the network fails (the app is an offline-capable PWA).
export async function getExercise(id, { signal } = {}) {
  const hit = readCache(id);
  if (hit && !hit.stale) return hit.data;
  try {
    const data = await getJSON(`${API}/exerciseinfo/${encodeURIComponent(id)}/`, { signal });
    const ex = slim(data);
    rememberExercise(ex);
    return ex;
  } catch (e) {
    if (hit) return hit.data;
    throw e;
  }
}

// ─── Shape the API's large objects into what the Codex panel shows ───

const muscleNames = (list) => [...new Set((list || []).map((m) => m.name_en || m.name).filter(Boolean))];

function slim(x) {
  const tr = (x.translations || []).find((t) => t.language === EN);
  const images = x.images || [];
  const img = images.find((i) => i.is_main) || images[0] || null;
  const exLicense = x.license?.url ? { name: x.license.short_name || "CC-BY-SA", url: x.license.url } : null;
  return {
    id: x.id,
    name: (tr?.name || "").trim(),
    category: x.category?.name || "",
    muscles: muscleNames(x.muscles),
    secondary: muscleNames(x.muscles_secondary),
    equipment: (x.equipment || []).map((e) => e.name).filter(Boolean),
    aliases: (tr?.aliases || []).map((a) => a.alias).filter(Boolean).slice(0, 4),
    steps: htmlToSteps(tr?.description || ""),
    notes: (tr?.notes || []).map((n) => (typeof n === "string" ? n : n?.comment || "")).map((s) => s.trim()).filter(Boolean).slice(0, 6),
    textCredit: {
      author: tr?.license_author || x.license_author || "wger contributors",
      license: LICENSES[tr?.license] || exLicense || LICENSES[2],
    },
    image: img ? {
      url: img.thumbnails?.medium || img.image,
      thumb: img.thumbnails?.small || img.image,
      author: img.license_author || "",
      license: LICENSES[img.license] || exLicense || LICENSES[2],
    } : null,
  };
}

// wger descriptions are community-written HTML. Never inject it: parse it
// inert (DOMParser runs no scripts) and keep only the text, as steps.
function htmlToSteps(html) {
  if (!html) return [];
  let blocks = [];
  try {
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.body.querySelectorAll("p, li").forEach((el) => {
      if (el.tagName === "P" && el.closest("li")) return; // counted via its <li>
      blocks.push(el.textContent || "");
    });
    if (!blocks.length) blocks = [doc.body.textContent || ""];
  } catch {
    blocks = [html.replace(/<[^>]*>/g, " ")];
  }
  let steps = blocks.map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (steps.length === 1 && steps[0].length > 280) steps = splitLong(steps[0]);
  return steps.slice(0, 8).map((s) => (s.length > 500 ? s.slice(0, 497) + "…" : s));
}

// One long paragraph reads better as a few short steps.
function splitLong(text) {
  const sentences = (text.match(/[^.!?]+(?:[.!?]+|$)/g) || [text]).map((s) => s.trim()).filter(Boolean);
  const out = [];
  let cur = "";
  for (const s of sentences) {
    if (cur && (cur + " " + s).length > 220) { out.push(cur); cur = s; }
    else cur = cur ? `${cur} ${s}` : s;
  }
  if (cur) out.push(cur);
  return out;
}

// ─── Small on-device cache, so bound exercises still show offline ───
// Kept outside the per-profile "iron-grimoire:<name>:" keys on purpose: it is
// shared, re-fetchable reference data, not anyone's training record.

const CACHE_KEY = "iron-grimoire.codex-cache.v1";
const CACHE_MAX = 40;
const FRESH_MS = 30 * 24 * 60 * 60 * 1000;

function readAll() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") || {}; } catch { return {}; }
}

function readCache(id) {
  const hit = readAll()[id];
  return hit?.d ? { data: hit.d, stale: Date.now() - (hit.t || 0) > FRESH_MS } : null;
}

export function rememberExercise(ex) {
  if (!ex?.id) return;
  try {
    const all = readAll();
    all[ex.id] = { t: Date.now(), d: ex };
    Object.keys(all).sort((a, b) => all[b].t - all[a].t).slice(CACHE_MAX).forEach((k) => delete all[k]);
    localStorage.setItem(CACHE_KEY, JSON.stringify(all));
  } catch { /* the cache is a nicety — never surface storage errors for it */ }
}
