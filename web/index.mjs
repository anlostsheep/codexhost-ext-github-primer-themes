import {
  ALL_MARKERS,
  resolveEffectiveTheme,
} from "../shared/primer-themes.mjs";

const SHADOW_STYLE_ATTR = "data-cx-ext-github-primer-themes-shadow";

function detectWebColorScheme(doc, win) {
  if (doc.body?.hasAttribute("data-ds-dark-theme")) return "dark";
  if (doc.documentElement?.getAttribute("data-theme") === "dark") return "dark";
  if (doc.documentElement?.getAttribute("data-theme") === "light") return "light";
  try {
    if (win?.matchMedia?.("(prefers-color-scheme: dark)").matches) return "dark";
  } catch {
    // Ignore restricted matchMedia environments.
  }
  return "light";
}

function buildSettingsShadowCss(scheme) {
  const safeScheme = scheme === "light" ? "light" : "dark";
  return `
:host,
:host > * {
  color-scheme: ${safeScheme} !important;
}

:host {
  --settings-bg: var(--gh-canvas-bg, var(--bgColor-default));
  --settings-sidebar: var(--gh-sidebar-bg, var(--bgColor-inset));
  --settings-panel: var(--gh-card-bg, var(--bgColor-muted));
  --settings-card-radius: 6px;
  --settings-card-shadow: 0 0 0 1px var(--borderColor-default);
  --settings-control-fill: var(--control-bgColor-rest);
  --settings-control-shadow: 0 0 0 1px var(--control-borderColor-rest);
  --settings-control-shadow-hover: 0 0 0 1px var(--borderColor-emphasis);
  --settings-subpanel-fill: var(--gh-subpanel-bg, var(--bgColor-inset));
  --settings-surface: var(--bgColor-muted);
  --settings-surface-subtle: var(--bgColor-muted);
  --settings-surface-hover: var(--control-bgColor-hover);
  --settings-inset: var(--bgColor-inset);
  --settings-text: var(--fgColor-default);
  --settings-muted: var(--fgColor-muted);
  --settings-subtle: var(--fgColor-muted);
  --settings-border: var(--borderColor-default);
  --settings-divider: var(--borderColor-muted);
  --settings-hover: var(--control-transparent-bgColor-hover);
  --settings-active: var(--control-transparent-bgColor-active);
  --settings-accent: var(--fgColor-accent);
  --settings-focus: var(--focus-outlineColor);
  --settings-primary: var(--button-primary-bgColor-rest);
  --settings-primary-hover: var(--button-primary-bgColor-hover);
  --settings-primary-text: var(--button-primary-fgColor-rest);
  --settings-tinted-fill: var(--bgColor-accent-muted);
  --settings-tinted-hover: color-mix(in srgb, var(--bgColor-accent-emphasis) 20%, transparent);
  --settings-tinted-label: var(--fgColor-accent);
  --settings-warning: var(--fgColor-attention);
  --settings-warning-bg: var(--bgColor-attention-muted);
  --settings-warning-border: var(--borderColor-attention-muted);
  --settings-danger: var(--fgColor-danger);
  --settings-danger-bg: var(--bgColor-danger-muted);
  --settings-danger-border: var(--borderColor-danger-muted);
  --settings-success: var(--fgColor-success);
  --settings-backdrop: var(--overlay-backdrop-bgColor);
  --settings-modal-border: var(--overlay-borderColor);
  --settings-modal-shadow-ambient: rgba(1, 4, 9, 0.45);
  --settings-modal-shadow-key: rgba(1, 4, 9, 0.25);
  --settings-modal-highlight: transparent;
  --settings-skeleton: var(--bgColor-neutral-muted);
  --announcement-button-bg: var(--button-default-bgColor-rest);
  --announcement-button-hover: var(--button-default-bgColor-hover);
  --announcement-button-border: var(--button-default-borderColor-rest);
  --announcement-shadow: var(--shadow-floating-large);
  --announcement-backdrop: var(--overlay-backdrop-bgColor);
  color: var(--fgColor-default);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Helvetica, Arial, sans-serif;
}

.settings-page__content,
.console-usage {
  --usage-series-1: var(--data-blue-color-emphasis);
  --usage-series-2: var(--data-orange-color-emphasis);
  --usage-series-3: var(--data-green-color-emphasis);
  --usage-series-4: var(--data-yellow-color-emphasis);
  --usage-series-5: var(--data-pink-color-emphasis);
  --usage-series-other: var(--data-gray-color-emphasis);
  --usage-seq: var(--bgColor-accent-emphasis);
  --usage-card-bg: var(--gh-card-bg, var(--bgColor-muted));
  --usage-card-ring: var(--borderColor-default);
  --usage-card-drop-1: transparent;
  --usage-card-drop-2: transparent;
  --usage-card-shadow: 0 0 0 1px var(--borderColor-default);
  --usage-control-ring: var(--control-borderColor-rest);
  --usage-control-ring-hover: var(--borderColor-emphasis);
  --usage-control-drop-1: transparent;
  --usage-control-drop-2: transparent;
  --usage-control-shadow: 0 0 0 1px var(--control-borderColor-rest);
  --usage-control-shadow-hover: 0 0 0 1px var(--borderColor-emphasis);
  --usage-divider: var(--borderColor-muted);
  --usage-wash: var(--bgColor-neutral-muted);
  --usage-track-bg: var(--bgColor-neutral-muted);
  --usage-chip-bg: var(--control-bgColor-rest);
  --usage-chip-bg-hover: var(--control-bgColor-hover);
  --usage-ink: var(--fgColor-default);
  --usage-ink-secondary: var(--fgColor-muted);
  --usage-ink-weak: var(--fgColor-muted);
  --usage-slot-bg: var(--gh-subpanel-bg, var(--bgColor-inset));
  --usage-guide-bg: var(--gh-subpanel-bg, var(--bgColor-inset));
  --usage-grid-line: var(--borderColor-muted);
  --usage-skel-fill: var(--bgColor-neutral-muted);
  --usage-skel-sheen: var(--control-bgColor-hover);
}

.about-page {
  --ab-panel-bg: var(--gh-card-bg, var(--bgColor-muted));
  --ab-panel-shadow: 0 0 0 1px var(--borderColor-default);
  --ab-inset-bg: var(--gh-subpanel-bg, var(--bgColor-inset));
  --ab-inset-ring: var(--borderColor-muted);
  --ab-soft-bg: var(--gh-subpanel-bg, var(--bgColor-inset));
  --ab-soft-hover: var(--control-transparent-bgColor-hover);
  --ab-hairline: var(--borderColor-muted);
  --ab-ink: var(--fgColor-default);
  --ab-muted: var(--fgColor-muted);
  --ab-subtle: var(--fgColor-muted);
  --cp-tier-core: var(--fgColor-attention);
  --cp-tier-active: var(--fgColor-done);
  --cp-tier-regular: var(--fgColor-accent);
  --cp-tier-community: var(--fgColor-muted);
  --cp-pill-bg: var(--bgColor-neutral-muted);
  --cp-pill-hover: var(--control-bgColor-hover);
  --cp-pill-active-bg: var(--bgColor-accent-emphasis);
  --cp-pill-active-text: var(--fgColor-onEmphasis);
  --cp-card-bg: var(--gh-overlay-bg, var(--overlay-bgColor));
  --cp-card-border: var(--overlay-borderColor);
  --cp-card-shadow: var(--shadow-floating-medium);
  --ab-evo-bar-shown: var(--fgColor-muted);
  --ab-evo-bar-milestone: var(--fgColor-accent);
  --ab-evo-bar-hover: var(--fgColor-default);
  --ab-evo-bar-unshown: var(--bgColor-neutral-muted);
  --ab-evo-accent: var(--fgColor-accent);
  --ab-evo-accent-ring: var(--borderColor-accent-muted);
}

.sponsor-page {
  --sp-shell-bg: var(--gh-subpanel-bg, var(--bgColor-inset));
  --sp-shell-ring: var(--borderColor-muted);
  --sp-panel-bg: var(--gh-card-bg, var(--bgColor-muted));
  --sp-panel-elevated-shadow: 0 0 0 1px var(--borderColor-default);
  --sp-inset-bg: var(--gh-subpanel-bg, var(--bgColor-inset));
  --sp-inset-hover: var(--control-transparent-bgColor-hover);
  --sp-hairline: var(--borderColor-muted);
  --sp-ink: var(--fgColor-default);
  --sp-muted: var(--fgColor-muted);
  --sp-wechat: var(--fgColor-success);
  --sp-wechat-soft: var(--bgColor-success-muted);
  --sp-amber: var(--fgColor-attention);
  --sp-amber-soft: var(--bgColor-attention-muted);
  --sp-amber-ring: var(--borderColor-attention-muted);
  --sp-violet: var(--fgColor-done);
  --sp-violet-soft: var(--bgColor-done-muted);
  --sp-violet-ring: var(--borderColor-done-muted);
  --sp-pill-active-bg: var(--control-bgColor-rest);
  --sp-pill-active-shadow: 0 0 0 1px var(--borderColor-default);
}

.settings-delegation {
  --dlg-bg: var(--gh-canvas-bg, var(--bgColor-default));
  --dlg-surface: var(--gh-card-bg, var(--bgColor-muted));
  --dlg-field: var(--gh-input-bg, var(--bgColor-muted));
  --dlg-hairline: var(--borderColor-muted);
  --dlg-hairline-strong: var(--borderColor-default);
  --dlg-ink: var(--fgColor-default);
  --dlg-ink-2: var(--fgColor-muted);
  --dlg-ink-3: var(--fgColor-muted);
  --dlg-accent: var(--fgColor-accent);
  --dlg-accent-soft: var(--bgColor-accent-muted);
  --dlg-accent-lit: var(--borderColor-accent-emphasis);
  --dlg-track: var(--bgColor-neutral-muted);
}

.settings-account-list {
  --account-border: var(--borderColor-default);
  --account-surface: var(--gh-card-bg, var(--bgColor-muted));
  --account-head: var(--gh-subpanel-bg, var(--bgColor-inset));
  --account-row-hover: var(--control-transparent-bgColor-hover);
  --account-muted: var(--fgColor-muted);
  --account-rail: var(--bgColor-neutral-muted);
  --account-rail-active: var(--fgColor-success);
  --meter-track: var(--bgColor-neutral-muted);
  --meter-healthy: var(--fgColor-accent);
  --meter-healthy-standby: var(--borderColor-accent-muted);
  --meter-warn: var(--fgColor-attention);
  --meter-warn-track: var(--bgColor-attention-muted);
  --meter-hot: var(--fgColor-danger);
  --meter-hot-track: var(--bgColor-danger-muted);
}

.usage-receipt,
.receipt-sheet,
[class*="receipt"] {
  --receipt-paper-bg: var(--gh-card-bg, var(--bgColor-muted));
  --receipt-paper-edge: var(--borderColor-default);
  --receipt-dashed: var(--borderColor-muted);
  --receipt-total-bg: var(--gh-subpanel-bg, var(--bgColor-inset));
  --receipt-highlight: transparent;
  --receipt-shadow-main: var(--shadow-floating-medium);
  --receipt-shadow-key: var(--shadow-resting-small);
}

::selection {
  background: var(--selection-bgColor);
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: var(--borderColor-default);
  border-radius: 999px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--fgColor-muted);
}
`;
}

