import { createHash } from "node:crypto";

// Vercel Node.js Function: /api/gif-search
// Priority:
//   1) KLIPY_API_KEY (Tenor successor, free tier, content_filter=high)
//   2) GIPHY_API_KEY (MS Teams GIF engine, free tier, rating=pg)
//   3) Zero-config SFW reaction GIF library (55+ verified looping GIFs)
//      + live Openverse GIF search (extension=gif, mature=false, profanity-filtered)

const NOTO_BASE = "https://fonts.gstatic.com/s/e/notoemoji/latest";

const CURATED_GIFS = [
  // Classic & CyberCritters-themed looping GIFs
  {
    id: "party-parrot",
    title: "Party Parrot",
    tags: ["party", "celebrate", "happy", "dance", "parrot", "yay", "fun", "lol", "bird", "trending"],
    url: "https://upload.wikimedia.org/wikipedia/commons/4/40/Original_Party_Parrot.gif"
  },
  {
    id: "cat-laptop",
    title: "Cat on Laptop",
    tags: ["cat", "laptop", "computer", "cyber", "hacker", "coding", "work", "typing", "pet", "critter", "trending"],
    url: "https://upload.wikimedia.org/wikipedia/commons/d/d6/Cat_Laptop_-_Idil_Keysan_-_Wikimedia_Giphy_stickers_2019.gif"
  },
  {
    id: "thumbs-up-blue",
    title: "Thumbs Up Cyber",
    tags: ["thumbs up", "yes", "nice", "good", "approve", "agree", "great", "awesome", "cyber", "ok", "trending"],
    url: "https://upload.wikimedia.org/wikipedia/commons/1/1d/WP25_Thumbs_Up_-_blue.gif"
  },
  {
    id: "confetti-celebrate",
    title: "Confetti Celebration",
    tags: ["celebrate", "confetti", "party", "congrats", "win", "happy", "yay", "hooray", "trending"],
    url: "https://upload.wikimedia.org/wikipedia/commons/f/fd/Wikipedia20_animated_Confetti.gif"
  },
  {
    id: "funny-cat",
    title: "Funny Cat",
    tags: ["cat", "kitty", "pet", "critter", "funny", "lol", "cute", "meme", "trending"],
    url: "https://upload.wikimedia.org/wikipedia/commons/8/81/Cat_funny_gif.gif"
  },
  {
    id: "running-pup",
    title: "Happy Running Pup",
    tags: ["dog", "pup", "puppy", "pet", "critter", "happy", "fast", "zoomies", "run", "trending"],
    url: "https://upload.wikimedia.org/wikipedia/commons/9/91/Dog_galloping.gif"
  },
  {
    id: "wave-hello",
    title: "Waving Hello",
    tags: ["wave", "hi", "hello", "hey", "welcome", "bye", "greetings", "trending"],
    url: "https://upload.wikimedia.org/wikipedia/commons/a/a7/Man_Waving_Hand_GIF_Animation_Loop.gif"
  },
  {
    id: "fireworks",
    title: "Fireworks",
    tags: ["fireworks", "celebrate", "party", "boom", "wow", "congrats", "yay", "trending"],
    url: "https://upload.wikimedia.org/wikipedia/commons/e/e1/Wikipedia20_animated_Fireworks_1MB.gif"
  },
  {
    id: "cyber-tesseract",
    title: "Cyber 4D Tesseract",
    tags: ["cyber", "tech", "matrix", "hacker", "3d", "cool", "mind blown", "security", "trending"],
    url: "https://upload.wikimedia.org/wikipedia/commons/5/55/8-cell-simple.gif"
  },
  {
    id: "cat-kneading",
    title: "Cat Paws Kneading",
    tags: ["cat", "paw", "paws", "cute", "cozy", "pet", "critter", "love", "trending"],
    url: "https://upload.wikimedia.org/wikipedia/commons/1/12/Cat_paws_kneading.gif"
  },
  {
    id: "beating-heart",
    title: "Beating Heart",
    tags: ["heart", "love", "thanks", "thank you", "like", "cute", "support"],
    url: "https://upload.wikimedia.org/wikipedia/commons/2/2f/Beating_Heart.gif"
  },
  {
    id: "thumbs-up-classic",
    title: "Thumbs Up Classic",
    tags: ["thumbs up", "ok", "yes", "good", "approve", "nice"],
    url: "https://upload.wikimedia.org/wikipedia/commons/2/26/WP25_Thumbs_Up_-_white.gif"
  },
  {
    id: "party-parrot-alt",
    title: "Rainbow Party Parrot",
    tags: ["party", "parrot", "rainbow", "dance", "vibe", "happy"],
    url: "https://upload.wikimedia.org/wikipedia/commons/9/92/Party_Parrot.gif"
  },
  {
    id: "black-cat",
    title: "Sneaky Black Cat",
    tags: ["cat", "black cat", "sneaky", "cute", "pet", "critter", "cyber", "spooky"],
    url: "https://upload.wikimedia.org/wikipedia/commons/3/31/Black_Cat_1220032.gif"
  },
  {
    id: "skeleton-dance",
    title: "Skeleton Dance",
    tags: ["dance", "skeleton", "spooky", "funny", "lol", "party", "halloween"],
    url: "https://upload.wikimedia.org/wikipedia/commons/e/e6/The_Skeleton_Dance_animation.gif"
  },
  {
    id: "winter-dance",
    title: "Dance Party",
    tags: ["dance", "party", "celebrate", "happy", "music", "vibe"],
    url: "https://upload.wikimedia.org/wikipedia/commons/3/30/Winter_Dance_Party.gif"
  },
  // Verified Google Noto Animated Emoji GIFs (512px looping GIFs, ultra-fast Google CDN)
  {
    id: "noto-joy",
    title: "Tears of Joy LOL",
    tags: ["lol", "laugh", "laughing", "funny", "haha", "lmao", "happy", "reaction", "trending"],
    url: `${NOTO_BASE}/1f602/512.gif`
  },
  {
    id: "noto-rofl",
    title: "ROFL Laughing",
    tags: ["rofl", "lol", "laugh", "laughing", "funny", "haha", "hilarious", "trending"],
    url: `${NOTO_BASE}/1f923/512.gif`
  },
  {
    id: "noto-fire",
    title: "Fire Lit",
    tags: ["fire", "lit", "hot", "awesome", "amazing", "cool", "burn", "trending"],
    url: `${NOTO_BASE}/1f525/512.gif`
  },
  {
    id: "noto-party-face",
    title: "Party Celebration",
    tags: ["party", "celebrate", "congrats", "birthday", "yay", "happy", "woohoo", "trending"],
    url: `${NOTO_BASE}/1f973/512.gif`
  },
  {
    id: "noto-tada",
    title: "Party Popper",
    tags: ["party", "confetti", "tada", "celebrate", "congrats", "win", "yay"],
    url: `${NOTO_BASE}/1f389/512.gif`
  },
  {
    id: "noto-clap",
    title: "Applause Clapping",
    tags: ["clap", "clapping", "applause", "bravo", "congrats", "well done", "nice", "trending"],
    url: `${NOTO_BASE}/1f44f/512.gif`
  },
  {
    id: "noto-mind-blown",
    title: "Mind Blown",
    tags: ["mind blown", "wow", "whoa", "shocked", "amazed", "boom", "genius", "cyber", "trending"],
    url: `${NOTO_BASE}/1f92f/512.gif`
  },
  {
    id: "noto-cool",
    title: "Cool Sunglasses",
    tags: ["cool", "sunglasses", "awesome", "boss", "deal with it", "nice", "smooth", "trending"],
    url: `${NOTO_BASE}/1f60e/512.gif`
  },
  {
    id: "noto-thumbs-up",
    title: "Thumbs Up",
    tags: ["thumbs up", "yes", "ok", "okay", "good", "agree", "approve", "nice"],
    url: `${NOTO_BASE}/1f44d/512.gif`
  },
  {
    id: "noto-thumbs-down",
    title: "Thumbs Down",
    tags: ["thumbs down", "no", "nope", "disagree", "boo", "bad"],
    url: `${NOTO_BASE}/1f44e/512.gif`
  },
  {
    id: "noto-rocket",
    title: "Rocket Launch",
    tags: ["rocket", "launch", "space", "fast", "ship it", "cyber", "tech", "win", "trending"],
    url: `${NOTO_BASE}/1f680/512.gif`
  },
  {
    id: "noto-robot",
    title: "Cyber Robot",
    tags: ["robot", "bot", "ai", "cyber", "tech", "hacker", "security", "critter", "trending"],
    url: `${NOTO_BASE}/1f916/512.gif`
  },
  {
    id: "noto-100",
    title: "100 Percent Facts",
    tags: ["100", "facts", "true", "agree", "perfect", "score", "win"],
    url: `${NOTO_BASE}/1f4af/512.gif`
  },
  {
    id: "noto-sparkles",
    title: "Sparkles Magic",
    tags: ["sparkles", "magic", "shiny", "wow", "cute", "awesome", "clean"],
    url: `${NOTO_BASE}/2728/512.gif`
  },
  {
    id: "noto-eyes",
    title: "Sus Eyes Watching",
    tags: ["eyes", "sus", "watching", "look", "hmm", "curious", "security", "spy"],
    url: `${NOTO_BASE}/1f440/512.gif`
  },
  {
    id: "noto-thinking",
    title: "Thinking Hmm",
    tags: ["thinking", "think", "hmm", "wonder", "question", "confused", "curious"],
    url: `${NOTO_BASE}/1f914/512.gif`
  },
  {
    id: "noto-wave",
    title: "Wave Hi",
    tags: ["wave", "hi", "hello", "hey", "bye", "welcome"],
    url: `${NOTO_BASE}/1f44b/512.gif`
  },
  {
    id: "noto-salute",
    title: "Respect Salute",
    tags: ["salute", "respect", "yes sir", "roger", "thanks", "agree"],
    url: `${NOTO_BASE}/1fae1/512.gif`
  },
  {
    id: "noto-heart",
    title: "Red Heart Love",
    tags: ["heart", "love", "like", "thanks", "support", "sweet"],
    url: `${NOTO_BASE}/2764_fe0f/512.gif`
  },
  {
    id: "noto-sparkling-heart",
    title: "Sparkling Heart",
    tags: ["heart", "love", "sparkle", "cute", "thanks", "support"],
    url: `${NOTO_BASE}/1f496/512.gif`
  },
  {
    id: "noto-heart-eyes",
    title: "Heart Eyes Love It",
    tags: ["love", "heart eyes", "amazing", "cute", "awesome", "adore"],
    url: `${NOTO_BASE}/1f60d/512.gif`
  },
  {
    id: "noto-hug",
    title: "Warm Hug",
    tags: ["hug", "support", "thanks", "sweet", "friendly", "love", "welcome"],
    url: `${NOTO_BASE}/1f917/512.gif`
  },
  {
    id: "noto-raise-hands",
    title: "Raise Hands Yay",
    tags: ["yay", "hooray", "praise", "celebrate", "hands", "win", "awesome"],
    url: `${NOTO_BASE}/1f64c/512.gif`
  },
  {
    id: "noto-trophy",
    title: "Gold Trophy Win",
    tags: ["trophy", "win", "winner", "champion", "congrats", "gold", "best"],
    url: `${NOTO_BASE}/1f3c6/512.gif`
  },
  {
    id: "noto-shock",
    title: "OMG Shocked",
    tags: ["omg", "shock", "shocked", "scared", "whoa", "scream", "no way", "security"],
    url: `${NOTO_BASE}/1f631/512.gif`
  },
  {
    id: "noto-wow",
    title: "Surprised Wow",
    tags: ["wow", "surprised", "whoa", "oh", "omg"],
    url: `${NOTO_BASE}/1f62e/512.gif`
  },
  {
    id: "noto-cry",
    title: "Crying Sad",
    tags: ["cry", "crying", "sad", "tears", "aww", "oh no"],
    url: `${NOTO_BASE}/1f62d/512.gif`
  },
  {
    id: "noto-pleading",
    title: "Cute Pleading Eyes",
    tags: ["please", "cute", "aww", "puppy eyes", "sad", "sweet"],
    url: `${NOTO_BASE}/1f97a/512.gif`
  },
  {
    id: "noto-wink",
    title: "Wink",
    tags: ["wink", "sly", "smart", "got it", "nice", "cheeky"],
    url: `${NOTO_BASE}/1f609/512.gif`
  },
  {
    id: "noto-sleepy",
    title: "Sleepy Zzz",
    tags: ["sleep", "sleepy", "tired", "zzz", "nap", "goodnight"],
    url: `${NOTO_BASE}/1f634/512.gif`
  },
  {
    id: "noto-boom",
    title: "Boom Explosion",
    tags: ["boom", "explosion", "pow", "epic", "mind blown", "fire"],
    url: `${NOTO_BASE}/1f4a5/512.gif`
  },
  {
    id: "noto-music",
    title: "Music Dance Vibe",
    tags: ["music", "dance", "vibe", "song", "party", "jam"],
    url: `${NOTO_BASE}/1f3b6/512.gif`
  },
  // Critter / Animal Animated GIFs (perfect for CyberCritters!)
  {
    id: "noto-dog",
    title: "Happy Pup Critter",
    tags: ["dog", "pup", "puppy", "pet", "critter", "cute", "animal", "paw"],
    url: `${NOTO_BASE}/1f415/512.gif`
  },
  {
    id: "noto-cat",
    title: "Happy Cat Critter",
    tags: ["cat", "kitty", "pet", "critter", "cute", "animal", "paw"],
    url: `${NOTO_BASE}/1f431/512.gif`
  },
  {
    id: "noto-fox",
    title: "Clever Fox Critter",
    tags: ["fox", "critter", "cute", "animal", "clever", "cyber"],
    url: `${NOTO_BASE}/1f98a/512.gif`
  },
  {
    id: "noto-panda",
    title: "Panda Critter",
    tags: ["panda", "bear", "critter", "cute", "animal", "pet"],
    url: `${NOTO_BASE}/1f43c/512.gif`
  },
  {
    id: "noto-owl",
    title: "Wise Owl Critter",
    tags: ["owl", "bird", "wise", "critter", "animal", "night", "smart"],
    url: `${NOTO_BASE}/1f989/512.gif`
  },
  {
    id: "noto-penguin",
    title: "Penguin Critter",
    tags: ["penguin", "linux", "cyber", "critter", "cute", "animal"],
    url: `${NOTO_BASE}/1f427/512.gif`
  },
  {
    id: "noto-turtle",
    title: "Turtle Critter",
    tags: ["turtle", "slow", "critter", "cute", "animal", "chill"],
    url: `${NOTO_BASE}/1f422/512.gif`
  },
  {
    id: "noto-octopus",
    title: "Octopus Critter",
    tags: ["octopus", "ocean", "critter", "cute", "animal", "dance"],
    url: `${NOTO_BASE}/1f419/512.gif`
  },
  {
    id: "noto-unicorn",
    title: "Unicorn Magic",
    tags: ["unicorn", "magic", "rainbow", "critter", "cute", "awesome"],
    url: `${NOTO_BASE}/1f984/512.gif`
  },
  {
    id: "noto-bear",
    title: "Bear Critter",
    tags: ["bear", "critter", "cute", "animal", "hug"],
    url: `${NOTO_BASE}/1f43b/512.gif`
  },
  {
    id: "noto-ghost",
    title: "Spooky Ghost",
    tags: ["ghost", "spooky", "boo", "halloween", "funny", "cyber"],
    url: `${NOTO_BASE}/1f47b/512.gif`
  },
  {
    id: "noto-alien",
    title: "Space Alien",
    tags: ["alien", "ufo", "space", "cyber", "sci-fi", "weird"],
    url: `${NOTO_BASE}/1f47d/512.gif`
  }
];

