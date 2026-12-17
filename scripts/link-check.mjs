#!/usr/bin/env node
// Zero-dependency internal link checker for the docs webapp.
// Validates the route/redirect graph, the nav and header partition, literal
// internal hrefs with their anchors, and the search/TOC index anchors.
// Exits 1 on any failure.

import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import Module, { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const root = process.cwd();
const srcDir = path.join(root, "src");
const appDir = path.join(srcDir, "app");

const failures = [];
const warnings = [];
const fail = (kind, where, message) => failures.push({ kind, where, message });
const warn = (kind, where, message) => warnings.push({ kind, where, message });

const SKIP_DIRS = new Set(["node_modules", ".next", ".git"]);
const fileCache = new Map();

function read(file) {
  if (!fileCache.has(file)) fileCache.set(file, readFileSync(file, "utf8"));
  return fileCache.get(file);
}

function walk(dir, predicate, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, predicate, out);
    else if (predicate(full)) out.push(full);
  }
  return out;
}

const rel = (file) => path.relative(root, file).split(path.sep).join("/");

function routeForPage(file) {
  const relPath = path
    .relative(appDir, file)
    .split(path.sep)
    .join("/")
    .replace(/\/?page\.tsx$/, "");
  return relPath ? `/${relPath}` : "/";
}

// Mirrors slugifySectionTitle in src/lib/docs-ui.ts.
function slugify(title) {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Mirrors normalizeDocPathname in src/lib/docs-ui.ts.
function normalizePath(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const hashIdx = trimmed.indexOf("#");
  const queryIdx = trimmed.indexOf("?");
  const cut =
    hashIdx === -1
      ? queryIdx
      : queryIdx === -1
        ? hashIdx
        : Math.min(hashIdx, queryIdx);
  const base = cut === -1 ? trimmed : trimmed.slice(0, cut);
  if (!base) return "";
  const stripped = base.replace(/\/+$/, "");
  return stripped === "" ? "/" : stripped;
}

// Section id (explicit id or slugified title) plus every explicit page id.
function collectIds(source) {
  const ids = new Set();
  for (const match of source.matchAll(/<Section\b[^>]*>/g)) {
    const tag = match[0];
    const title = tag.match(/title="([^"]+)"/);
    if (!title) continue;
    const explicit = tag.match(/\bid="([^"]+)"/);
    ids.add(explicit ? explicit[1] : slugify(title[1]));
  }
  for (const match of source.matchAll(/\bid="([^"]+)"/g)) ids.add(match[1]);
  return ids;
}

function parseRedirects(source) {
  const body = source.slice(source.indexOf("return ["), source.indexOf("];"));
  return body
    .split("},")
    .map((block) => {
      const sourceMatch = block.match(/source:\s*"([^"]+)"/);
      if (!sourceMatch) return null;
      const destination = block.match(/destination:\s*"([^"]+)"/);
      const permanent = block.match(/permanent:\s*(true|false)/);
      return {
        source: sourceMatch[1],
        destination: destination ? destination[1] : null,
        permanent: permanent ? permanent[1] === "true" : null,
      };
    })
    .filter(Boolean);
}

function loadIndexModules(tmpDir) {
  const outDir = path.join(tmpDir, "out");
  const tsc = path.join(root, "node_modules", "typescript", "bin", "tsc");
  const files = [
    "nav.ts",
    "search-index.ts",
    "toc-index.ts",
    "lib/docs-ui.ts",
  ].map((name) => path.join(srcDir, name));
  const tsconfig = {
    compilerOptions: {
      rootDir: srcDir,
      outDir,
      baseUrl: root,
      paths: { "@/*": ["src/*"] },
      module: "commonjs",
      target: "es2022",
      strict: true,
      skipLibCheck: true,
      esModuleInterop: true,
    },
    files,
  };
  const tsconfigPath = path.join(tmpDir, "tsconfig.json");
  writeFileSync(tsconfigPath, JSON.stringify(tsconfig));
  execFileSync(process.execPath, [tsc, "-p", tsconfigPath], {
    stdio: "inherit",
  });

  const require = createRequire(import.meta.url);
  const resolveFilename = Module._resolveFilename;
  Module._resolveFilename = function (request, ...rest) {
    const mapped = request.startsWith("@/")
      ? path.join(outDir, request.slice(2))
      : request;
    return resolveFilename.call(this, mapped, ...rest);
  };
  try {
    return {
      nav: require(path.join(outDir, "nav.js")),
      search: require(path.join(outDir, "search-index.js")),
      toc: require(path.join(outDir, "toc-index.js")),
    };
  } finally {
    Module._resolveFilename = resolveFilename;
  }
}