function buildDesktopSurfaceShadowCss(scheme) {
  const safeScheme = scheme === "light" ? "light" : "dark";
  return `
:host,
:host([data-ds-dark-theme]) {
  color-scheme: ${safeScheme} !important;
  --dsw-corner-shape: round;
  --dsw-radius-xs: 4px;
  --dsw-radius-sm: 6px;
  --dsw-radius-md: 6px;
  --dsw-radius-lg: 8px;
  --dsw-radius-xl: 8px;
  --dsw-radius-panel: 8px;
  --dsw-alias-settings-card-radius: 6px;
  --dsw-alias-bg-base: var(--gh-canvas-bg, var(--bgColor-default));
  --dsw-alias-bg-layer-1: var(--gh-card-bg, var(--bgColor-muted));
  --dsw-alias-bg-layer-2: var(--gh-card-bg, var(--bgColor-muted));
  --dsw-alias-bg-layer-3: var(--control-bgColor-rest);
  --dsw-alias-bg-module-platform: var(--gh-card-bg, var(--bgColor-muted));
  --dsw-alias-bg-overlay: var(--gh-overlay-bg, var(--overlay-bgColor));
  --dsw-alias-bg-skeleton: var(--bgColor-neutral-muted);
  --dsw-alias-settings-card-fill: var(--gh-card-bg, var(--bgColor-muted));
  --dsw-alias-settings-card-stroke: var(--borderColor-default);
  --dsw-alias-settings-control-fill: var(--control-bgColor-rest);
  --dsw-alias-settings-subpanel-fill: var(--gh-subpanel-bg, var(--bgColor-inset));
  --dsw-specific-settings-nav-fill: var(--gh-sidebar-bg, var(--bgColor-inset));
  --dsw-specific-sidebar-fill: var(--gh-sidebar-bg, var(--bgColor-inset));
  --dsw-alias-border-l1: var(--borderColor-muted);
  --dsw-alias-border-l2: var(--borderColor-default);
  --dsw-alias-border-l3: var(--borderColor-default);
  --dsw-alias-border-l4: var(--borderColor-emphasis);
  --dsw-elevation-stroke-color: var(--borderColor-default);
  --dsw-elevation-settings-card: 0 0 0 1px var(--borderColor-default);
  --dsw-elevation-settings-control: 0 0 0 1px var(--control-borderColor-rest);
  --dsw-elevation-settings-control-hover: 0 0 0 1px var(--borderColor-emphasis);
  --dsw-alias-label-primary: var(--fgColor-default);
  --dsw-alias-label-secondary: var(--fgColor-muted);
  --dsw-alias-label-tertiary: var(--fgColor-muted);
  --dsw-alias-label-caption: var(--fgColor-muted);
  --dsw-alias-label-primary-foreground: var(--button-primary-fgColor-rest) !important;
  --dsw-alias-link: var(--fgColor-link) !important;
  --dsw-alias-brand-primary: var(--button-primary-bgColor-rest) !important;
  --dsw-alias-button-primary-fill: var(--button-primary-bgColor-rest) !important;
  --dsw-alias-button-primary-hover: var(--button-primary-bgColor-hover) !important;
  --dsw-alias-button-tinted-fill: var(--bgColor-accent-muted);
  --dsw-alias-button-tinted-hover: color-mix(in srgb, var(--bgColor-accent-emphasis) 20%, transparent);
  --dsw-alias-button-tinted-label: var(--fgColor-accent) !important;
  --dsw-alias-interactive-bg-hover: var(--control-transparent-bgColor-hover);
  --dsw-alias-interactive-bg-active: var(--control-transparent-bgColor-active);
  --dsw-alias-state-business-primary: var(--bgColor-accent-emphasis) !important;
  --dsw-alias-state-business-tertiary: var(--bgColor-accent-muted) !important;
  --dsw-alias-state-success-primary: var(--bgColor-success-emphasis);
  --dsw-alias-state-warn-primary: var(--bgColor-attention-emphasis);
  --dsw-alias-state-error-primary: var(--fgColor-danger);
  --dsw-specific-bubble: var(--bgColor-accent-muted) !important;
  --dsw-specific-bubble-text: var(--fgColor-default) !important;
  --dsw-specific-input-major: var(--gh-input-bg, var(--bgColor-muted));
  --dsw-menu-surface-fill: var(--gh-overlay-bg, var(--overlay-bgColor));
  --dsw-specific-menu: var(--gh-overlay-bg, var(--overlay-bgColor));
  --dsh-row-surface: var(--gh-sidebar-bg, var(--bgColor-inset));
  --cx-page-bg: var(--gh-canvas-bg, var(--bgColor-default));
  --cx-page-surface: var(--gh-card-bg, var(--bgColor-muted));
  --cx-page-text: var(--fgColor-default);
  --cx-page-text-muted: var(--fgColor-muted);
  --cx-page-border: var(--borderColor-default);
  --cx-page-accent: var(--fgColor-accent);
  --cx-page-danger: var(--fgColor-danger);
  --cx-page-radius: 6px;
  color: var(--fgColor-default);
}

[data-group-editor-host],
[class*="modal"] {
  --ge-hairline: var(--borderColor-muted) !important;
  --ge-rail-bg: var(--gh-sidebar-bg, var(--bgColor-inset)) !important;
  --ge-card-bg: var(--gh-card-bg, var(--bgColor-muted)) !important;
  --ge-card-hairline: var(--borderColor-default) !important;
  --ge-surface-soft: var(--gh-subpanel-bg, var(--bgColor-inset)) !important;
  --ge-surface-control: var(--control-bgColor-rest) !important;
  --ge-surface-control-hover: var(--control-bgColor-hover) !important;
  --ge-track-bg: var(--bgColor-neutral-muted) !important;
  --ge-pill-bg: var(--bgColor-neutral-muted) !important;
}

[data-group-memory-panel] {
  --gm-divider: var(--borderColor-muted) !important;
  --gm-pill-bg: var(--bgColor-neutral-muted) !important;
  --gm-toolbar-bg: var(--gh-card-bg, var(--bgColor-muted)) !important;
}

[data-group-settings-popover] {
  --gsp-divider: var(--borderColor-muted) !important;
  --gsp-surface-subtle: var(--gh-subpanel-bg, var(--bgColor-inset)) !important;
}
`;
}

