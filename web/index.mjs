import {
  ALL_MARKERS,
  resolveEffectiveTheme,
} from "../shared/primer-themes.mjs";

const SHADOW_STYLE_ATTR = "data-cx-ext-github-primer-themes-settings";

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

// 为 codexhost 设置页与更新公告弹窗的 open Shadow DOM 生成 GitHub Primer 覆写样式
function buildSettingsShadowCss(scheme) {
  const safeScheme = scheme === "light" ? "light" : "dark";
  return `
:host,
:host > * {
  color-scheme: ${safeScheme} !important;
}

:host {
  --settings-bg: var(--bgColor-muted);
  --settings-sidebar: var(--bgColor-default);
  --settings-panel: var(--bgColor-default);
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
  --settings-warning: var(--fgColor-attention);
  --settings-warning-bg: var(--bgColor-attention-muted);
  --settings-warning-border: var(--borderColor-attention-muted);
  --settings-danger: var(--fgColor-danger);
  --settings-danger-bg: var(--bgColor-danger-muted);
  --settings-danger-border: var(--borderColor-danger-muted);
  --settings-success: var(--fgColor-success);
  --settings-modal-border: var(--borderColor-default);
  --settings-skeleton: var(--bgColor-neutral-muted);
  color: var(--fgColor-default);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Helvetica, Arial, sans-serif;
}

.settings-delegation {
  --dlg-accent-soft: var(--bgColor-accent-muted);
  --dlg-accent-lit: var(--borderColor-accent-emphasis);
  --dlg-track: var(--bgColor-neutral-muted);
}

.settings-account-list {
  --account-border: var(--borderColor-default);
  --account-muted: var(--fgColor-muted);
}

::selection {
  background: var(--selection-bgColor);
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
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

function isCodexhostSettingsShadow(host, shadow) {
  if (!host || !shadow) return false;
  if (
    host.hasAttribute?.("data-codexhost-settings-shell") ||
    host.hasAttribute?.("data-codexhost-release-announcement-dialog")
  ) {
    return true;
  }
  if (typeof shadow.querySelector === "function") {
    return Boolean(
      shadow.querySelector(
        ".settings-page, .settings-shell, .settings-section-label, .release-announcement-dialog",
      ),
    );
  }
  return false;
}

function createSettingsShadowSync(doc, win) {
  const CSSStyleSheetCtor = win?.CSSStyleSheet ?? globalThis.CSSStyleSheet;
  const supportsAdopted =
    typeof CSSStyleSheetCtor === "function" &&
    typeof CSSStyleSheetCtor.prototype?.replaceSync === "function";

  let activeScheme = "dark";
  let disposed = false;
  let shadowSheet = null;
  const trackedRoots = new Map();
  const pendingRoots = new Set();
  let scanAllOnFlush = false;
  let raf1 = 0;
  let raf2 = 0;
  const timers = new Set();

  const ensureSheet = () => {
    if (!supportsAdopted) return null;
    if (!shadowSheet) {
      try {
        shadowSheet = new CSSStyleSheetCtor();
        shadowSheet.replaceSync(buildSettingsShadowCss(activeScheme));
      } catch {
        shadowSheet = null;
      }
    }
    return shadowSheet;
  };

  const applyToShadow = (shadow) => {
    if (disposed || !shadow) return;
    const sheet = ensureSheet();
    if (sheet && shadow.adoptedStyleSheets != null) {
      try {
        const list = Array.from(shadow.adoptedStyleSheets);
        if (list[list.length - 1] !== sheet) {
          shadow.adoptedStyleSheets = [...list.filter((s) => s !== sheet), sheet];
        }
        return;
      } catch {
        // 不支持写入 adoptedStyleSheets 时降级为 <style>
      }
    }
    if (typeof doc.createElement !== "function" || typeof shadow.appendChild !== "function") {
      return;
    }
    let styleEl = shadow.querySelector?.(`style[${SHADOW_STYLE_ATTR}="1"]`) ?? null;
    if (!styleEl) {
      styleEl = doc.createElement("style");
      styleEl.setAttribute?.(SHADOW_STYLE_ATTR, "1");
    }
    styleEl.textContent = buildSettingsShadowCss(activeScheme);
    if (shadow.lastChild !== styleEl) {
      shadow.appendChild(styleEl);
    }
  };

  const removeFromShadow = (shadow) => {
    if (!shadow) return;
    if (shadowSheet && shadow.adoptedStyleSheets != null) {
      try {
        const list = Array.from(shadow.adoptedStyleSheets);
        if (list.includes(shadowSheet)) {
          shadow.adoptedStyleSheets = list.filter((s) => s !== shadowSheet);
        }
      } catch {
        // Ignore detached or read-only shadow roots during teardown.
      }
    }
    const styleEl = shadow.querySelector?.(`style[${SHADOW_STYLE_ATTR}="1"]`);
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

  const trackShadow = (host, shadow) => {
    if (disposed || !shadow) return;
    if (!trackedRoots.has(shadow)) {
      let shadowObserver = null;
      if (typeof MutationObserver === "function") {
        shadowObserver = new MutationObserver(() => {
          if (disposed) return;
          if (host && host.isConnected === false) {
            shadowObserver.disconnect();
            trackedRoots.delete(shadow);
            return;
          }
          // 切换设置 Tab 时 web-settings-entry 会重置 adoptedStyleSheets，
          // 在微任务中重新挂回以确保排在 HostSettingsSection 附加样式表之后。
          Promise.resolve().then(() => {
            if (!disposed && trackedRoots.has(shadow)) {
              applyToShadow(shadow);
            }
          });
        });
        try {
          shadowObserver.observe(shadow, { childList: true });
        } catch {
          shadowObserver = null;
        }
      }
      trackedRoots.set(shadow, { host, observer: shadowObserver });
    }
    applyToShadow(shadow);
  };

  const inspectElement = (el) => {
    if (!el || el.nodeType !== 1) return;
    const shadow = el.shadowRoot;
    if (shadow && isCodexhostSettingsShadow(el, shadow)) {
      trackShadow(el, shadow);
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
          // HostSettingsSection 在 loadPages().then(() => requestAnimationFrame(mount)) 中挂载，
          // 补一次下一帧扫描覆盖异步 attachShadow 窗口。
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
              // HostSettingsSection 加载完毕移除 loading 占位时，立刻扫描其父容器捕获刚挂载的 Shadow Root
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
      const sheet = ensureSheet();
      if (sheet) {
        try {
          sheet.replaceSync(buildSettingsShadowCss(activeScheme));
        } catch {
          // Fallback handled per shadow root.
        }
      }
      pruneDisconnected();
      if (doc.body) scanSubtree(doc.body);
      for (const shadow of trackedRoots.keys()) {
        applyToShadow(shadow);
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
        removeFromShadow(shadow);
      }
      trackedRoots.clear();
      shadowSheet = null;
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
  const shadowSync = createSettingsShadowSync(doc, win);

  const applyMarkers = () => {
    if (api.signal.aborted) return;
    const hostScheme = detectWebColorScheme(doc, win);
    const { variant } = resolveEffectiveTheme(currentSettings, hostScheme);
    const nextMarkers = [
      "gh-active",
      variant.marker,
      variant.scheme === "dark" ? "gh-scheme-dark" : "gh-scheme-light",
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