// Keep public blog comments family-friendly even when querying open-media APIs.
const UNSAFE_TITLE_PATTERN = /\b(fuck|shit|bitch|cunt|cock|dick|pussy|porn|nsfw|nude|naked|hentai|sex|whore|slut|nazi|hitler|gore|kill|suicide|boar\s+hunting)\b/i;

// Strict trusted media CDN allowlist (matches client-side site.js allowlist so
// zero untrusted tracking domains can leak visitor IPs).
const TRUSTED_MEDIA_HOST_PATTERN = /^(?:upload\.wikimedia\.org|fonts\.gstatic\.com|(?:media\d*|i)\.giphy\.com|(?:static\d*|media|cdn)\.klipy\.com|(?:media\d*|c)\.tenor\.com|images\.unsplash\.com|i\.imgur\.com|(?:www\.)?cybercritters\.net)$/i;

const ALLOWED_BROWSER_ORIGIN_PATTERN = /^https:\/\/(?:www\.)?cybercritters\.net$|^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i;
const RATE_LIMIT_WINDOW_MS = 60000;
const RATE_LIMIT_MAX_REQUESTS = 60;
const gifRateStore = new Map();

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (ALLOWED_BROWSER_ORIGIN_PATTERN.test(origin)) return true;
  const extra = String(process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return extra.includes(origin.toLowerCase());
}