function buildAuxChromeShadowCss(scheme) {
  const safeScheme = scheme === "light" ? "light" : "dark";
  return `
:host {
  color-scheme: ${safeScheme} !important;
  --ch-bg: var(--gh-card-bg, var(--bgColor-muted));
  --ch-btn-bg: var(--button-default-bgColor-rest);
  --ch-btn-hover: var(--button-default-bgColor-hover);
  --ch-border: var(--borderColor-default);
  --ch-border-hover: var(--borderColor-emphasis);
  --ch-text: var(--fgColor-default);
  --ch-muted: var(--fgColor-muted);
  --ch-subtle: var(--fgColor-muted);
  --ch-hover: var(--control-transparent-bgColor-hover);
  --ch-accent: var(--fgColor-accent);
  --ch-dot: var(--fgColor-accent);
  --ch-star: var(--fgColor-attention);
  --ch-shadow: var(--shadow-resting-small);
  --question-text: var(--fgColor-default);
  --question-muted: var(--fgColor-muted);
  --question-border: var(--borderColor-default);
  --question-selected: var(--bgColor-accent-muted);
  --question-primary: var(--button-primary-bgColor-rest);
  --question-primary-text: var(--button-primary-fgColor-rest);
  color: var(--fgColor-default);
}

.card {
  background: var(--gh-card-bg, var(--bgColor-muted)) !important;
  border-color: var(--borderColor-default) !important;
}
`;
}

