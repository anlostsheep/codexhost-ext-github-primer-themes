#!/usr/bin/env node
/**
 * Validate the github-primer-themes extension against codexhost manifestVersion: 2 rules,
 * run syntax & runtime smoke tests, and package dist/github-primer-themes-<version>.zip
 * with manifest.json at the ZIP root.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// Exact limits from packages/shared-contracts/src/desktop-extensions.ts
const LIMITS = {
  manifest: 128 * 1024,
  script: 2 * 1024 * 1024,
  style: 256 * 1024,
  icon: 128 * 1024,
  screenshot: 512 * 1024,
  screenshotsTotal: 2 * 1024 * 1024,
  zip: 64 * 1024 * 1024,
};

const VALID_CATEGORIES = new Set([
  "appearance",
  "interface",
  "workflow",
  "analytics",
  "integrations",
  "tools",
]);
const VALID_SLOTS = new Set([
  "sidebar.thread-layout",
  "sidebar.thread-badge",
  "appearance.theme",
]);
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const FORBIDDEN_PATTERNS = [
  ["eval()", /\beval\s*\(/u],
  ["new Function", /\bnew\s+Function\b/u],
  ["child_process", /\bchild_process\b/u],
];

const PACKAGE_FILES = [
  "manifest.json",
  "shared/primer-themes.mjs",
  "page/index.mjs",
  "page/style.css",
  "widget/index.mjs",
  "widget/style.css",
  "desktop/index.js",
  "desktop/style.css",
  "web/index.mjs",
  "web/style.css",
  "assets/icon.png",
  "assets/preview-dark.png",
  "assets/preview-light.png",
  "assets/preview-widget.png",
];

function checkSize(relPath, maxBytes) {
  const full = path.join(ROOT, relPath);
  const size = statSync(full).size;
  assert.ok(size > 0, `${relPath} must not be empty`);
  assert.ok(size <= maxBytes, `${relPath} (${size} B) exceeds limit (${maxBytes} B)`);
  return size;
}

function checkPng(relPath, maxBytes) {
  const size = checkSize(relPath, maxBytes);
  const buf = readFileSync(path.join(ROOT, relPath));
  assert.ok(buf.subarray(0, 8).equals(PNG_MAGIC), `${relPath} does not have valid PNG signature`);
  return size;
}

function checkSecurity(relPath) {
  const src = readFileSync(path.join(ROOT, relPath), "utf8");
  for (const [label, regex] of FORBIDDEN_PATTERNS) {
    assert.ok(!regex.test(src), `Forbidden pattern ${label} found in ${relPath}`);
  }
}

async function validateManifestAndAssets() {
  checkSize("manifest.json", LIMITS.manifest);
  const manifest = JSON.parse(readFileSync(path.join(ROOT, "manifest.json"), "utf8"));

  assert.equal(manifest.manifestVersion, 2, "manifestVersion must be 2");
  assert.match(
    manifest.id,
    /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/u,
    "Invalid manifest id format",
  );
  assert.ok(manifest.name?.en?.trim() && manifest.name?.["zh-CN"]?.trim(), "Bilingual name required");
  assert.ok(
    manifest.description?.en?.trim() && manifest.description?.["zh-CN"]?.trim(),
    "Bilingual description required",
  );
  assert.ok(
    manifest.details?.en?.trim() && manifest.details?.["zh-CN"]?.trim(),
    "Bilingual details required",
  );
  assert.ok(Array.isArray(manifest.categories) && manifest.categories.length > 0);
  for (const cat of manifest.categories) {
    assert.ok(VALID_CATEGORIES.has(cat), `Invalid category: ${cat}`);
  }
  for (const slot of manifest.slots ?? []) {
    assert.ok(VALID_SLOTS.has(slot), `Invalid slot: ${slot}`);
  }

  // Validate settingsSchema keys & defaults
  const seenKeys = new Set();
  for (const field of manifest.settingsSchema ?? []) {
    assert.match(field.key, /^[A-Za-z_][A-Za-z0-9_]*$/u, `Invalid setting key: ${field.key}`);
    assert.ok(!seenKeys.has(field.key), `Duplicate setting key: ${field.key}`);
    seenKeys.add(field.key);
    assert.ok(field.label?.en && field.label?.["zh-CN"], `Bilingual label required for ${field.key}`);
    if (field.type === "select") {
      const vals = new Set(field.options.map((o) => o.value));
      assert.equal(vals.size, field.options.length, `Duplicate options in ${field.key}`);
      if (field.default !== undefined) {
        assert.ok(vals.has(field.default), `Invalid default for ${field.key}`);
      }
    }
  }

  // Check declared entries & sizes
  for (const entryFile of [
    manifest.page?.entry,
    manifest.widget?.entry,
    manifest.desktop?.script,
    manifest.web?.entry,
    "shared/primer-themes.mjs",
  ].filter(Boolean)) {
    checkSize(entryFile, LIMITS.script);
    checkSecurity(entryFile);
  }
  for (const styleFile of [
    manifest.page?.style,
    manifest.widget?.style,
    manifest.desktop?.style,
    manifest.web?.style,
  ].filter(Boolean)) {
    checkSize(styleFile, LIMITS.style);
  }

  // Check images
  if (manifest.icon) checkPng(manifest.icon, LIMITS.icon);
  let totalScreenshots = 0;
  assert.ok((manifest.screenshots ?? []).length <= 4, "At most 4 screenshots allowed");
  for (const shot of manifest.screenshots ?? []) {
    totalScreenshots += checkPng(shot, LIMITS.screenshot);
  }
  assert.ok(totalScreenshots <= LIMITS.screenshotsTotal, "Total screenshot size exceeds 2 MiB");

  return manifest;
}

async function runRuntimeSmokeTests() {
  // 0. Static CSS coverage assertions for codex-host v0.65+
  const webCss = readFileSync(path.join(ROOT, "web/style.css"), "utf8");
  const desktopCss = readFileSync(path.join(ROOT, "desktop/style.css"), "utf8");
  const requiredInlineImportant = [
    "--dsw-alias-brand-primary",
    "--dsw-alias-brand-primary-new-colorprimary-new-color",
    "--dsw-alias-button-primary-fill",
    "--dsw-alias-button-primary-hover",
    "--dsw-alias-button-tinted-label",
    "--dsw-alias-label-primary-foreground",
    "--dsw-alias-state-business-primary",
    "--dsw-alias-state-business-tertiary",
    "--dsw-alias-link",
    "--dsw-alias-button-info-fill",
    "--dsw-alias-button-info-hover",
    "--dsw-specific-bubble",
    "--dsw-specific-bubble-highlight",
    "--dsw-specific-bubble-text",
  ];
  for (const token of requiredInlineImportant) {
    assert.match(
      webCss,
      new RegExp(`${token}:[^;]+!important;`),
      `web/style.css must override inline ThemePresenter token ${token} with !important`,
    );
  }
  assert.ok(
    webCss.includes(':not([data-codexhost-shell]):not([data-tauri-shell])'),
    "web/style.css must match codex-host v0.65+ double-negation macOS selector",
  );
  for (const hook of [
    "gh-layout-dashboard",
    'body:not([data-codexhost-wallpaper])',
    '[data-git-layout]',
    '[data-roles-page]',
    '[data-group-editor-host]',
    '[data-json-block]',
    '[data-plan-preview]',
    '[data-sidebar-right-panel]',
    '[data-quota-orb="dock"]',
    '[data-floating-summary-island]',
    '[data-preview-floating-chat]',
    '[data-draft-worktree-dock] [role="radiogroup"]',
    '[data-draft-worktree-dock] [role="radio"][aria-checked="true"]',
    '[data-draft-worktree-dock] [data-worktree-base-trigger]',
    '[data-draft-worktree-dock] [data-worktree-branch-trigger]',
  ]) {
    assert.ok(webCss.includes(hook), `web/style.css missing v0.65+ surface hook: ${hook}`);
  }
  assert.ok(
    !/\[data-draft-worktree-dock\]\s*\{/.test(webCss),
    "web/style.css must not apply an outer box/border directly to [data-draft-worktree-dock]",
  );
  assert.ok(desktopCss.includes("gh-layout-dashboard"), "desktop/style.css must support dashboard layout");
  assert.ok(
    desktopCss.includes("--color-background-sidebar"),
    "desktop/style.css must define v0.65+ --color-background-sidebar",
  );

  // Shared mock CSSStyleSheet & MutationObserver for Desktop & Web Shadow DOM sync tests
  class FakeCSSStyleSheet {
    constructor() {
      this.cssText = "";
    }
    replaceSync(text) {
      this.cssText = String(text);
    }
  }
  const observers = [];
  class FakeMutationObserver {
    constructor(cb) {
      this.cb = cb;
      this.target = null;
      this.disconnected = false;
      observers.push(this);
    }
    observe(target) {
      this.target = target;
    }
    disconnect() {
      this.disconnected = true;
    }
    trigger(records) {
      if (!this.disconnected) this.cb(records);
    }
  }

  const prevDoc = globalThis.document;
  const prevMO = globalThis.MutationObserver;
  const prevSheet = globalThis.CSSStyleSheet;
  globalThis.MutationObserver = FakeMutationObserver;
  globalThis.CSSStyleSheet = FakeCSSStyleSheet;

  // 1. Validate desktop/index.js identically to codexhost renderer-desktop-extensions.ts
  const desktopSrc = readFileSync(path.join(ROOT, "desktop/index.js"), "utf8");
  const factory = `(function (define) { "use strict";\n${desktopSrc}\n})`;
  new vm.Script(`({defineScript: ${factory}})`, {
    filename: "codexhost-extension://github-primer-themes/desktop.js",
  });

  // 2. Test desktop/index.js execution with mock Desktop API + recursive nested Shadow DOMs
  const markedDesktop = new Set();
  const desktopBaseSheet = new FakeCSSStyleSheet();
  const nestedDesktopSurfaceShadow = {
    adoptedStyleSheets: [],
    querySelector: (sel) => (sel.includes("[data-plugins-section]") ? {} : null),
    querySelectorAll: () => [],
  };
  const nestedDesktopSurfaceHost = {
    nodeType: 1,
    isConnected: true,
    childElementCount: 0,
    hasAttribute: () => false,
    shadowRoot: nestedDesktopSurfaceShadow,
  };
  const desktopSettingsShadow = {
    adoptedStyleSheets: [desktopBaseSheet],
    querySelector: (sel) => (sel.includes(".settings-page") ? {} : null),
    querySelectorAll: () => [nestedDesktopSurfaceHost],
  };
  const desktopSettingsHost = {
    nodeType: 1,
    isConnected: true,
    childElementCount: 0,
    hasAttribute: (attr) => attr === "data-codexhost-settings-shell",
    shadowRoot: desktopSettingsShadow,
  };
  const desktopStarShadow = {
    adoptedStyleSheets: [],
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  const desktopStarHost = {
    nodeType: 1,
    isConnected: true,
    childElementCount: 0,
    hasAttribute: (attr) => attr === "data-codexhost-github-star-sidebar",
    shadowRoot: desktopStarShadow,
  };
  const fakeHtml = {
    getAttribute: () => "dark",
    classList: { contains: () => false },
  };
  globalThis.document = {
    documentElement: fakeHtml,
    body: {
      nodeType: 1,
      childElementCount: 2,
      querySelectorAll: () => [desktopSettingsHost, desktopStarHost],
    },
    defaultView: { CSSStyleSheet: FakeCSSStyleSheet },
  };
  let capturedDef = null;
  vm.runInThisContext(factory)((def) => {
    capturedDef = def;
  });
  assert.equal(typeof capturedDef?.activate, "function", "desktop/index.js must call define({ activate })");
  const desktopAc = new AbortController();
  let desktopStorageCb = null;
  const desktopDispose = capturedDef.activate({
    signal: desktopAc.signal,
    dom: {
      mark(_el, name) {
        assert.match(name, /^[a-z][a-z0-9-]{0,31}$/u, `Invalid desktop marker: ${name}`);
        markedDesktop.add(name);
      },
      unmark(_el, name) {
        markedDesktop.delete(name);
      },
    },
    storage: {
      async get() {
        return {
          themeMode: "single",
          singleTheme: "light_tritanopia",
          surfaceLayout: "standard",
          increaseContrast: true,
        };
      },
      onChange(cb) {
        desktopStorageCb = cb;
        return () => {};
      },
    },
    track() {},
  });
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(markedDesktop.has("gh-active"), "Desktop must mark gh-active");
  assert.ok(markedDesktop.has("gh-light-trit-hc"), "Desktop must mark gh-light-trit-hc");
  assert.ok(markedDesktop.has("gh-scheme-light"), "Desktop must mark gh-scheme-light");
  assert.ok(markedDesktop.has("gh-layout-standard"), "Desktop must mark gh-layout-standard");
  assert.equal(
    desktopSettingsShadow.adoptedStyleSheets.length,
    2,
    "Desktop must inject settings stylesheet into Settings ShadowRoot",
  );
  assert.equal(
    nestedDesktopSurfaceShadow.adoptedStyleSheets.length,
    1,
    "Desktop must recursively theme nested desktop-surfaces ShadowRoot inside Settings shell",
  );
  assert.ok(
    nestedDesktopSurfaceShadow.adoptedStyleSheets[0].cssText.includes("--dsw-alias-bg-base"),
    "Nested desktop-surfaces sheet must override --dsw-* tokens",
  );
  assert.equal(
    desktopStarShadow.adoptedStyleSheets.length,
    1,
    "Desktop must theme auxiliary chrome ShadowRoot (github-star-sidebar)",
  );
  desktopStorageCb({
    themeMode: "single",
    singleTheme: "dark_dimmed",
    surfaceLayout: "dashboard",
    increaseContrast: false,
  });
  assert.ok(markedDesktop.has("gh-soft-dark"), "Desktop must switch live to gh-soft-dark");
  assert.ok(markedDesktop.has("gh-layout-dashboard"), "Desktop must switch live to gh-layout-dashboard");
  assert.ok(!markedDesktop.has("gh-layout-standard"), "Desktop must unmark gh-layout-standard");
  assert.ok(!markedDesktop.has("gh-light-trit-hc"), "Desktop must unmark previous theme");
  desktopDispose?.();
  assert.deepEqual(
    desktopSettingsShadow.adoptedStyleSheets,
    [desktopBaseSheet],
    "Desktop cleanup must remove extension sheet from Settings ShadowRoot",
  );
  assert.equal(
    nestedDesktopSurfaceShadow.adoptedStyleSheets.length,
    0,
    "Desktop cleanup must remove extension sheet from nested desktopSurface ShadowRoot",
  );
  assert.equal(
    desktopStarShadow.adoptedStyleSheets.length,
    0,
    "Desktop cleanup must remove extension sheet from auxChrome ShadowRoot",
  );

  // 3. Test shared/primer-themes.mjs & web/index.mjs
  const shared = await import(pathToFileURL(path.join(ROOT, "shared/primer-themes.mjs")).href);
  assert.equal(shared.LIGHT_BASE_THEMES.length, 3, "Must have 3 light themes");
  assert.equal(shared.DARK_BASE_THEMES.length, 4, "Must have 4 dark themes (including Soft dark)");
  assert.equal(Object.keys(shared.THEME_VARIANTS).length, 14, "Must have 14 official Primer variants");
  assert.equal(shared.DEFAULT_SETTINGS.surfaceLayout, "standard", "Default surfaceLayout must be standard");

  const webMod = await import(pathToFileURL(path.join(ROOT, "web/index.mjs")).href);
  assert.equal(typeof webMod.activate, "function", "web/index.mjs must export activate");
  const markedWeb = new Set();
  const htmlStyleProps = new Map();

  const baseHostSheet = new FakeCSSStyleSheet();
  baseHostSheet.replaceSync(":host { --settings-panel: light-dark(#fff, #232323); }");
  const settingsShadow = {
    adoptedStyleSheets: [baseHostSheet],
    querySelector: (sel) => (sel.includes(".settings-page") ? { className: "settings-page" } : null),
    querySelectorAll: () => [],
  };
  const settingsHost = {
    nodeType: 1,
    isConnected: true,
    childElementCount: 0,
    hasAttribute: () => false,
    shadowRoot: settingsShadow,
  };
  const unrelatedShadow = {
    adoptedStyleSheets: [],
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  const unrelatedHost = {
    nodeType: 1,
    isConnected: true,
    childElementCount: 0,
    hasAttribute: () => false,
    shadowRoot: unrelatedShadow,
  };
  const fakeBody = {
    nodeType: 1,
    childElementCount: 2,
    hasAttribute: () => true,
    querySelectorAll: () => [settingsHost, unrelatedHost],
  };

  observers.length = 0;
  globalThis.document = {
    documentElement: {
      getAttribute: () => null,
      style: {
        setProperty: (k, v) => htmlStyleProps.set(k, v),
        removeProperty: (k) => htmlStyleProps.delete(k),
      },
    },
    body: fakeBody,
    defaultView: { CSSStyleSheet: FakeCSSStyleSheet },
  };
  const webAc = new AbortController();
  let webStorageCb = null;
  const webDispose = await webMod.activate({
    signal: webAc.signal,
    dom: {
      mark(_el, name) {
        assert.match(name, /^[a-z0-9][a-z0-9-]{0,63}$/u, `Invalid web marker: ${name}`);
        markedWeb.add(name);
      },
      unmark(_el, name) {
        markedWeb.delete(name);
      },
    },
    storage: {
      async get() {
        return {
          themeMode: "auto",
          lightTheme: "light_colorblind",
          darkTheme: "dark_colorblind",
          surfaceLayout: "standard",
          increaseContrast: false,
        };
      },
      onChange(cb) {
        webStorageCb = cb;
        return () => {};
      },
    },
    track() {},
  });
  assert.ok(markedWeb.has("gh-active"), "Web must mark gh-active");
  assert.ok(markedWeb.has("gh-dark-cb"), "Web auto dark mode must resolve to dark_colorblind");
  assert.ok(markedWeb.has("gh-layout-standard"), "Web must mark gh-layout-standard");
  assert.ok(htmlStyleProps.has("--gh-theme-rev"), "Web must nudge --gh-theme-rev for SandboxedHtmlFrame sync");
  assert.equal(settingsShadow.adoptedStyleSheets.length, 2, "Web must append Primer stylesheet to settings ShadowRoot");
  const webSheetCss = settingsShadow.adoptedStyleSheets[1].cssText;
  assert.ok(webSheetCss.includes("color-scheme: dark !important"), "Settings ShadowRoot sheet must enforce dark color-scheme");
  assert.ok(webSheetCss.includes("--usage-card-bg"), "Settings ShadowRoot sheet must cover Usage Statistics tokens");
  assert.ok(webSheetCss.includes("--ab-panel-bg"), "Settings ShadowRoot sheet must cover About page tokens");
  assert.ok(webSheetCss.includes("--sp-panel-bg"), "Settings ShadowRoot sheet must cover Sponsor page tokens");
  assert.ok(webSheetCss.includes("--settings-tinted-label"), "Settings ShadowRoot sheet must cover v0.65+ tinted button tokens");
  assert.equal(unrelatedShadow.adoptedStyleSheets.length, 0, "Unrelated ShadowRoot must stay untouched");

  // Simulate switching theme to Light + Dashboard layout
  webStorageCb({ themeMode: "single", singleTheme: "light", surfaceLayout: "dashboard", increaseContrast: false });
  assert.ok(markedWeb.has("gh-layout-dashboard"), "Web must switch live to gh-layout-dashboard");
  assert.ok(
    settingsShadow.adoptedStyleSheets[1].cssText.includes("color-scheme: light !important"),
    "Settings ShadowRoot sheet must update to light color-scheme on theme switch",
  );

  // Simulate switching Settings tab (web-settings-entry resets adoptedStyleSheets + replaceChildren)
  settingsShadow.adoptedStyleSheets = [baseHostSheet];
  const shadowObs = observers.find((o) => o.target === settingsShadow);
  assert.ok(shadowObs, "Must observe settings ShadowRoot for tab switch resets");
  shadowObs.trigger([{ addedNodes: [], removedNodes: [] }]);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(
    settingsShadow.adoptedStyleSheets.length,
    2,
    "Settings ShadowRoot sheet must re-attach automatically after tab switch reset",
  );

  webDispose?.();
  assert.equal(markedWeb.size, 0, "Web cleanup must remove all markers");
  assert.ok(!htmlStyleProps.has("--gh-theme-rev"), "Web cleanup must remove --gh-theme-rev");
  assert.deepEqual(
    settingsShadow.adoptedStyleSheets,
    [baseHostSheet],
    "Web cleanup must remove extension stylesheet while keeping host stylesheet",
  );
  globalThis.MutationObserver = prevMO;
  globalThis.CSSStyleSheet = prevSheet;

  // 4. Verify page/index.mjs and widget/index.mjs export mount(root, api) + widget outside-click close
  const pageMod = await import(pathToFileURL(path.join(ROOT, "page/index.mjs")).href);
  const widgetMod = await import(pathToFileURL(path.join(ROOT, "widget/index.mjs")).href);
  assert.equal(typeof pageMod.mount, "function", "page/index.mjs must export mount");
  assert.equal(typeof widgetMod.mount, "function", "widget/index.mjs must export mount");

  // Minimal DOM mock to verify widget popover stays open on inside click and closes on outside pointerdown
  const docListeners = new Map();
  const makeMockEl = (tag) => {
    const listeners = new Map();
    const attrs = new Map();
    const children = [];
    const node = {
      tagName: tag.toUpperCase(),
      className: "",
      textContent: "",
      hidden: false,
      dataset: {},
      style: {},
      offsetWidth: 44,
      offsetHeight: 32,
      children,
      append(...items) {
        children.push(...items);
      },
      replaceChildren(...items) {
        children.length = 0;
        children.push(...items);
      },
      setAttribute(k, v) {
        attrs.set(k, String(v));
      },
      getAttribute(k) {
        return attrs.get(k) ?? null;
      },
      removeAttribute(k) {
        attrs.delete(k);
      },
      getBoundingClientRect: () => ({ left: 960, right: 1004, top: 280, bottom: 312, width: 44, height: 32 }),
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        listeners.get(type)?.delete(fn);
      },
      dispatch(type, evt = {}) {
        for (const fn of listeners.get(type) ?? []) fn(evt);
      },
      contains(target) {
        if (target === node) return true;
        return children.some((c) => typeof c?.contains === "function" && c.contains(target));
      },
    };
    return node;
  };
  const mockWidgetDoc = {
    defaultView: {
      innerWidth: 1024,
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {},
    },
    activeElement: null,
    createElement: (tag) => makeMockEl(tag),
    createElementNS: (_ns, tag) => makeMockEl(tag),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
  };
  const widgetRoot = makeMockEl("div");
  widgetRoot.ownerDocument = mockWidgetDoc;
  const widgetAc = new AbortController();
  const widgetDispose = await widgetMod.mount(widgetRoot, {
    id: "github-primer-themes",
    apiVersion: 1,
    hostTarget: "web",
    locale: "zh-CN",
    onLocaleChange: () => () => {},
    colorScheme: "dark",
    onColorSchemeChange: () => () => {},
    signal: widgetAc.signal,
    storage: {
      async get() {
        return { showWidget: true, singleTheme: "dark_dimmed", surfaceLayout: "standard" };
      },
      async set(v) {
        return v;
      },
      onChange: () => () => {},
    },
  });
  const overlay = widgetRoot.children[0];
  const capsule = overlay.children[0];
  assert.equal(overlay.children.length, 1, "Widget starts collapsed (capsule only)");
  capsule.dispatch("click");
  assert.equal(overlay.children.length, 2, "Clicking capsule opens popover panel");
  const panel = overlay.children[1];
  const fireDocPointerDown = (evt) => {
    for (const fn of docListeners.get("pointerdown") ?? []) fn(evt);
  };
  // Click inside panel (Shadow DOM retargets event.target to host, composedPath includes panel)
  fireDocPointerDown({ target: widgetRoot, composedPath: () => [panel, overlay, widgetRoot] });
  assert.equal(overlay.children.length, 2, "Pointerdown inside panel must keep popover open");
  // Click on capsule while open (composedPath includes capsule; click handler handles toggle)
  fireDocPointerDown({ target: widgetRoot, composedPath: () => [overlay.children[0], overlay, widgetRoot] });
  assert.equal(overlay.children.length, 2, "Pointerdown on capsule must not prematurely close before click");
  // Click outside both panel & capsule
  const outsideNode = makeMockEl("div");
  fireDocPointerDown({ target: outsideNode, composedPath: () => [outsideNode, mockWidgetDoc] });
  assert.equal(overlay.children.length, 1, "Pointerdown outside panel and capsule must close popover");
  widgetDispose?.();
  assert.equal(docListeners.get("pointerdown")?.size ?? 0, 0, "Widget cleanup must remove pointerdown listener");

  globalThis.document = prevDoc;
}

function buildZip(manifest) {
  const distDir = path.join(ROOT, "dist");
  mkdirSync(distDir, { recursive: true });
  const zipName = `${manifest.id}-${manifest.version}.zip`;
  const zipPath = path.join(distDir, zipName);
  rmSync(zipPath, { force: true });

  execFileSync("zip", ["-q", "-X", zipPath, ...PACKAGE_FILES], { cwd: ROOT });

  const zipBytes = readFileSync(zipPath);
  assert.ok(zipBytes.length <= LIMITS.zip, "ZIP exceeds 64 MiB limit");
  const sha256 = createHash("sha256").update(zipBytes).digest("hex");

  // Verify manifest.json is at ZIP root
  const listing = execFileSync("unzip", ["-Z1", zipPath], { encoding: "utf8" })
    .trim()
    .split("\n");
  assert.ok(listing.includes("manifest.json"), "manifest.json must be at ZIP root");
  assert.equal(listing.length, PACKAGE_FILES.length, "ZIP entry count must match runtime file list");

  return { zipPath, size: zipBytes.length, sha256, entries: listing };
}

const manifest = await validateManifestAndAssets();
await runRuntimeSmokeTests();
const pkg = buildZip(manifest);

console.log("Validation PASSED:");
console.log(`  Extension : ${manifest.id}@${manifest.version} (manifestVersion: ${manifest.manifestVersion})`);
console.log(`  ZIP       : ${path.relative(ROOT, pkg.zipPath)} (${(pkg.size / 1024).toFixed(1)} KiB)`);
console.log(`  SHA-256   : ${pkg.sha256}`);
console.log(`  Files (${pkg.entries.length}): ${pkg.entries.join(", ")}`);
