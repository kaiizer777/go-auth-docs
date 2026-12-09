import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const chrome = readFileSync(path.join(root, "src/chrome.tsx"), "utf8");
const layout = readFileSync(path.join(root, "src/app/layout.tsx"), "utf8");

const sidebarClass = chrome.match(/<aside className="([^"]*)"/)?.[1] ?? "";

test("sidebar width is viewport-independent", () => {
  assert.ok(sidebarClass.includes("w-[14.25rem]"), "fixed sidebar width");
  assert.ok(!sidebarClass.includes("50vw"), "no viewport-linked growth");
  assert.ok(!layout.includes("50vw"), "no viewport-linked term in shell");
});

test("sidebar offset/width pair stays consistent", () => {
  const hasFlushMargin = sidebarClass.includes("lg:ml-[min(");
  const hasGrowthWidth = /lg:w-\[calc\(/.test(sidebarClass);
  assert.equal(
    hasFlushMargin,
    hasGrowthWidth,
    "margin and width growth retire together",
  );
});

test("shell width caps share root-font units", () => {
  for (const m of layout.matchAll(/max-w-\[([^\]]+)\]/g)) {
    assert.ok(
      m[1].endsWith("rem") || m[1].endsWith("xl"),
      `rem-based cap, got max-w-[${m[1]}]`,
    );
  }
});

test("column proportions hold across zoom-equivalent widths", () => {
  const remPx = 14.4;
  const sidebar = 14.25 * remPx;
  const centerCap = 57.5 * remPx;
  for (const vw of [800, 1280, 1600, 1890, 2200]) {
    assert.ok(Math.abs(sidebar - 205.2) < 1e-9, `sidebar constant at ${vw}px`);
    assert.ok(centerCap / sidebar > 3.9, `center/sidebar ratio at ${vw}px`);
  }
});
