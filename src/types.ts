export interface ImageRecord {
  id: string;
  name: string;
  absPath: string;
  webviewSrc: string;
  labelPath?: string;
  labelText?: string;
  pairInputPath?: string;
  marked: boolean;
}

export interface DeleteFailure {
  path: string;
  message: string;
}

export interface DeleteResult {
  deleted: string[];
  failed: DeleteFailure[];
  manifestUpdated: boolean;
}

export interface FilterDefaults {
  brightness: number;
  contrast: number;
}

export type WebviewToExtensionMessage =
  | { type: "ready" }
  | { type: "delete-item"; id: string }
  | { type: "copy-label"; text: string }
  | { type: "set-marked"; id: string; marked: boolean }
  | { type: "copy-images" }
  | { type: "move-images" }
  | { type: "set-target-folder" }
  | { type: "clear-all-marks" }
  | { type: "translate-label"; id: string; text: string }
  | { type: "open-file"; path: string };

export type ExtensionToWebviewMessage =
  | {
      type: "dataset";
      items: ImageRecord[];
      folderName: string;
      focusPath?: string;
      defaults: FilterDefaults;
    }
  | { type: "deleted"; id: string; deletedPaths: string[] }
  | { type: "translated-label"; id: string; translated: string }
  | { type: "marked"; id: string; marked: boolean }
  | { type: "all-marks-cleared" }
  | { type: "moved"; ids: string[] };

export function isWebviewMessage(value: unknown): value is WebviewToExtensionMessage {
  if (!value || typeof value !== "object") {
    return false;
  }
  const msg = value as Record<string, unknown>;
  switch (msg.type) {
    case "ready":
    case "copy-images":
    case "move-images":
    case "set-target-folder":
    case "clear-all-marks":
      return true;
    case "delete-item":
      return typeof msg.id === "string";
    case "copy-label":
      return typeof msg.text === "string";
    case "set-marked":
      return typeof msg.id === "string" && typeof msg.marked === "boolean";
    case "translate-label":
      return typeof msg.id === "string" && typeof msg.text === "string";
    case "open-file":
      return typeof msg.path === "string";
    default:
      return false;
  }
}