function classifyShadowRoot(host, shadow) {
  if (!host || !shadow) return null;
  if (
    host.hasAttribute?.("data-codexhost-settings-shell") ||
    host.hasAttribute?.("data-codexhost-release-announcement-dialog")
  ) {
    return "settings";
  }
  if (
    host.hasAttribute?.("data-codexhost-desktop-surface-host") ||
    host.hasAttribute?.("data-codexhost-sidebar-groups-host")
  ) {
    return "desktopSurface";
  }
  if (
    host.hasAttribute?.("data-codexhost-github-star-sidebar") ||
    host.hasAttribute?.("data-codexhost-update-fallback-banner")
  ) {
    return "auxChrome";
  }
  if (typeof shadow.querySelector === "function") {
    if (
      shadow.querySelector(
        ".settings-page, .settings-shell, .settings-section-label, .release-announcement-dialog, .console-usage, .about-page, .sponsor-page",
      )
    ) {
      return "settings";
    }
    if (
      shadow.querySelector(
        "[data-roles-page], [data-group-chat-page], [data-group-editor-host], [data-plugins-section], [data-sidebar-group-chats]",
      )
    ) {
      return "desktopSurface";
    }
    if (shadow.querySelector(".question-card, .schedule-popover")) {
      return "auxChrome";
    }
  }
  return null;
}

