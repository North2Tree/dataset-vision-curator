import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";

const MARKED_IMAGES_KEY = "datasetCurator.markedImages";
const MARKED_IMAGES_MIRROR_PATH = path.join(os.homedir(), ".vscode-dataset-curator-marked.json");

interface MarkedImagesMirror {
  source?: string;
  updatedAt?: string;
  count?: number;
  markedImages?: unknown;
}

export async function syncMarkedImagesMirror(markedList: string[]): Promise<void> {
  try {
    const payload = {
      source: "extension",
      updatedAt: new Date().toISOString(),
      count: markedList.length,
      markedImages: markedList
    };
    await fs.writeFile(MARKED_IMAGES_MIRROR_PATH, JSON.stringify(payload, null, 2), "utf8");
  } catch {
    // Ignore mirror write errors so marking never blocks the main workflow.
  }
}

export async function loadMarkedImages(context: vscode.ExtensionContext): Promise<string[]> {
  const stateList = context.globalState.get<string[]>(MARKED_IMAGES_KEY, []);
  try {
    const raw = await fs.readFile(MARKED_IMAGES_MIRROR_PATH, "utf8");
    const parsed = JSON.parse(raw) as MarkedImagesMirror;
    if (parsed && parsed.source === "external" && Array.isArray(parsed.markedImages)) {
      const cleaned = [
        ...new Set(
          parsed.markedImages.filter((item): item is string => typeof item === "string" && item.length > 0)
        )
      ];
      await context.globalState.update(MARKED_IMAGES_KEY, cleaned);
      await syncMarkedImagesMirror(cleaned);
      return cleaned;
    }
  } catch {
    // Fall back to globalState if the mirror file does not exist or cannot be parsed.
  }

  await syncMarkedImagesMirror(stateList);
  return stateList;
}

export async function saveMarkedImages(
  context: vscode.ExtensionContext,
  markedImages: Iterable<string>
): Promise<void> {
  const list = [...markedImages];
  await context.globalState.update(MARKED_IMAGES_KEY, list);
  await syncMarkedImagesMirror(list);
}
