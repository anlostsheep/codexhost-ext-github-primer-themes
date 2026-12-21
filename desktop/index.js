/* global define */
// Codex Desktop host injection (classic script, non-ESM).
// Applies official GitHub Primer CSS theme markers via api.dom.mark on <html>.
define({
  activate(api) {
    const doc = globalThis.document;
    const win = doc && doc.defaultView ? doc.defaultView : globalThis.window;
    const html = doc ? doc.documentElement : null;
    if (!doc || !html) return undefined;

    const THEME_META = {
      light: { scheme: "light", marker: "gh-light", hcMarker: "gh-light-hc" },
      light_colorblind: { scheme: "light", marker: "gh-light-cb", hcMarker: "gh-light-cb-hc" },
      light_tritanopia: { scheme: "light", marker: "gh-light-trit", hcMarker: "gh-light-trit-hc" },
      dark: { scheme: "dark", marker: "gh-dark", hcMarker: "gh-dark-hc" },
      dark_colorblind: { scheme: "dark", marker: "gh-dark-cb", hcMarker: "gh-dark-cb-hc" },
      dark_tritanopia: { scheme: "dark", marker: "gh-dark-trit", hcMarker: "gh-dark-trit-hc" },
      dark_dimmed: { scheme: "dark", marker: "gh-soft-dark", hcMarker: "gh-soft-dark-hc" },
    };

    const LIGHT_IDS = { light: true, light_colorblind: true, light_tritanopia: true };
    const DARK_IDS = { dark: true, dark_colorblind: true, dark_tritanopia: true, dark_dimmed: true };
    const SHADOW_STYLE_ATTR = "data-cx-ext-github-primer-themes-settings";

    function buildSettingsShadowCss(scheme) {
      const safeScheme = scheme === "light" ? "light" : "dark";
      return [
        ":host, :host > * {",
        `  color-scheme: ${safeScheme} !important;`,
        "}",
        ":host {",
        "  --settings-bg: var(--bgColor-muted);",
        "  --settings-sidebar: var(--bgColor-default);",
        "  --settings-panel: var(--bgColor-default);",
        "  --settings-surface: var(--bgColor-muted);",
        "  --settings-surface-subtle: var(--bgColor-muted);",
        "  --settings-surface-hover: var(--control-bgColor-hover);",
        "  --settings-inset: var(--bgColor-inset);",
        "  --settings-text: var(--fgColor-default);",
        "  --settings-muted: var(--fgColor-muted);",
        "  --settings-subtle: var(--fgColor-muted);",
        "  --settings-border: var(--borderColor-default);",
        "  --settings-divider: var(--borderColor-muted);",
        "  --settings-hover: var(--control-transparent-bgColor-hover);",
        "  --settings-active: var(--control-transparent-bgColor-active);",
        "  --settings-accent: var(--fgColor-accent);",
        "  --settings-focus: var(--focus-outlineColor);",
        "  --settings-primary: var(--button-primary-bgColor-rest);",
        "  --settings-primary-hover: var(--button-primary-bgColor-hover);",
        "  --settings-primary-text: var(--button-primary-fgColor-rest);",
        "  --settings-warning: var(--fgColor-attention);",
        "  --settings-warning-bg: var(--bgColor-attention-muted);",
        "  --settings-warning-border: var(--borderColor-attention-muted);",
        "  --settings-danger: var(--fgColor-danger);",
        "  --settings-danger-bg: var(--bgColor-danger-muted);",
        "  --settings-danger-border: var(--borderColor-danger-muted);",
        "  --settings-success: var(--fgColor-success);",
        "  --settings-modal-border: var(--borderColor-default);",
        "  --settings-skeleton: var(--bgColor-neutral-muted);",
        "  color: var(--fgColor-default);",
        "}",
        ".settings-delegation {",
        "  --dlg-accent-soft: var(--bgColor-accent-muted);",
        "  --dlg-accent-lit: var(--borderColor-accent-emphasis);",
        "  --dlg-track: var(--bgColor-neutral-muted);",
        "}",
        ".settings-account-list {",
        "  --account-border: var(--borderColor-default);",
        "  --account-muted: var(--fgColor-muted);",
        "}",
        "::selection { background: var(--selection-bgColor); }",
      ].join("\n");
    }

    function isCodexhostSettingsShadow(host, shadow) {
      if (!host || !shadow) return false;
      if (
        (host.hasAttribute && host.hasAttribute("data-codexhost-settings-shell")) ||
        (host.hasAttribute && host.hasAttribute("data-codexhost-release-announcement-dialog"))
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

    function createSettingsShadowSync() {
      const CSSStyleSheetCtor =
        win && win.CSSStyleSheet ? win.CSSStyleSheet : globalThis.CSSStyleSheet;
      const supportsAdopted =
        typeof CSSStyleSheetCtor === "function" &&
        CSSStyleSheetCtor.prototype &&
        typeof CSSStyleSheetCtor.prototype.replaceSync === "function";

      let activeScheme = "dark";
      let disposed = false;
      let shadowSheet = null;
      const trackedRoots = new Map();
      const pendingRoots = new Set();
      let scanAllOnFlush = false;
      let raf1 = 0;
      let raf2 = 0;
      const timers = new Set();

      function ensureSheet() {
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
      }

      function applyToShadow(shadow) {
        if (disposed || !shadow) return;
        const sheet = ensureSheet();
        if (sheet && shadow.adoptedStyleSheets != null) {
          try {
            const list = Array.from(shadow.adoptedStyleSheets);
            if (list[list.length - 1] !== sheet) {
              shadow.adoptedStyleSheets = list.filter((s) => s !== sheet).concat(sheet);
            }
            return;
          } catch {
            // 不支持写入 adoptedStyleSheets 时降级为 <style>
          }
        }
        if (typeof doc.createElement !== "function" || typeof shadow.appendChild !== "function") {
          return;
        }
        let styleEl =
          typeof shadow.querySelector === "function"
            ? shadow.querySelector(`style[${SHADOW_STYLE_ATTR}="1"]`)
            : null;
        if (!styleEl) {
          styleEl = doc.createElement("style");
          if (styleEl.setAttribute) styleEl.setAttribute(SHADOW_STYLE_ATTR, "1");
        }
        styleEl.textContent = buildSettingsShadowCss(activeScheme);
        if (shadow.lastChild !== styleEl) {
          shadow.appendChild(styleEl);
        }
      }

      function removeFromShadow(shadow) {
        if (!shadow) return;
        if (shadowSheet && shadow.adoptedStyleSheets != null) {
          try {
            const list = Array.from(shadow.adoptedStyleSheets);
            if (list.indexOf(shadowSheet) !== -1) {
              shadow.adoptedStyleSheets = list.filter((s) => s !== shadowSheet);
            }
          } catch {
            // Ignore detached or read-only shadow roots.
          }
        }
        const styleEl =
          typeof shadow.querySelector === "function"
            ? shadow.querySelector(`style[${SHADOW_STYLE_ATTR}="1"]`)
            : null;
        if (styleEl && styleEl.remove) styleEl.remove();
      }

      function pruneDisconnected() {
        for (const [shadow, entry] of trackedRoots.entries()) {
          if (entry.host && entry.host.isConnected === false) {
            if (entry.observer) entry.observer.disconnect();
            trackedRoots.delete(shadow);
          }
        }
      }

      function trackShadow(host, shadow) {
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
      }

      function inspectElement(el) {
        if (!el || el.nodeType !== 1) return;
        const shadow = el.shadowRoot;
        if (shadow && isCodexhostSettingsShadow(el, shadow)) {
          trackShadow(el, shadow);
        }
      }

      function scanSubtree(rootNode) {
        if (disposed || !rootNode) return;
        inspectElement(rootNode);
        if (typeof rootNode.querySelectorAll !== "function") return;
        if (rootNode.childElementCount === 0) return;
        const nodes = rootNode.querySelectorAll("*");
        for (let i = 0; i < nodes.length; i += 1) {
          inspectElement(nodes[i]);
        }
      }

      function flushPending() {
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
        for (let i = 0; i < batch.length; i += 1) {
          if (batch[i].isConnected !== false) {
            scanSubtree(batch[i]);
          }
        }
      }

      function scheduleFollowUpScan(node) {
        if (disposed) return;
        if (node && node.nodeType === 1) {
          if (pendingRoots.size >= 32) {
            scanAllOnFlush = true;
            pendingRoots.clear();
          } else if (!scanAllOnFlush) {
            pendingRoots.add(node);
          }
        }
        const raf =
          win && typeof win.requestAnimationFrame === "function"
            ? win.requestAnimationFrame.bind(win)
            : typeof globalThis.requestAnimationFrame === "function"
              ? globalThis.requestAnimationFrame
              : null;
        if (raf) {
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
      }

      const domObserver =
        typeof MutationObserver === "function" && doc.body
          ? new MutationObserver((mutations) => {
              if (disposed) return;
              for (let i = 0; i < mutations.length; i += 1) {
                const mutation = mutations[i];
                const addedNodes = mutation.addedNodes || [];
                for (let j = 0; j < addedNodes.length; j += 1) {
                  const added = addedNodes[j];
                  if (added && added.nodeType === 1) {
                    scanSubtree(added);
                    scheduleFollowUpScan(added);
                  }
                }
                if (
                  mutation.removedNodes &&
                  mutation.removedNodes.length &&
                  mutation.target &&
                  mutation.target.nodeType === 1
                ) {
                  scanSubtree(mutation.target);
                }
              }
            })
          : null;

      if (domObserver && doc.body) {
        try {
          domObserver.observe(doc.body, { childList: true, subtree: true });
        } catch {
          // Ignore non-standard mock documents in unit tests.
        }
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
          if (domObserver) domObserver.disconnect();
          const cancelRaf =
            win && typeof win.cancelAnimationFrame === "function"
              ? win.cancelAnimationFrame.bind(win)
              : typeof globalThis.cancelAnimationFrame === "function"
                ? globalThis.cancelAnimationFrame
                : null;
          if (cancelRaf) {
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
            if (entry.observer) entry.observer.disconnect();
            removeFromShadow(shadow);
          }
          trackedRoots.clear();
          shadowSheet = null;
        },
      };
    }

    const shadowSync = createSettingsShadowSync();

    function detectDesktopScheme() {
      const themeAttr = html.getAttribute("data-theme");
      if (themeAttr === "dark" || themeAttr === "light") return themeAttr;
      if (html.classList.contains("dark")) return "dark";
      if (html.classList.contains("light")) return "light";
      try {
        if (win && win.matchMedia && win.matchMedia("(prefers-color-scheme: dark)").matches) {
          return "dark";
        }
      } catch {
        // Ignore restricted matchMedia environments.
      }
      return "dark";
    }

    function resolveVariant(rawSettings) {
      const input = rawSettings && typeof rawSettings === "object" ? rawSettings : {};
      const themeMode = input.themeMode === "auto" ? "auto" : "single";
      const singleTheme = THEME_META[input.singleTheme] ? input.singleTheme : "dark_dimmed";
      const lightTheme = LIGHT_IDS[input.lightTheme] ? input.lightTheme : "light";
      const darkTheme = DARK_IDS[input.darkTheme] ? input.darkTheme : "dark_dimmed";
      const increaseContrast = Boolean(input.increaseContrast);

      const hostScheme = detectDesktopScheme();
      const baseId =
        themeMode === "auto" ? (hostScheme === "light" ? lightTheme : darkTheme) : singleTheme;
      const meta = THEME_META[baseId] || THEME_META.dark_dimmed;
      return {
        scheme: meta.scheme,
        marker: increaseContrast ? meta.hcMarker : meta.marker,
      };
    }

    let currentSettings = {};
    let appliedMarkers = [];

    function applyMarkers() {
      if (api.signal.aborted) return;
      const variant = resolveVariant(currentSettings);
      const nextMarkers = [
        "gh-active",
        variant.marker,
        variant.scheme === "dark" ? "gh-scheme-dark" : "gh-scheme-light",
      ];

      for (const oldMarker of appliedMarkers) {
        if (nextMarkers.indexOf(oldMarker) === -1) {
          api.dom.unmark(html, oldMarker);
        }
      }
      for (const marker of nextMarkers) {
        if (appliedMarkers.indexOf(marker) === -1) {
          api.dom.mark(html, marker);
        }
      }
      appliedMarkers = nextMarkers;
      shadowSync.setScheme(variant.scheme);
    }

    // Apply default immediately, then reconcile with shared Host storage.
    applyMarkers();

    void Promise.resolve(api.storage.get())
      .then((values) => {
        if (api.signal.aborted) return;
        currentSettings = values || {};
        applyMarkers();
      })
      .catch(() => {
        // Keep defaults if settings cannot be read yet.
      });

    const stopStorage = api.storage.onChange((next) => {
      currentSettings = next || {};
      applyMarkers();
    });

    const htmlObserver =
      typeof MutationObserver === "function"
        ? new MutationObserver(() => {
            if (currentSettings.themeMode === "auto") applyMarkers();
          })
        : null;
    if (htmlObserver) {
      htmlObserver.observe(html, {
        attributes: true,
        attributeFilter: ["data-theme", "class"],
      });
    }

    let media = null;
    try {
      media = win && win.matchMedia ? win.matchMedia("(prefers-color-scheme: dark)") : null;
    } catch {
      media = null;
    }
    const onMediaChange = () => {
      if (currentSettings.themeMode === "auto") applyMarkers();
    };
    if (media && media.addEventListener) {
      media.addEventListener("change", onMediaChange);
    }

    const cleanup = () => {
      stopStorage();
      if (htmlObserver) htmlObserver.disconnect();
      if (media && media.removeEventListener) {
        media.removeEventListener("change", onMediaChange);
      }
      shadowSync.dispose();
      appliedMarkers = [];
    };

    api.track(cleanup);
    return cleanup;
  },
});
