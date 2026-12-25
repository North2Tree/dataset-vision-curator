# Dataset Vision Curator

A fast, Remote-SSH-friendly VS Code & Open VSX extension for reviewing, curating, and cleaning computer vision image datasets.

## Features

- **Compact Single-Row Toolbar & Virtualized Grid**: Keep 85%+ of the viewport focused on your images (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.bmp`, `.avif`) with adjustable thumbnail size, live total/marked count badges, and natural filename sorting.
- **Non-Destructive Real-Time Brightness & Contrast**: Open the frosted-glass **Adjust** popover in either grid view or full-screen preview to tune relative brightness and contrast (`-500%` to `+1000%`, `0%` default) or apply one-click dark-image presets (`Original`, `+150%`, `+400%`, `+750%`) without modifying original files on disk—ideal for dark industrial or weld inspection datasets.
- **Cohesive Full-Screen Lightbox**: Floating edge navigation arrows maximize viewing area, paired with quick **Mark**, **Adjust**, **Open**, and **Delete** controls plus a compact path and shortcut footer.
- **Mark, Batch Copy & Batch Move Workflow**: Mark favorite images persistently across sessions (also mirrored to `~/.vscode-dataset-curator-marked.json` for external scripts) and copy (`C`) or move (`X`) all marked images safely without overwriting existing files.
- **Paired Dataset Deletion**: Deleting an image also cleans up matching `.txt` / `.prompt` label files, sibling `input/<image>` pairs when browsing an `output/` folder, and matching rows in `manifest_kept.csv`.
- **Label Inspection & Translation**: Hover the top-right **Label** pill in full-screen preview to inspect `.txt` / `.prompt` labels, left-click to copy, or right-click to translate to Chinese.

## Keyboard Shortcuts (Full-Screen Preview)

| Shortcut | Action |
| :--- | :--- |
| `ArrowLeft` / `ArrowRight` | Previous / Next image |
| `Escape` | Close popover or exit preview |
| `Delete` / `Backspace` | Delete current image (and paired files) |
| `M` | Mark current image |
| `U` | Unmark current image |
| `Q` | Clear all marks |
| `S` | Select and save target folder |
| `C` | Copy all marked images to target folder |
| `X` | Move (cut) all marked images to target folder |
| `=` / `+` | Increase brightness (`+10%`, max `+1000%`) |
| `-` | Decrease brightness (`-10%`, min `-500%`) |
| `]` | Increase contrast (`+10%`, max `+1000%`) |
| `[` | Decrease contrast (`-10%`, min `-500%`) |
| `R` / `0` | Reset brightness & contrast to `0%` |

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
