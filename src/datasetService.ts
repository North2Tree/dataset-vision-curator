import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";
import { DeleteFailure, DeleteResult, FilterDefaults, ImageRecord } from "./types";

export const CONFIG_SECTION = "datasetCurator";
export const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".avif"]);
const LABEL_EXTENSIONS = [".txt", ".prompt"];
const DEFAULT_TRANSLATE_ENDPOINT =
  "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=";

const FILTER_MIN = -500;
const FILTER_MAX = 1000;

function getConfig(): vscode.WorkspaceConfiguration {
  return vscode.workspace.getConfiguration(CONFIG_SECTION);
}

function clampFilter(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(FILTER_MAX, Math.max(FILTER_MIN, Math.round(value)));
}

export function getDefaultFilterSettings(): FilterDefaults {
  const config = getConfig();
  return {
    brightness: clampFilter(config.get<number>("defaultBrightness", 0)),
    contrast: clampFilter(config.get<number>("defaultContrast", 0))
  };
}

export function resolveInitialFocusPath(
  focusUri: vscode.Uri | undefined,
  items: ImageRecord[]
): string | undefined {
  if (!focusUri) {
    return items[0]?.absPath;
  }
  const statPath = focusUri.fsPath;
  const isImage = IMAGE_EXTENSIONS.has(path.extname(statPath).toLowerCase());
  if (isImage && items.some((item) => item.absPath === statPath)) {
    return statPath;
  }
  return items[0]?.absPath;
}