const matchesPrefix = (prefix, target) =>
  target === prefix || target.startsWith(`${prefix}/`);

function checkRedirects(redirects, routeSet) {
  const sources = new Set(redirects.map((r) => r.source));
  const seen = new Set();
  for (const redirect of redirects) {
    const where = `next.config.ts: ${redirect.source}`;
    if (seen.has(redirect.source)) fail("redirect", where, "duplicate source");
    seen.add(redirect.source);
    if (routeSet.has(redirect.source)) {
      fail("redirect", where, "source is also a route (shadowed page)");
    }
    if (redirect.permanent !== true) {
      fail("redirect", where, "missing permanent: true");
    }
    if (
      redirect.destination &&
      !routeSet.has(redirect.destination) &&
      !sources.has(redirect.destination)
    ) {
      fail(
        "redirect",
        where,
        `destination ${redirect.destination} is neither a route nor a redirect source`,
      );
    }
  }
  return sources;
}

function checkOrphans(routeSet, navSet, redirectSources, redirectingPages) {
  for (const route of routeSet) {
    if (navSet.has(route)) continue;
    if (redirectSources.has(route)) continue;
    if (redirectingPages.has(route)) continue;
    fail(
      "route",
      route,
      "orphan: not in NAV_SECTIONS, not a redirect source, no redirect()",
    );
  }
}

function checkNav(navRoutes, headerQuickLinks, routeSet, redirectSources) {
  const navSet = new Set(navRoutes);
  if (navSet.size !== navRoutes.length) {
    for (const href of navRoutes) {
      if (navRoutes.indexOf(href) !== navRoutes.lastIndexOf(href)) {
        fail("nav", href, "duplicate href");
      }
    }
  }
  for (const href of navRoutes) {
    if (!routeSet.has(href)) fail("nav", href, "href is not a route");
    if (redirectSources.has(href)) {
      fail("nav", href, "href points at a redirect source");
    }
  }

  for (const href of navRoutes) {
    const groups = headerQuickLinks.filter((group) =>
      group.prefixes.some((prefix) => matchesPrefix(prefix, href)),
    );
    if (groups.length !== 1) {
      fail("header", href, `matches ${groups.length} header groups`);
    }
  }
  for (const group of headerQuickLinks) {
    if (!group.prefixes.some((prefix) => matchesPrefix(prefix, group.href))) {
      fail("header", group.href, `${group.label} href matches none of its prefixes`);
    }
  }

  const indexByHref = new Map(navRoutes.map((href, index) => [href, index]));
  for (const href of navRoutes) {
    const children = navRoutes.filter(
      (other) => other !== href && other.startsWith(`${href}/`),
    );
    if (children.length === 0) continue;
    const indices = [
      indexByHref.get(href),
      ...children.map((child) => indexByHref.get(child)),
    ].sort((a, b) => a - b);
    for (let i = 1; i < indices.length; i++) {
      if (indices[i] === indices[i - 1] + 1) continue;
      const before = navRoutes[indices[i - 1]];
      const after = navRoutes[indices[i]];
      fail("nav", href, `family is not contiguous between ${before} and ${after}`);
    }
  }
  return navSet;
}

function collectLiteralLinks(codeFiles, routeByFile) {
  const patterns = [
    /\bhref="([^"]*)"/g,
    /\bhref:\s*"([^"]*)"/g,
    /\bredirect\("([^"]*)"\)/g,
  ];
  const links = [];
  for (const file of codeFiles) {
    const source = read(file);
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      for (const match of source.matchAll(pattern)) {
        const raw = match[1];
        if (!raw) continue;
        const samePage = raw.startsWith("#");
        if (!samePage && !raw.startsWith("/")) continue;
        const hashIdx = raw.indexOf("#");
        links.push({
          file,
          raw,
          samePage,
          hash: hashIdx === -1 ? "" : raw.slice(hashIdx + 1),
          route: routeByFile.get(file),
        });
      }
    }
  }
  return links;
}