function buildCssForKind(kind, scheme) {
  if (kind === "desktopSurface") return buildDesktopSurfaceShadowCss(scheme);
  if (kind === "auxChrome") return buildAuxChromeShadowCss(scheme);
  return buildSettingsShadowCss(scheme);
}

function createShadowThemeSync(doc, win) {
  const CSSStyleSheetCtor = win?.CSSStyleSheet ?? globalThis.CSSStyleSheet;
  const supportsAdopted =
    typeof CSSStyleSheetCtor === "function" &&
    typeof CSSStyleSheetCtor.prototype?.replaceSync === "function";

  let activeScheme = "dark";
  let disposed = false;
  const sheetsByKind = new Map();
  const trackedRoots = new Map(); // shadow -> { host, kind, observer }
  const pendingRoots = new Set();
  let scanAllOnFlush = false;
  let raf1 = 0;
  let raf2 = 0;
  const timers = new Set();

  const ensureSheet = (kind) => {
    if (!supportsAdopted) return null;
    let sheet = sheetsByKind.get(kind) ?? null;
    if (!sheet) {
      try {
        sheet = new CSSStyleSheetCtor();
        sheet.replaceSync(buildCssForKind(kind, activeScheme));
        sheetsByKind.set(kind, sheet);
      } catch {
        return null;
      }
    }
    return sheet;
  };

  const applyToShadow = (shadow, kind) => {
    if (disposed || !shadow) return;
    const sheet = ensureSheet(kind);
    if (sheet && shadow.adoptedStyleSheets != null) {
      try {
        const list = Array.from(shadow.adoptedStyleSheets);
        if (list[list.length - 1] !== sheet) {
          shadow.adoptedStyleSheets = [...list.filter((s) => s !== sheet), sheet];
        }
        return;
      } catch {
        // Fallback to <style> injection when adoptedStyleSheets is read-only.
      }
    }
    if (typeof doc.createElement !== "function" || typeof shadow.appendChild !== "function") {
      return;
    }
    let styleEl = shadow.querySelector?.(`style[${SHADOW_STYLE_ATTR}="${kind}"]`) ?? null;
    if (!styleEl) {
      styleEl = doc.createElement("style");
      styleEl.setAttribute?.(SHADOW_STYLE_ATTR, kind);
    }
    styleEl.textContent = buildCssForKind(kind, activeScheme);
    if (shadow.lastChild !== styleEl) {
      shadow.appendChild(styleEl);
    }
  };

  const removeFromShadow = (shadow, kind) => {
    if (!shadow) return;
    const sheet = sheetsByKind.get(kind);
    if (sheet && shadow.adoptedStyleSheets != null) {
      try {
        const list = Array.from(shadow.adoptedStyleSheets);
        if (list.includes(sheet)) {
          shadow.adoptedStyleSheets = list.filter((s) => s !== sheet);
        }
      } catch {
        // Ignore detached shadow roots during teardown.
      }
    }
    const styleEl = shadow.querySelector?.(`style[${SHADOW_STYLE_ATTR}="${kind}"]`);
    styleEl?.remove?.();
  };

  const pruneDisconnected = () => {
    for (const [shadow, entry] of trackedRoots.entries()) {
      if (entry.host && entry.host.isConnected === false) {
        entry.observer?.disconnect();
        trackedRoots.delete(shadow);
      }
    }
  };

  const scanShadowContents = (shadow) => {
    if (disposed || !shadow || typeof shadow.querySelectorAll !== "function") return;
    const nested = shadow.querySelectorAll("*");
    for (let i = 0; i < nested.length; i += 1) {
      inspectElement(nested[i]);
    }
  };

  const trackShadow = (host, shadow, kind) => {
    if (disposed || !shadow) return;
    const existing = trackedRoots.get(shadow);
    if (!existing) {
      let shadowObserver = null;
      if (typeof MutationObserver === "function") {
        shadowObserver = new MutationObserver(() => {
          if (disposed) return;
          if (host && host.isConnected === false) {
            shadowObserver.disconnect();
            trackedRoots.delete(shadow);
            return;
          }
          Promise.resolve().then(() => {
            if (!disposed && trackedRoots.has(shadow)) {
              applyToShadow(shadow, kind);
              // Re-scan inside the shadow root to catch nested ShadowRoots (e.g. Desktop settings sub-surfaces).
              scanShadowContents(shadow);
            }
          });
        });
        try {
          shadowObserver.observe(shadow, { childList: true, subtree: true });
        } catch {
          try {
            shadowObserver.observe(shadow, { childList: true });
          } catch {
            shadowObserver = null;
          }
        }
      }
      trackedRoots.set(shadow, { host, kind, observer: shadowObserver });
    }
    applyToShadow(shadow, kind);
    scanShadowContents(shadow);
  };

  const inspectElement = (el) => {
    if (!el || el.nodeType !== 1) return;
    const shadow = el.shadowRoot;
    if (!shadow) return;
    const kind = classifyShadowRoot(el, shadow);
    if (kind) {
      trackShadow(el, shadow, kind);
    }
  };

  const scanSubtree = (rootNode) => {
    if (disposed || !rootNode) return;
    inspectElement(rootNode);
    if (typeof rootNode.querySelectorAll !== "function") return;
    if (rootNode.childElementCount === 0) return;
    const nodes = rootNode.querySelectorAll("*");
    for (let i = 0; i < nodes.length; i += 1) {
      inspectElement(nodes[i]);
    }
  };

  const flushPending = () => {
    if (disposed) return;
    pruneDisconnected();
    if (scanAllOnFlush) {
      scanAllOnFlush = false;
      pendingRoots.clear();
      if (doc.body) scanSubtree(doc.body);
      return;
    }
    const batch = Array.from(pendingRoots);
    pendingRoots.clear();
    for (const node of batch) {
      if (node.isConnected !== false) {
        scanSubtree(node);
      }
    }
  };

  const scheduleFollowUpScan = (node) => {
    if (disposed) return;
    if (node && node.nodeType === 1) {
      if (pendingRoots.size >= 32) {
        scanAllOnFlush = true;
        pendingRoots.clear();
      } else if (!scanAllOnFlush) {
        pendingRoots.add(node);
      }
    }
    const raf = win?.requestAnimationFrame ?? globalThis.requestAnimationFrame;
    if (typeof raf === "function") {
      if (!raf1) {
        raf1 = raf(() => {
          raf1 = 0;
          flushPending();
          if (!disposed && !raf2) {
            raf2 = raf(() => {
              raf2 = 0;
              if (!disposed && doc.body) scanSubtree(doc.body);
            });
          }
        });
      }
      if (timers.size === 0) {
        const id = setTimeout(() => {
          timers.delete(id);
          if (!disposed && doc.body) scanSubtree(doc.body);
        }, 150);
        timers.add(id);
      }
    } else if (timers.size === 0) {
      const id = setTimeout(() => {
        timers.delete(id);
        flushPending();
      }, 16);
      timers.add(id);
    }
  };

  const domObserver =
    typeof MutationObserver === "function" && doc.body
      ? new MutationObserver((mutations) => {
          if (disposed) return;
          for (const mutation of mutations) {
            for (const added of mutation.addedNodes ?? []) {
              if (added && added.nodeType === 1) {
                scanSubtree(added);
                scheduleFollowUpScan(added);
              }
            }
            if (mutation.removedNodes?.length && mutation.target?.nodeType === 1) {
              scanSubtree(mutation.target);
            }
          }
        })
      : null;

  try {
    domObserver?.observe(doc.body, { childList: true, subtree: true });
  } catch {
    // Ignore non-standard mock documents in unit tests.
  }

  return {
    setScheme(scheme) {
      if (disposed) return;
      activeScheme = scheme === "light" ? "light" : "dark";
      for (const [kind, sheet] of sheetsByKind.entries()) {
        try {
          sheet.replaceSync(buildCssForKind(kind, activeScheme));
        } catch {
          // Fallback handled per shadow root.
        }
      }
      pruneDisconnected();
      if (doc.body) scanSubtree(doc.body);
      for (const [shadow, entry] of trackedRoots.entries()) {
        applyToShadow(shadow, entry.kind);
      }
    },
    dispose() {
      disposed = true;
      domObserver?.disconnect();
      const cancelRaf = win?.cancelAnimationFrame ?? globalThis.cancelAnimationFrame;
      if (typeof cancelRaf === "function") {
        if (raf1) cancelRaf(raf1);
        if (raf2) cancelRaf(raf2);
      }
      raf1 = 0;
      raf2 = 0;
      for (const id of timers) {
        clearTimeout(id);
      }
      timers.clear();
      pendingRoots.clear();
      for (const [shadow, entry] of trackedRoots.entries()) {
        entry.observer?.disconnect();
        removeFromShadow(shadow, entry.kind);
      }
      trackedRoots.clear();
      sheetsByKind.clear();
    },
  };
}

