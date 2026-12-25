import * as crypto from "node:crypto";
import * as vscode from "vscode";

export function getWebviewHtml(webview: vscode.Webview, extensionUri: vscode.Uri): string {
  const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, "media", "main.js"));
  const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, "media", "main.css"));
  const nonce = crypto.randomBytes(16).toString("hex");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta
    http-equiv="Content-Security-Policy"
    content="default-src 'none'; img-src ${webview.cspSource} data:; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';"
  />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="stylesheet" href="${styleUri}" />
  <title>Dataset Vision Curator</title>
</head>
<body>
  <div class="app">
    <main class="workspace">
      <header class="topbar">
        <div class="topbar-left">
          <div class="folder-badge" title="Current image folder">
            <svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M1.75 3.5A1.25 1.25 0 0 1 3 2.25h3.15c.38 0 .74.17.98.47l.72.9h5.15A1.25 1.25 0 0 1 14.25 4.87v7.38A1.25 1.25 0 0 1 13 13.5H3a1.25 1.25 0 0 1-1.25-1.25V3.5Z" stroke="currentColor" stroke-width="1.3"/>
            </svg>
            <span id="folder-name" class="folder-name">Loading...</span>
          </div>
          <div class="stats-group">
            <span id="total-count" class="stat-pill">0</span>
            <span id="marked-count" class="stat-pill stat-marked hidden">★ 0</span>
          </div>
        </div>

        <div class="topbar-right">
          <label class="thumb-control" title="Thumbnail size">
            <svg class="icon icon-muted" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.3"/>
              <rect x="9" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.3"/>
              <rect x="2" y="9" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.3"/>
              <rect x="9" y="9" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.3"/>
            </svg>
            <input id="thumb-size" class="slim-range" type="range" min="110" max="240" step="10" value="150" />
            <span id="thumb-size-value" class="thumb-size-value">150px</span>
          </label>

          <div class="toolbar-divider"></div>

          <div class="filter-anchor">
            <button id="filter-popover-toggle" class="toolbar-btn" type="button" aria-expanded="false" aria-haspopup="true" title="Adjust brightness &amp; contrast">
              <svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="3" stroke="currentColor" stroke-width="1.3"/>
                <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
              </svg>
              <span id="filter-toggle-label">Adjust</span>
              <svg class="icon icon-chevron" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M3 4.5 6 7.5l3-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>

            <div id="filter-popover" class="filter-popover hidden" role="dialog" aria-label="Image brightness and contrast">
              <div class="popover-head">
                <span class="popover-title">Display Adjustments</span>
                <button id="reset-filter-button" class="text-btn" type="button" title="Reset brightness &amp; contrast (0 / R)">Reset</button>
              </div>
              <label class="popover-slider">
                <div class="popover-slider-head">
                  <span>Brightness</span>
                  <span class="control-value" id="brightness-value">0%</span>
                </div>
                <input id="brightness-range" class="slim-range" type="range" min="-500" max="1000" step="5" value="0" />
              </label>
              <label class="popover-slider">
                <div class="popover-slider-head">
                  <span>Contrast</span>
                  <span class="control-value" id="contrast-value">0%</span>
                </div>
                <input id="contrast-range" class="slim-range" type="range" min="-500" max="1000" step="5" value="0" />
              </label>
              <div class="preset-row">
                <button class="preset-chip" type="button" data-brightness="0" data-contrast="0">Original</button>
                <button class="preset-chip" type="button" data-brightness="150" data-contrast="30">+150%</button>
                <button class="preset-chip" type="button" data-brightness="400" data-contrast="80">+400%</button>
                <button class="preset-chip" type="button" data-brightness="750" data-contrast="120">+750%</button>
              </div>
              <div class="popover-hint">Preview keys: <code>-</code>/<code>=</code> Brightness · <code>[</code>/<code>]</code> Contrast · <code>0</code>/<code>R</code> Reset</div>
            </div>
          </div>

          <button id="set-target-folder-button" class="toolbar-btn" type="button" title="Choose the target folder used by C (copy) and X (move)">
            <svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M2 4.25A1.25 1.25 0 0 1 3.25 3h2.9c.36 0 .7.16.94.44l.66.81h5A1.25 1.25 0 0 1 14 5.5v6.25A1.25 1.25 0 0 1 12.75 13h-9.5A1.25 1.25 0 0 1 2 11.75v-7.5Z" stroke="currentColor" stroke-width="1.3"/>
              <path d="M8 6.8v3.6M6.2 8.6h3.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
            </svg>
            <span>Target</span>
          </button>
        </div>
      </header>

      <div id="grid-scroll" class="grid-scroll">
        <div id="grid" class="grid"></div>
      </div>
    </main>
  </div>

  <div id="lightbox" class="lightbox hidden">
    <div id="lightbox-backdrop" class="lightbox-backdrop"></div>
    <div class="lightbox-shell">
      <header class="preview-topbar">
        <div class="preview-topbar-left">
          <span id="preview-status" class="stat-pill">0 / 0</span>
          <span id="lightbox-name" class="preview-filename"></span>
        </div>

        <div class="preview-topbar-right">
          <button id="preview-mark-button" class="toolbar-btn" type="button" title="Toggle mark (M / U)">
            <svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 2.1l1.72 3.48 3.84.56-2.78 2.71.66 3.82L8 10.86l-3.44 1.81.66-3.82L2.44 6.14l3.84-.56L8 2.1Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
            </svg>
            <span id="preview-mark-label">Mark</span>
          </button>

          <div class="filter-anchor">
            <button id="preview-filter-toggle" class="toolbar-btn" type="button" aria-expanded="false" aria-haspopup="true" title="Adjust brightness &amp; contrast">
              <svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="3" stroke="currentColor" stroke-width="1.3"/>
                <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
              </svg>
              <span id="preview-filter-label">Adjust</span>
              <svg class="icon icon-chevron" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M3 4.5 6 7.5l3-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>

            <div id="preview-filter-popover" class="filter-popover hidden" role="dialog" aria-label="Preview brightness and contrast">
              <div class="popover-head">
                <span class="popover-title">Display Adjustments</span>
                <button id="preview-reset-filter" class="text-btn" type="button" title="Reset brightness &amp; contrast (0 / R)">Reset</button>
              </div>
              <label class="popover-slider">
                <div class="popover-slider-head">
                  <span>Brightness</span>
                  <span class="control-value" id="preview-brightness-value">0%</span>
                </div>
                <input id="preview-brightness" class="slim-range" type="range" min="-500" max="1000" step="5" value="0" />
              </label>
              <label class="popover-slider">
                <div class="popover-slider-head">
                  <span>Contrast</span>
                  <span class="control-value" id="preview-contrast-value">0%</span>
                </div>
                <input id="preview-contrast" class="slim-range" type="range" min="-500" max="1000" step="5" value="0" />
              </label>
              <div class="preset-row">
                <button class="preset-chip" type="button" data-brightness="0" data-contrast="0">Original</button>
                <button class="preset-chip" type="button" data-brightness="150" data-contrast="30">+150%</button>
                <button class="preset-chip" type="button" data-brightness="400" data-contrast="80">+400%</button>
                <button class="preset-chip" type="button" data-brightness="750" data-contrast="120">+750%</button>
              </div>
              <div class="popover-hint">Keys: <code>-</code>/<code>=</code> Brightness · <code>[</code>/<code>]</code> Contrast · <code>0</code>/<code>R</code> Reset</div>
            </div>
          </div>

          <div class="toolbar-divider"></div>

          <button id="open-button" class="toolbar-btn" type="button" title="Open original file in editor">
            <svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5M12.5 9v3.25A1.25 1.25 0 0 1 11.25 13.5h-7.5A1.25 1.25 0 0 1 2.5 12.25v-7.5A1.25 1.25 0 0 1 3.75 3.5H7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>Open</span>
          </button>

          <button id="delete-button" class="toolbar-btn toolbar-btn-danger" type="button" title="Delete image and paired files (Delete / Backspace)">
            <svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 4.5h10M6.25 4.5V3.25A.75.75 0 0 1 7 2.5h2a.75.75 0 0 1 .75.75V4.5M5 4.5l.5 8.25A1 1 0 0 0 6.5 13.5h3a1 1 0 0 0 1-.75L11 4.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>Delete</span>
          </button>

          <button id="close-button" class="toolbar-icon-btn" type="button" title="Close preview (Esc)" aria-label="Close preview">
            <svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      </header>

      <div class="image-stage">
        <button id="nav-prev" class="stage-nav stage-nav-prev" type="button" title="Previous image (Left Arrow)" aria-label="Previous image">
          <svg class="nav-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M10 3.25 5.25 8 10 12.75" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>

        <img id="preview-image" alt="" />

        <button id="nav-next" class="stage-nav stage-nav-next" type="button" title="Next image (Right Arrow)" aria-label="Next image">
          <svg class="nav-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M6 3.25 10.75 8 6 12.75" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>

        <div id="preview-mark" class="preview-mark hidden" title="Marked as favorite">★</div>

        <button id="label-chip" class="label-chip" type="button" title="Hover to view label · Left-click copy · Right-click translate">
          <svg class="icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M2.5 7.7V3.75A1.25 1.25 0 0 1 3.75 2.5H7.7c.33 0 .65.13.88.37l4.55 4.55a1.25 1.25 0 0 1 0 1.76l-3.95 3.95a1.25 1.25 0 0 1-1.76 0L2.87 8.58a1.25 1.25 0 0 1-.37-.88Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
            <circle cx="5.75" cy="5.75" r="1" fill="currentColor"/>
          </svg>
          <span>Label</span>
        </button>

        <div id="label-popover" class="label-popover hidden">
          <div class="label-actions">
            <button id="copy-label-button" class="toolbar-btn" type="button">Copy Label</button>
            <button id="translate-label-button" class="toolbar-btn" type="button">Translate</button>
          </div>
          <pre id="label-text"></pre>
          <div id="label-translation" class="label-translation hidden"></div>
        </div>
      </div>

      <footer class="preview-footer">
        <div id="lightbox-path" class="preview-path"></div>
        <div class="preview-shortcuts">
          <span><code>←</code><code>→</code> Nav</span>
          <span><code>M</code>/<code>U</code> Mark</span>
          <span><code>C</code>/<code>X</code> Copy/Move</span>
          <span><code>Del</code> Delete</span>
          <span><code>0</code>/<code>R</code> Reset</span>
        </div>
      </footer>
    </div>
  </div>

  <div id="context-menu" class="context-menu hidden">
    <button id="context-delete" type="button">Delete</button>
    <button id="context-open" type="button">Open File</button>
  </div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
}
