import { test } from "node:test";
import assert from "node:assert/strict";
import {
  activeSnippetTabs,
  resolveSnippetLang,
  resolveSnippetText,
  snippetCopyLabel,
} from "./snippet-ui";

test("tab lang wins over block lang", () => {
  assert.equal(resolveSnippetLang("sh", "go"), "sh");
});

test("block lang used when tab has none", () => {
  assert.equal(resolveSnippetLang(undefined, "sh"), "sh");
});

test("blank lang falls back to go", () => {
  assert.equal(resolveSnippetLang("  ", ""), "go");
  assert.equal(resolveSnippetLang(undefined, undefined), "go");
});

test("custom fallback honored", () => {
  assert.equal(resolveSnippetLang(undefined, undefined, "sh"), "sh");
});

test("tab code wins over block code", () => {
  assert.equal(resolveSnippetText("tab", "block"), "tab");
});

test("missing code resolves to empty", () => {
  assert.equal(resolveSnippetText(undefined, undefined), "");
  assert.equal(resolveSnippetText(undefined, "block"), "block");
});

test("empty tab list behaves as no tabs", () => {
  assert.equal(activeSnippetTabs([]), undefined);
  assert.equal(activeSnippetTabs(undefined), undefined);
});

test("non-empty tabs pass through", () => {
  const tabs = [{ label: "Go", code: "x", lang: "go" }];
  assert.deepEqual(activeSnippetTabs(tabs), tabs);
});

test("copy labels match contract", () => {
  assert.equal(snippetCopyLabel("idle"), "Copy");
  assert.equal(snippetCopyLabel("copied"), "Copied ✓");
  assert.equal(snippetCopyLabel("manual"), "Select + copy manually");
});