function checkGifRateLimit(request) {
  const now = Date.now();
  const vff = request.headers.get("x-vercel-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const xff = request.headers.get("x-forwarded-for");
  const rawKey = (vff ? vff.split(",")[0].trim()
    : realIp ? realIp.trim()
    : xff ? xff.split(",")[0].trim()
    : "anon").slice(0, 128) || "anon";
  const key = createHash("sha256").update(rawKey).digest("hex").slice(0, 24);
  if (gifRateStore.size >= 2000) {
    for (const [k, rec] of gifRateStore.entries()) {
      if (now >= rec.resetAt) gifRateStore.delete(k);
    }
    while (gifRateStore.size >= 2000) {
      const oldestKey = gifRateStore.keys().next().value;
      if (oldestKey === undefined) break;
      gifRateStore.delete(oldestKey);
    }
  }
  const entry = gifRateStore.get(key);
  if (!entry || now >= entry.resetAt) {
    gifRateStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  entry.count += 1;
  if (entry.count > RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function isSafeHttpsUrl(raw) {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!TRUSTED_MEDIA_HOST_PATTERN.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

function isSafeTitle(title, url) {
  return !UNSAFE_TITLE_PATTERN.test(String(title || "")) && !UNSAFE_TITLE_PATTERN.test(String(url || ""));
}

function normalizeItems(items) {
  const seen = new Set();
  const clean = [];
  for (const item of items) {
    if (!item || !isSafeHttpsUrl(item.url)) continue;
    const url = item.url.trim();
    if (seen.has(url)) continue;
    const title = String(item.title || "GIF").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80) || "GIF";
    if (!isSafeTitle(title, url)) continue;
    seen.add(url);
    const previewUrl = isSafeHttpsUrl(item.previewUrl) ? item.previewUrl.trim() : url;
    clean.push({
      id: String(item.id || url).slice(0, 80),
      title,
      previewUrl,
      url
    });
  }
  return clean;
}

function matchCurated(query, limit) {
  const q = query.toLowerCase();
  if (!q || q === "trending") {
    const trending = CURATED_GIFS.filter((g) => g.tags.includes("trending"));
    return trending.slice(0, limit).map((g) => ({
      id: g.id,
      title: g.title,
      previewUrl: g.url,
      url: g.url
    }));
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  const scored = [];
  for (const g of CURATED_GIFS) {
    const titleLower = g.title.toLowerCase();
    const tagText = g.tags.join(" ").toLowerCase();
    let score = 0;
    if (g.tags.includes(q)) score += 6;
    if (titleLower.includes(q)) score += 5;
    for (const t of tokens) {
      if (t.length < 2) continue;
      if (g.tags.some((tag) => tag === t)) score += 4;
      else if (titleLower.includes(t)) score += 3;
      else if (tagText.includes(t)) score += 2;
    }
    if (score > 0) {
      scored.push({ score, item: { id: g.id, title: g.title, previewUrl: g.url, url: g.url } });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function searchKlipy(query, limit, apiKey) {
  const endpoint = query
    ? `https://api.klipy.com/api/v1/${encodeURIComponent(apiKey)}/gifs/search?q=${encodeURIComponent(query)}&per_page=${limit}&content_filter=high`
    : `https://api.klipy.com/api/v1/${encodeURIComponent(apiKey)}/gifs/trending?per_page=${limit}&content_filter=high`;

  const resp = await fetchWithTimeout(endpoint, { headers: { Accept: "application/json" } });
  if (!resp.ok) throw new Error(`KLIPY HTTP ${resp.status}`);
  const payload = await resp.json();
  const rows = payload?.data?.data || payload?.data || [];
  return normalizeItems(
    rows.map((entry) => {
      const f = entry?.file || {};
      const sm = f.sm || f.xs || f.md || f.hd || {};
      const md = f.md || f.sm || f.hd || {};
      const previewUrl = sm.gif?.url || sm.webp?.url || md.gif?.url || "";
      const url = md.gif?.url || sm.gif?.url || f.hd?.gif?.url || "";
      return {
        id: entry?.id || entry?.slug,
        title: entry?.title || entry?.slug || "GIF",
        previewUrl,
        url
      };
    })
  );
}

async function searchGiphy(query, limit, apiKey) {
  const endpoint = query
    ? `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(apiKey)}&q=${encodeURIComponent(query)}&limit=${limit}&rating=pg&lang=en`
    : `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(apiKey)}&limit=${limit}&rating=pg`;

  const resp = await fetchWithTimeout(endpoint, { headers: { Accept: "application/json" } });
  if (!resp.ok) throw new Error(`GIPHY HTTP ${resp.status}`);
  const payload = await resp.json();
  const rows = payload?.data || [];
  return normalizeItems(
    rows.map((entry) => {
      const imgs = entry?.images || {};
      const previewUrl = imgs.fixed_width_small?.url || imgs.fixed_height_small?.url || imgs.fixed_width?.url || "";
      const url = imgs.fixed_height?.url || imgs.downsized?.url || imgs.original?.url || previewUrl;
      return {
        id: entry?.id,
        title: entry?.title || "GIF",
        previewUrl,
        url
      };
    })
  );
}

async function searchOpenverse(query, limit) {
  if (!query || query.toLowerCase() === "trending") return [];
  const params = new URLSearchParams({
    q: query,
    extension: "gif",
    page_size: String(Math.min(limit * 2, 20)),
    mature: "false"
  });
  const resp = await fetchWithTimeout(`https://api.openverse.org/v1/images/?${params.toString()}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "CyberCritters/1.0 (https://www.cybercritters.net)"
    }
  });
  if (!resp.ok) throw new Error(`Openverse HTTP ${resp.status}`);
  const payload = await resp.json();
  const results = Array.isArray(payload?.results) ? payload.results : [];
  const filtered = [];
  for (const row of results) {
    const url = String(row?.url || "").split("?")[0];
    if (!url || !/\.gif$/i.test(url) || url.length > 260) continue;
    if (row?.mature) continue;
    const title = String(row?.title || "GIF").replace(/^File:/i, "").replace(/\.gif$/i, "").replace(/_/g, " ").trim();
    // Skip political flags, technical graphs, medical scans, and static-looking diagrams
    if (/\b(flag of|map of|coat of arms|d[eé]partement|elections?|diagram|plot|graph|chart|query|screenshot|wikidata|ultrasound|mri|ct scan|algorithm|wigner|function of|distribution|equation|calendar|calendari)\b/i.test(title)) continue;
    filtered.push({
      id: `ov-${row.id || filtered.length}`,
      title,
      previewUrl: url,
      url
    });
    if (filtered.length >= limit) break;
  }
  return normalizeItems(filtered);
}

export async function GET(request) {
  const fetchSite = (request.headers.get("sec-fetch-site") || "").trim().toLowerCase();
  const origin = (request.headers.get("origin") || "").trim();
  if ((fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") || (origin && !isAllowedOrigin(origin))) {
    return new Response(JSON.stringify({ error: "Forbidden origin" }), {
      status: 403,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy": "default-src 'none'",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Cross-Origin-Resource-Policy": "same-origin"
      }
    });
  }

  const rate = checkGifRateLimit(request);
  if (!rate.allowed) {
    return new Response(JSON.stringify({ error: "Rate limit exceeded. Try again shortly." }), {
      status: 429,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": String(rate.retryAfterSec),
        "Content-Security-Policy": "default-src 'none'",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Cross-Origin-Resource-Policy": "same-origin"
      }
    });
  }

  const { searchParams } = new URL(request.url);
  // Canonicalize query for Edge CDN cache efficiency & safe upstream querying.
  const rawQuery = String(searchParams.get("q") || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);
  const limit = Math.max(4, Math.min(24, Number.parseInt(searchParams.get("limit") || "18", 10) || 18));

  const klipyKey = (process.env.KLIPY_API_KEY || "").trim();
  const giphyKey = (process.env.GIPHY_API_KEY || "").trim();

  let provider = "builtin";
  let items = [];

  try {
    if (klipyKey) {
      items = await searchKlipy(rawQuery, limit, klipyKey);
      provider = "klipy";
    } else if (giphyKey) {
      items = await searchGiphy(rawQuery, limit, giphyKey);
      provider = "giphy";
    }
  } catch (err) {
    // Never log raw error messages/URLs that could contain API keys.
    const safeReason = /^KLIPY HTTP \d+|^GIPHY HTTP \d+/.test(String(err?.message || ""))
      ? err.message
      : (err?.name || "UpstreamError");
    console.error("[api/gif-search] upstream provider failed:", safeReason);
  }

  if (!items.length) {
    const curated = matchCurated(rawQuery, limit);
    let openverse = [];
    if (rawQuery && rawQuery !== "trending" && curated.length < limit) {
      try {
        openverse = await searchOpenverse(rawQuery, limit - curated.length);
      } catch (err) {
        console.error("[api/gif-search] openverse fallback failed:", err?.name || "FetchError");
      }
    }
    items = normalizeItems([...curated, ...openverse]).slice(0, limit);
    if (!items.length && !rawQuery) {
      items = matchCurated("", limit);
    }
    provider = openverse.length ? "openverse" : "builtin";
  }

  return new Response(
    JSON.stringify({
      provider,
      query: rawQuery,
      items
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        "Content-Security-Policy": "default-src 'none'",
        "Referrer-Policy": "no-referrer",
        "Vary": "Origin",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Cross-Origin-Resource-Policy": "same-origin"
      }
    }
  );
}

function methodNotAllowed() {
  return new Response(JSON.stringify({ error: "Method not allowed" }), {
    status: 405,
    headers: {
      "Allow": "GET",
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Cross-Origin-Resource-Policy": "same-origin"
    }
  });
}

export const HEAD = methodNotAllowed;
export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
export const OPTIONS = methodNotAllowed;