function checkLinks(links, routeSet, redirectSources, idsByRoute) {
  let anchors = 0;
  for (const link of links) {
    const where = `${rel(link.file)}: ${link.raw}`;
    const target = link.samePage ? link.route : normalizePath(link.raw);
    if (!link.samePage && !routeSet.has(target) && !redirectSources.has(target)) {
      fail("link", where, "target is neither a route nor a redirect source");
      continue;
    }
    if (!link.hash) continue;
    if (!target) continue;
    if (!routeSet.has(target)) {
      if (redirectSources.has(target)) {
        warn("anchor", where, "anchor on a redirect target is not checked");
      }
      continue;
    }
    const ids = idsByRoute.get(target);
    if (!ids || !ids.has(link.hash)) {
      fail("anchor", where, `#${link.hash} is not an id on ${target}`);
      continue;
    }
    anchors++;
  }
  return anchors;
}

function checkIndexes(searchIndex, quickSuggestions, tocByRoute, routeSet, idsByRoute) {
  let anchors = 0;
  const searchHrefs = new Set();
  for (const entry of searchIndex) {
    const [route, hash] = entry.href.split("#");
    if (!routeSet.has(route)) {
      fail("search", entry.href, "href is not a route");
      continue;
    }
    searchHrefs.add(entry.href);
    if (!hash) continue;
    const ids = idsByRoute.get(route);
    if (!ids || !ids.has(hash)) {
      fail("search", entry.href, `#${hash} is not an id on ${route}`);
      continue;
    }
    anchors++;
  }

  for (const [route, headings] of Object.entries(tocByRoute)) {
    if (!routeSet.has(route)) {
      fail("toc", route, "key is not a route");
      continue;
    }
    const ids = idsByRoute.get(route) ?? new Set();
    const seen = new Set();
    for (const heading of headings) {
      const where = `${route}#${heading.id}`;
      if (seen.has(heading.id)) fail("toc", where, "duplicate heading id");
      seen.add(heading.id);
      if (!ids.has(heading.id)) {
        fail("toc", where, "heading id is not on the page");
        continue;
      }
      anchors++;
    }
  }

  if (quickSuggestions.length === 0) {
    fail("search", "QUICK_SUGGESTIONS", "is empty");
  }
  for (const suggestion of quickSuggestions) {
    if (!searchHrefs.has(suggestion.href)) {
      fail("search", suggestion.href, "quick suggestion is not in SEARCH_INDEX");
    }
  }
  return anchors;
}

const tmpDir = mkdtempSync(path.join(tmpdir(), "link-check-"));
let exitCode = 1;

try {
  const pageFiles = walk(appDir, (file) => file.endsWith("page.tsx"));
  const routes = new Map();
  for (const file of pageFiles) routes.set(routeForPage(file), file);
  const routeSet = new Set(routes.keys());

  const idsByRoute = new Map();
  const routeByFile = new Map();
  const redirectingPages = new Set();
  for (const [route, file] of routes) {
    const source = read(file);
    idsByRoute.set(route, collectIds(source));
    routeByFile.set(file, route);
    if (/redirect\(/.test(source)) redirectingPages.add(route);
  }

  const redirects = parseRedirects(read(path.join(root, "next.config.ts")));
  const redirectSources = checkRedirects(redirects, routeSet);

  const { nav, search, toc } = loadIndexModules(tmpDir);

  const navRoutes = nav.NAV_SECTIONS.flatMap((section) =>
    section.links.map((link) => link.href),
  );
  const navSet = checkNav(
    navRoutes,
    nav.HEADER_QUICK_LINKS,
    routeSet,
    redirectSources,
  );
  checkOrphans(routeSet, navSet, redirectSources, redirectingPages);

  const codeFiles = walk(
    srcDir,
    (file) => /\.(ts|tsx)$/.test(file) && !file.endsWith(".test.ts"),
  );
  const links = collectLiteralLinks(codeFiles, routeByFile);
  const linkAnchors = checkLinks(links, routeSet, redirectSources, idsByRoute);
  const indexAnchors = checkIndexes(
    search.SEARCH_INDEX,
    search.QUICK_SUGGESTIONS,
    toc.TOC_BY_ROUTE,
    routeSet,
    idsByRoute,
  );

  for (const item of warnings) {
    console.log(`WARN ${item.kind} ${item.where}: ${item.message}`);
  }
  for (const item of failures) {
    console.log(`FAIL ${item.kind} ${item.where}: ${item.message}`);
  }
  console.log(
    `link-check: ${routeSet.size} routes, ${links.length} links, ${
      linkAnchors + indexAnchors
    } anchors, ${failures.length} failures`,
  );
  exitCode = failures.length === 0 ? 0 : 1;
} finally {
  rmSync(tmpDir, { recursive: true, force: true });
}

process.exit(exitCode);