export async function loadImageRecords(
  webview: vscode.Webview,
  folderUri: vscode.Uri,
  markedImages: Set<string>
): Promise<ImageRecord[]> {
  const recursive = getConfig().get<boolean>("recursive", false);
  const imageFiles = await collectImages(folderUri.fsPath, recursive);
  const records: ImageRecord[] = [];

  for (const absPath of imageFiles) {
    const labelInfo = await findLabel(absPath);
    records.push({
      id: absPath,
      name: path.basename(absPath),
      absPath,
      webviewSrc: webview.asWebviewUri(vscode.Uri.file(absPath)).toString(),
      labelPath: labelInfo?.path,
      labelText: labelInfo?.text,
      pairInputPath: inferPairInputPath(absPath),
      marked: markedImages.has(absPath)
    });
  }

  return records.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

export async function selectAndSaveTargetFolder(): Promise<string | undefined> {
  const selected = await vscode.window.showOpenDialog({
    canSelectFiles: false,
    canSelectFolders: true,
    canSelectMany: false,
    openLabel: "Use as Target Folder"
  });
  if (!selected?.length) {
    return undefined;
  }
  const targetPath = selected[0].fsPath;
  await getConfig().update("targetPath", targetPath, vscode.ConfigurationTarget.Global);
  void vscode.window.showInformationMessage(`Dataset Curator target folder set to ${targetPath}`);
  return targetPath;
}

async function resolveTargetDirectory(records: ImageRecord[]): Promise<string | undefined> {
  let configured = getConfig().get<string>("targetPath", "").trim();
  if (!configured) {
    configured = (await selectAndSaveTargetFolder()) ?? "";
    if (!configured) {
      return undefined;
    }
  }

  const workspacePath = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? "";
  let targetDir = configured.replace(/^~(?=$|[\\/])/, os.homedir());
  targetDir = targetDir.replaceAll("${workspaceFolder}", workspacePath);

  if (!path.isAbsolute(targetDir)) {
    const baseDir = workspacePath || path.dirname(records[0].absPath);
    targetDir = path.resolve(baseDir, targetDir);
  }
  return targetDir;
}

function getErrorCode(error: unknown): string | undefined {
  return error && typeof error === "object" && "code" in error
    ? String((error as { code?: unknown }).code)
    : undefined;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function copyMarkedImages(records: ImageRecord[]): Promise<void> {
  if (!records.length) {
    return;
  }
  const targetDir = await resolveTargetDirectory(records);
  if (!targetDir) {
    return;
  }

  try {
    await fs.mkdir(targetDir, { recursive: true });
    let copied = 0;
    let skipped = 0;
    const failed: string[] = [];

    for (const record of records) {
      const destination = path.join(targetDir, path.basename(record.absPath));
      try {
        await fs.copyFile(record.absPath, destination, fs.constants.COPYFILE_EXCL);
        copied += 1;
      } catch (error: unknown) {
        if (getErrorCode(error) === "EEXIST") {
          skipped += 1;
        } else {
          failed.push(`${record.name}: ${getErrorMessage(error)}`);
        }
      }
    }

    const summary = `Marked image copy complete: ${copied} copied, ${skipped} existing skipped, ${failed.length} failed.`;
    if (failed.length) {
      void vscode.window.showErrorMessage(`${summary} ${failed[0]}`);
    } else {
      void vscode.window.showInformationMessage(summary);
    }
  } catch (error: unknown) {
    void vscode.window.showErrorMessage(`Marked image copy failed: ${getErrorMessage(error)}`);
  }
}

export async function moveMarkedImages(records: ImageRecord[]): Promise<string[]> {
  if (!records.length) {
    return [];
  }
  const targetDir = await resolveTargetDirectory(records);
  if (!targetDir) {
    return [];
  }

  const movedIds: string[] = [];
  let skipped = 0;
  const failed: string[] = [];

  try {
    await fs.mkdir(targetDir, { recursive: true });

    for (const record of records) {
      const destination = path.join(targetDir, path.basename(record.absPath));
      try {
        await fs.copyFile(record.absPath, destination, fs.constants.COPYFILE_EXCL);
        try {
          await fs.unlink(record.absPath);
          movedIds.push(record.id);
        } catch (error: unknown) {
          await fs.unlink(destination).catch(() => undefined);
          failed.push(`${record.name}: ${getErrorMessage(error)}`);
        }
      } catch (error: unknown) {
        if (getErrorCode(error) === "EEXIST") {
          skipped += 1;
        } else {
          failed.push(`${record.name}: ${getErrorMessage(error)}`);
        }
      }
    }

    const summary = `Marked image move complete: ${movedIds.length} moved, ${skipped} existing skipped, ${failed.length} failed.`;
    if (failed.length) {
      void vscode.window.showErrorMessage(`${summary} ${failed[0]}`);
    } else {
      void vscode.window.showInformationMessage(summary);
    }
  } catch (error: unknown) {
    void vscode.window.showErrorMessage(`Marked image move failed: ${getErrorMessage(error)}`);
  }

  return movedIds;
}

export async function deleteImageRecord(record: ImageRecord): Promise<DeleteResult> {
  const targets = [record.absPath];
  if (record.labelPath) {
    targets.push(record.labelPath);
  }
  if (record.pairInputPath) {
    targets.push(record.pairInputPath);
  }

  const deleted: string[] = [];
  const failed: DeleteFailure[] = [];
  let manifestUpdated = false;

  for (const target of targets) {
    try {
      await fs.unlink(target);
      deleted.push(target);
    } catch (error: unknown) {
      if (getErrorCode(error) === "ENOENT") {
        continue;
      }
      failed.push({ path: target, message: getErrorMessage(error) });
    }
  }

  if (!failed.length) {
    manifestUpdated = await tryRemoveManifestRow(record);
  }

  return { deleted, failed, manifestUpdated };
}

export async function translateToChinese(text: string): Promise<string> {
  if (!text.trim()) {
    return "";
  }
  const endpoint = getConfig().get<string>("translateEndpoint", DEFAULT_TRANSLATE_ENDPOINT);
  try {
    const response = await fetch(`${endpoint}${encodeURIComponent(text)}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data: unknown = await response.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      return data[0]
        .map((part: unknown) => (Array.isArray(part) ? String(part[0] ?? "") : ""))
        .join("");
    }
    return JSON.stringify(data);
  } catch (error: unknown) {
    return `翻译失败: ${getErrorMessage(error)}`;
  }
}

async function collectImages(folderPath: string, recursive: boolean): Promise<string[]> {
  const entries = await fs.readdir(folderPath, { withFileTypes: true });
  const results: string[] = [];

  for (const entry of entries) {
    const abs = path.join(folderPath, entry.name);
    if (entry.isDirectory()) {
      if (recursive) {
        results.push(...(await collectImages(abs, recursive)));
      }
      continue;
    }
    if (IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      results.push(abs);
    }
  }

  return results;
}

async function findLabel(imagePath: string): Promise<{ path: string; text: string } | undefined> {
  const dir = path.dirname(imagePath);
  const stem = path.basename(imagePath, path.extname(imagePath));

  for (const ext of LABEL_EXTENSIONS) {
    const candidate = path.join(dir, `${stem}${ext}`);
    try {
      const text = await fs.readFile(candidate, "utf8");
      return { path: candidate, text };
    } catch {
      continue;
    }
  }
  return undefined;
}

function inferPairInputPath(imagePath: string): string | undefined {
  const dir = path.dirname(imagePath);
  if (path.basename(dir) !== "output") {
    return undefined;
  }
  return path.join(path.dirname(dir), "input", path.basename(imagePath));
}

async function tryRemoveManifestRow(record: ImageRecord): Promise<boolean> {
  const imageDir = path.dirname(record.absPath);
  const datasetRoot = path.basename(imageDir) === "output" ? path.dirname(imageDir) : imageDir;
  const manifestPath = path.join(datasetRoot, "manifest_kept.csv");

  try {
    const content = await fs.readFile(manifestPath, "utf8");
    const lines = content.split(/\r?\n/).filter((line) => line.length > 0);
    if (lines.length <= 1) {
      return false;
    }

    const header = lines[0];
    const rows = lines.slice(1);
    const outputName = path.basename(record.absPath);
    const labelName = record.labelPath ? path.basename(record.labelPath) : "";
    const pairInputName = record.pairInputPath ? path.basename(record.pairInputPath) : "";

    const keptRows = rows.filter((line) => {
      return !(
        line.includes(`output/${outputName}`) ||
        (labelName && line.includes(`output/${labelName}`)) ||
        (pairInputName && line.includes(`input/${pairInputName}`))
      );
    });

    if (keptRows.length === rows.length) {
      return false;
    }

    await fs.writeFile(manifestPath, `${header}\n${keptRows.join("\n")}\n`, "utf8");
    return true;
  } catch {
    return false;
  }
}
