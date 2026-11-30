import { test } from "node:test";
import assert from "node:assert/strict";
import {
  attemptCopy,
  clampTabIndex,
  isActivePath,
  matchSearchLinks,
} from "./docs-ui";

test("clamps active index to last tab", () => {
  assert.equal(clampTabIndex(9, 3), 2);
});

test("keeps in-range index", () => {
  assert.equal(clampTabIndex(1, 3), 1);
});

test("floors negative index at zero", () => {
  assert.equal(clampTabIndex(-2, 3), 0);
});

test("empty tab list resolves to zero", () => {
  assert.equal(clampTabIndex(0, 0), 0);
  assert.equal(clampTabIndex(5, 0), 0);
});

test("copy success reports copied", async () => {
  assert.equal(
    await attemptCopy(() => Promise.resolve()),
    "copied",
  );
});

test("copy denial falls back to manual", async () => {
  assert.equal(
    await attemptCopy(() => Promise.reject(new Error("denied"))),
    "manual",
  );
});

const links = [
  { label: "TOTP / 2FA", section: "Guides", href: "/docs/totp" },
  {
    label: "Sessions",
    section: "Concepts",
    href: "/docs/sessions",
    blurb: "Dual timeouts and rotation",
  },
];

test("search matches label", () => {
  assert.deepEqual(
    matchSearchLinks(links, "totp").map((l) => l.href),
    ["/docs/totp"],
  );
});

test("search matches blurb", () => {
  assert.deepEqual(
    matchSearchLinks(links, "rotation").map((l) => l.href),
    ["/docs/sessions"],
  );
});

test("search with no hits returns empty", () => {
  assert.deepEqual(matchSearchLinks(links, "zzz-no-such-page"), []);
});

test("blank query returns empty", () => {
  assert.deepEqual(matchSearchLinks(links, "   "), []);
});

test("search output stays capped", () => {
  const many = Array.from({ length: 20 }, (_, i) => ({
    label: `Page ${i}`,
    section: "Guides",
    href: `/docs/p${i}`,
  }));
  assert.equal(matchSearchLinks(many, "page").length, 8);
});

test("exact pathname is active", () => {
  assert.equal(isActivePath("/docs/totp", "/docs/totp"), true);
});

test("prefix pathname is not active", () => {
  assert.equal(isActivePath("/docs/totp/extra", "/docs/totp"), false);
});

test("null pathname is not active", () => {
  assert.equal(isActivePath(null, "/docs/totp"), false);
});
