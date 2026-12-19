import { launch, newPage } from "./harness/cdp.mjs";

const BASE = process.env.BASE || "http://localhost:8765";
const results = [];
let currentGroup = "";

function describe(name) { currentGroup = name; }
async function it(name, run) {
  try {
    await run();
    results.push({ group: currentGroup, name, ok: true });
  } catch (error) {
    results.push({ group: currentGroup, name, ok: false, error: error.message });
  }
}
function equal(actual, expected, message) {
  if (actual !== expected) {
    throw new Error((message || "value") + ": expected " + expected + ", got " + actual);
  }
}

let closeBrowser;

try {
  const launched = await launch({ headless: true, width: 1280, height: 900 });
  closeBrowser = launched.close;
  const page = await newPage(launched.browser, { width: 1280, height: 900 });
  await page.goto(BASE + "/article-editor.html");
  await page.waitFor(
    () => !!document.querySelector("[data-editor-canvas]") && !!document.querySelector("[data-editor-word-count]"),
    { timeout: 30000, label: "article editor and writing stats" }
  );

  describe("ARTICLE WRITER TOOLS");
  await it("updates writing stats and the publish checklist while editing", async () => {
    const stats = await page.eval(async () => {
      document.querySelector("[data-article-editor]").hidden = false;
      const title = document.querySelector("[data-editor-title]");
      title.value = "A useful headline";
      title.dispatchEvent(new Event("input", { bubbles: true }));
      const category = document.querySelector("[data-editor-category]");
      category.value = "02. SECURITY UPDATES";
      category.dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector('[data-editor-insert="paragraph"]').click();
      const editable = document.querySelector("[data-block-editable]");
      editable.textContent = "Small test copy has a few clear words.";
      editable.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise(resolve => window.setTimeout(resolve, 300));
      const savedDraft = JSON.parse(localStorage.getItem("cybercritters_article_draft_v3"));
      return {
        words: document.querySelector("[data-editor-word-count]").textContent,
        readTime: document.querySelector("[data-editor-read-time]").textContent,
        titleCount: document.querySelector("[data-editor-title-count]").textContent,
        savedCategory: savedDraft && savedDraft.category,
        titleState: document.querySelector('[data-editor-check="title"]').dataset.state,
        bodyState: document.querySelector('[data-editor-check="body"]').dataset.state,
        coverState: document.querySelector('[data-editor-check="cover"]').dataset.state
      };
    });

    equal(stats.words, "8", "body word count");
    equal(stats.readTime, "1 min", "estimated reading time");
    equal(stats.titleCount, "17 / 140", "headline character count");
    equal(stats.savedCategory, "02. SECURITY UPDATES", "category saved with the local draft");
    equal(stats.titleState, "complete", "headline checklist");
    equal(stats.bodyState, "complete", "body checklist");
    equal(stats.coverState, "optional", "cover image checklist");
  });

  await it("reorders blocks with accessible move controls and disables moves at list ends", async () => {
    const order = await page.eval(() => {
      document.querySelector("[data-article-editor]").hidden = false;
      const canvas = document.querySelector("[data-editor-canvas]");
      canvas.replaceChildren();
      document.querySelector('[data-editor-insert="paragraph"]').click();
      document.querySelector('[data-editor-insert="heading"]').click();
      canvas.lastElementChild.querySelector('[data-block-move="up"]').click();
      return {
        types: Array.from(canvas.children).map(block => block.getAttribute("data-block-type")),
        firstUpDisabled: canvas.firstElementChild.querySelector('[data-block-move="up"]').disabled,
        lastDownDisabled: canvas.lastElementChild.querySelector('[data-block-move="down"]').disabled
      };
    });

    equal(order.types.join(","), "heading,paragraph", "block order after moving up");
    equal(order.firstUpDisabled, true, "first block cannot move above the canvas");
    equal(order.lastDownDisabled, true, "last block cannot move below the canvas");
  });
} catch (error) {
  results.push({ group: "ARTICLE WRITER TOOLS", name: "suite setup", ok: false, error: error.message });
} finally {
  if (closeBrowser) {
    try { await closeBrowser(); } catch {}
  }
}

let failed = 0;
results.forEach(result => {
  console.log("  " + (result.ok ? "ok   " : "FAIL ") + result.name);
  if (!result.ok) {
    failed += 1;
    console.log("       " + result.error);
  }
});
console.log("ARTICLE EDITOR: " + (results.length - failed) + " passed, " + failed + " failed, " + results.length + " total");
if (failed) { process.exitCode = 1; }
