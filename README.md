<p align="center">
  <img src="https://raw.githubusercontent.com/North2Tree/dataset-vision-curator/main/media/icon.png" alt="Dataset Vision Curator" width="112" />
</p>

<h1 align="center">Dataset Vision Curator</h1>

<p align="center">
  <strong>Fast, Remote-SSH-friendly dataset image browser &amp; curator for VS Code, Antigravity IDE, and Cursor.</strong><br/>
  Virtualized grid · Real-time dark-image brightness/contrast boost (<code>-500%</code> to <code>+1000%</code>) · Keyboard-first mark/copy/move · Paired dataset cleanup
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=North2Tree.dataset-vision-curator">
    <img src="https://img.shields.io/visual-studio-marketplace/v/North2Tree.dataset-vision-curator?style=flat-square&label=VS%20Marketplace&color=38bdf8" alt="VS Marketplace Version" />
  </a>
  <a href="https://marketplace.visualstudio.com/items?itemName=North2Tree.dataset-vision-curator">
    <img src="https://img.shields.io/visual-studio-marketplace/i/North2Tree.dataset-vision-curator?style=flat-square&label=Installs&color=22c55e" alt="VS Marketplace Installs" />
  </a>
  <a href="https://open-vsx.org/extension/North2Tree/dataset-vision-curator">
    <img src="https://img.shields.io/open-vsx/v/North2Tree/dataset-vision-curator?style=flat-square&label=Open%20VSX&color=a855f7" alt="Open VSX Version" />
  </a>
  <a href="https://github.com/North2Tree/dataset-vision-curator/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/North2Tree/dataset-vision-curator?style=flat-square&color=f59e0b" alt="MIT License" />
  </a>
</p>

---

## Visual Overview

### Compact Grid & Floating Brightness / Contrast Popover
Keep 85%+ of your viewport dedicated to images with a single-row topbar, live count &amp; favorite badges, and a frosted-glass **Adjust** popover with one-click dark-image presets (`Original`, `+150%`, `+400%`, `+750%`).

![Grid View and Floating Adjust Popover](https://raw.githubusercontent.com/North2Tree/dataset-vision-curator/main/docs/assets/01-grid-adjust.png)

### Non-Destructive Real-Time Low-Light &amp; Exposure Boost
Inspect shadow details in dark, night-time, or underexposed images—boost brightness and contrast up to `+1000%` live in the viewer **without ever modifying original files on disk**.

![Before and After Low-Light Boost](https://raw.githubusercontent.com/North2Tree/dataset-vision-curator/main/docs/assets/02-dark-boost-compare.png)

### Cohesive Full-Screen Lightbox with Label Inspection &amp; Translation
Floating edge arrows maximize viewing area, paired with quick **Mark**, **Adjust**, **Open**, and **Delete** buttons, plus hover-to-inspect `.txt`/`.prompt` labels with one-click copy and Chinese translation.

![Full-Screen Lightbox Preview](https://raw.githubusercontent.com/North2Tree/dataset-vision-curator/main/docs/assets/03-lightbox-preview.png)

---

## Why Dataset Vision Curator?

- **Zero Reload Over Remote SSH**: Uses `retainContextWhenHidden` and virtualized grid rendering so switching tabs on large remote datasets never stalls or reloads.
- **Non-Destructive Display Adjustments**: Relative `-500%` to `+1000%` (`0%` default) brightness &amp; contrast controls sync live across thumbnails and full-screen previews.
- **Keyboard-First Curation Workflow**: Mark favorites (`M`/`U`), batch copy (`C`) or move (`X`) without overwriting existing files, and sync marked paths to `~/.vscode-dataset-curator-marked.json` for external scripts.
- **Smart Paired Dataset Cleanup**: Deleting an image automatically removes matching `.txt`/`.prompt` labels, sibling `input/<image>` pairs under `output/` folders, and corresponding rows in `manifest_kept.csv`.

## Quick Start

1. Right-click any image folder (or image file) in Explorer and select **Open in Dataset Curator** (or run `Dataset Curator: Open Folder` from the Command Palette).
2. Click any thumbnail to open full-screen preview; use `←`/`→` to navigate and `M`/`U` to mark images.
3. Click **Adjust** (or press `=`/`-` and `]`/`[`) to reveal details in dark images, then press `C` to copy or `X` to move all marked images to your target folder.

## Keyboard Shortcuts (Full-Screen Preview)

| Shortcut | Action |
| :--- | :--- |
| `ArrowLeft` / `ArrowRight` | Previous / Next image |
| `Escape` | Close popover or exit preview |
| `Delete` / `Backspace` | Delete current image (and paired files) |
| `M` / `U` | Mark / Unmark current image |
| `Q` | Clear all marks |
| `S` | Select and save target folder |
| `C` / `X` | Copy / Move (cut) all marked images to target folder |
| `=` / `+` / `-` | Brightness `+10%` / `-10%` (`-500%` to `+1000%`) |
| `]` / `[` | Contrast `+10%` / `-10%` (`-500%` to `+1000%`) |
| `R` / `0` | Reset brightness &amp; contrast to `0%` |

## Settings

| Setting | Default | Description |
| :--- | :--- | :--- |
| `datasetCurator.recursive` | `false` | Recursively scan subfolders when opening a folder. |
| `datasetCurator.targetPath` | `""` | Target folder for `C` (copy) and `X` (move). Supports `~` and `${workspaceFolder}`. |
| `datasetCurator.translateEndpoint` | Google Translate public endpoint | Endpoint used to translate labels to Chinese. |
| `datasetCurator.defaultBrightness` | `0` | Initial relative brightness offset (`-500` to `1000`). |
| `datasetCurator.defaultContrast` | `0` | Initial relative contrast offset (`-500` to `1000`). |

## Acknowledgements

Inspired by the MIT-licensed `guardskill.dataset-image-manager` workflow, re-architected from scratch in strict TypeScript with an isolated namespace, redesigned UI, and real-time image display controls.
