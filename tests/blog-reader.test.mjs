import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("embedded articles stay bounded and no longer resize the room to article height", () => {
  const crib = read("crib.js");
  const article = read("article.html");
  const styles = read("crib.css");
  const inlineStyles = read("inline-styles.css");
  assert.match(crib, /blog-window-article-open/);
  assert.match(crib, /cc-article-frame/);
  assert.match(inlineStyles, /\.cc-article-frame\s*\{\s*height:\s*0;\s*max-height:\s*none;\s*\}/);
  assert.match(styles, /#win-blog:not\(\.hidden\)\s*\{[^}]*height:\s*min\(82dvh,\s*760px\)/s);
  assert.match(styles, /#cribArticleFrame\s*\{[^}]*height:\s*0\s*!important/s);
  assert.doesNotMatch(crib + article, /cribArticleHeight/);
  assert.match(article, /is-embedded/);
});

test("reader theme toggle persists its choice and styles article comments in dark mode", () => {
  const site = read("site.js");
  const styles = read("styles.css");
  assert.match(site, /cybercritters_article_theme/);
  assert.match(site, /Switch reader to light mode/);
  assert.match(site, /Switch reader to dark mode/);
  assert.match(styles, /\.article-page-container\[data-reader-theme="dark"\] \.article-comment-body/);
  assert.match(styles, /\.article-page-container\[data-reader-theme="dark"\] \.article-comment-input/);
});

test("blog window exposes accessible maximize and minimize controls with restore behavior", () => {
  const html = read("index.html");
  const crib = read("crib.js");
  const styles = read("crib.css");
  assert.match(html, /data-blog-window-minimize[^>]+aria-expanded="true"/);
  assert.match(html, /data-blog-window-maximize[^>]+aria-pressed="false"/);
  assert.match(html, /data-blog-window-fullscreen[^>]+aria-pressed="false"/);
  assert.match(crib, /window\.toggleBlogWindowMinimized = toggleBlogWindowMinimized/);
  assert.match(crib, /window\.toggleBlogWindowMaximized = toggleBlogWindowMaximized/);
  assert.match(crib, /window\.toggleBlogWindowFullscreen = toggleBlogWindowFullscreen/);
  assert.match(styles, /#win-blog\.blog-window-maximized/);
  assert.match(styles, /#win-blog\.blog-window-fullscreen-fallback/);
  assert.match(styles, /#win-blog\.blog-window-minimized/);
  assert.match(styles, /#win-blog:not\(\.hidden\)\s*\{/);
});

test("modified site assets use cache tokens matching their content", () => {
  const pages = ["index.html", "article.html", "article-editor.html", "blog.html", "faq.html", "history.html", "privacy.html", "team.html"];
  const changedAssets = new Set(["crib.js", "crib.css", "site.js", "styles.css"]);
  pages.forEach((page) => {
    const html = read(page);
    for (const match of html.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))\?v=([a-f0-9]+)"/g)) {
      const [, asset, token] = match;
      if (!changedAssets.has(asset)) { continue; }
      const hash = createHash("md5").update(read(asset).replace(/\r\n/g, "\n")).digest("hex").slice(0, token.length);
      assert.equal(token, hash, page + " has a stale cache token for " + asset);
    }
  });
});