export async function activate(api) {
  const doc = globalThis.document;
  const win = doc?.defaultView ?? globalThis.window;
  const html = doc?.documentElement;
  if (!doc || !html) return undefined;

  let currentSettings = {};
  let appliedMarkers = [];
  let themeRev = 0;
  const shadowSync = createShadowThemeSync(doc, win);

  const applyMarkers = () => {
    if (api.signal.aborted) return;
    const hostScheme = detectWebColorScheme(doc, win);
    const { variant, layoutMarker } = resolveEffectiveTheme(currentSettings, hostScheme);
    const nextMarkers = [
      "gh-active",
      variant.marker,
      variant.scheme === "dark" ? "gh-scheme-dark" : "gh-scheme-light",
      layoutMarker,
    ];

    for (const oldMarker of appliedMarkers) {
      if (!nextMarkers.includes(oldMarker)) {
        api.dom.unmark(html, oldMarker);
      }
    }
    for (const marker of nextMarkers) {
      if (!appliedMarkers.includes(marker)) {
        api.dom.mark(html, marker);
      }
    }
    appliedMarkers = nextMarkers;
    shadowSync.setScheme(variant.scheme);

    // Nudge SandboxedHtmlFrame's html[style] MutationObserver so mounted interactive UI cards
    // re-snapshot updated --dsw-* tokens immediately on live theme switches.
    try {
      themeRev += 1;
      html.style?.setProperty?.("--gh-theme-rev", String(themeRev));
    } catch {
      // Ignore read-only style mocks.
    }
  };

  try {
    currentSettings = (await api.storage.get()) ?? {};
  } catch {
    currentSettings = {};
  }
  if (api.signal.aborted) {
    shadowSync.dispose();
    return undefined;
  }
  applyMarkers();

  const stopStorage = api.storage.onChange((next) => {
    currentSettings = next ?? {};
    applyMarkers();
  });

  const bodyObserver =
    typeof MutationObserver === "function" && doc.body
      ? new MutationObserver(() => applyMarkers())
      : null;
  try {
    bodyObserver?.observe(doc.body, {
      attributes: true,
      attributeFilter: ["data-ds-dark-theme"],
    });
  } catch {
    // Ignore non-standard mock documents in unit tests.
  }

  const media = (() => {
    try {
      return win?.matchMedia?.("(prefers-color-scheme: dark)") ?? null;
    } catch {
      return null;
    }
  })();
  const onMediaChange = () => applyMarkers();
  media?.addEventListener?.("change", onMediaChange);

  const cleanup = () => {
    stopStorage();
    bodyObserver?.disconnect();
    media?.removeEventListener?.("change", onMediaChange);
    shadowSync.dispose();
    try {
      html.style?.removeProperty?.("--gh-theme-rev");
    } catch {
      // Ignore read-only style mocks.
    }
    if (!api.signal.aborted) {
      for (const marker of ALL_MARKERS) {
        api.dom.unmark(html, marker);
      }
    }
    appliedMarkers = [];
  };

  api.track(cleanup);
  return cleanup;
}
