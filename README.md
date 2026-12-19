# CyberCrittersWebsite

Source code for **[cybercritters.net](https://www.cybercritters.net)** — the CyberCritters interactive 3D Digital Crib, security blog, and PWA/TWA experience.

## Features

- **3D Digital Crib (`index.html`, `crib.js`, `crib3d.js`, `lounge.js`, `attract3d.js`, `arcade.js`)**: Interactive Three.js room with arcade cabinets, 3D lounge attractions, critter customization, and an in-room article reader.
- **CritterOS (`pcos.js`, `pcos.css`)**: Retro desktop windowing environment inside the crib.
- **Blog & Iggy Tips (`blog.html`, `article.html`, `article-editor.html`, `site.js`, `data/`)**: Published articles (`data/articles.json`), Iggy Tips (`data/iggy-tips.json`), and adoption listings (`data/adoptions.json`).
- **Serverless API (`api/`)**:
  - `api/comments.mjs` — Firebase Firestore comment moderation endpoint (see [`FIREBASE_COMMENTS.md`](FIREBASE_COMMENTS.md)).
  - `api/gif-search.mjs` — GIF search proxy endpoint.
- **PWA & Android TWA (`manifest.webmanifest`, `sw.js`, `offline.html`, `.well-known/assetlinks.json`)**: Offline fallback screen and installable web app support.
- **Prebuilt Tailwind CSS (`tailwind.min.css`)**: Static minified Tailwind CSS v3.4.17 stylesheet (no runtime Play CDN).

## Local Development & Testing

Requires Node.js `>=20` for serverless functions/tests and Python 3 for a local static server.

```bash
# Serve the site locally from the repo root
python3 -m http.server 8765

# Run the browser test suites
./tests/run.sh
```

See [`tests/README.md`](tests/README.md) for the full list of test suites and fixtures.

## Deployment & Docs

The site is deployed on **Vercel** with custom security and caching headers configured in `vercel.json` and excluded dev artifacts listed in `.vercelignore`.

- Blog & Iggy Tips publishing: [`BLOG_PUBLISHING.md`](BLOG_PUBLISHING.md)
- Anonymous Firestore comments setup: [`FIREBASE_COMMENTS.md`](FIREBASE_COMMENTS.md)
- 3D asset credits: [`CREDITS-3D.md`](CREDITS-3D.md)
- Browser test guide: [`tests/README.md`](tests/README.md)
