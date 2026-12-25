import * as path from "node:path";
import * as vscode from "vscode";
import {
  copyMarkedImages,
  deleteImageRecord,
  getDefaultFilterSettings,
  loadImageRecords,
  moveMarkedImages,
  resolveInitialFocusPath,
  selectAndSaveTargetFolder,
  translateToChinese
} from "./datasetService";
import { loadMarkedImages, saveMarkedImages } from "./markStore";
import { ExtensionToWebviewMessage, ImageRecord, isWebviewMessage } from "./types";
import { getWebviewHtml } from "./webviewHtml";

const PANEL_VIEW_TYPE = "datasetCurator.viewer";

function postToWebview(webview: vscode.Webview, message: ExtensionToWebviewMessage): void {
  void webview.postMessage(message);
}

function removeRecordFromArray(records: ImageRecord[], id: string): void {
  const index = records.findIndex((item) => item.id === id);
  if (index >= 0) {
    records.splice(index, 1);
  }
}

export async function openCuratorPanel(
  context: vscode.ExtensionContext,
  folderUri: vscode.Uri,
  focusUri?: vscode.Uri
): Promise<void> {
  const folderName = path.basename(folderUri.fsPath);
  const panel = vscode.window.createWebviewPanel(
    PANEL_VIEW_TYPE,
    `Dataset Curator: ${folderName}`,
    vscode.ViewColumn.One,
    {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [folderUri, context.extensionUri]
    }
  );

  const markedImages = new Set<string>(await loadMarkedImages(context));
  const imageRecords = await loadImageRecords(panel.webview, folderUri, markedImages);
  const initialFocusPath = resolveInitialFocusPath(focusUri, imageRecords);

  panel.webview.html = getWebviewHtml(panel.webview, context.extensionUri);

  panel.webview.onDidReceiveMessage(
    async (rawMessage: unknown) => {
      if (!isWebviewMessage(rawMessage)) {
        return;
      }

      switch (rawMessage.type) {
        case "ready":
          postToWebview(panel.webview, {
            type: "dataset",
            items: imageRecords,
            folderName,
            focusPath: initialFocusPath,
            defaults: getDefaultFilterSettings()
          });
          break;

        case "delete-item": {
          const record = imageRecords.find((item) => item.id === rawMessage.id);
          if (!record) {
            return;
          }
          const result = await deleteImageRecord(record);
          if (result.failed.length) {
            void vscode.window.showErrorMessage(`Delete failed: ${result.failed[0].message}`);
          } else {
            removeRecordFromArray(imageRecords, record.id);
            if (markedImages.delete(record.absPath)) {
              await saveMarkedImages(context, markedImages);
            }
            postToWebview(panel.webview, {
              type: "deleted",
              id: record.id,
              deletedPaths: result.deleted
            });
          }
          break;
        }

        case "copy-label":
          await vscode.env.clipboard.writeText(rawMessage.text);
          void vscode.window.showInformationMessage("Label copied to clipboard.");
          break;

        case "set-marked": {
          const record = imageRecords.find((item) => item.id === rawMessage.id);
          if (!record) {
            return;
          }
          record.marked = rawMessage.marked;
          if (record.marked) {
            markedImages.add(record.absPath);
          } else {
            markedImages.delete(record.absPath);
          }
          await saveMarkedImages(context, markedImages);
          postToWebview(panel.webview, {
            type: "marked",
            id: record.id,
            marked: record.marked
          });
          break;
        }

        case "copy-images": {
          const records = imageRecords.filter((item) => item.marked);
          if (!records.length) {
            void vscode.window.showWarningMessage("No marked images to copy. Mark images with M first.");
            return;
          }
          await copyMarkedImages(records);
          break;
        }

        case "move-images": {
          const records = imageRecords.filter((item) => item.marked);
          if (!records.length) {
            void vscode.window.showWarningMessage("No marked images to move. Mark images with M first.");
            return;
          }
          const movedIds = await moveMarkedImages(records);
          if (movedIds.length) {
            for (const id of movedIds) {
              removeRecordFromArray(imageRecords, id);
              markedImages.delete(id);
            }
            await saveMarkedImages(context, markedImages);
            postToWebview(panel.webview, { type: "moved", ids: movedIds });
          }
          break;
        }

        case "set-target-folder":
          await selectAndSaveTargetFolder();
          break;

        case "clear-all-marks":
          markedImages.clear();
          for (const record of imageRecords) {
            record.marked = false;
          }
          await saveMarkedImages(context, markedImages);
          postToWebview(panel.webview, { type: "all-marks-cleared" });
          void vscode.window.showInformationMessage("All image marks cleared.");
          break;

        case "translate-label": {
          const translated = await translateToChinese(rawMessage.text);
          postToWebview(panel.webview, {
            type: "translated-label",
            id: rawMessage.id,
            translated
          });
          break;
        }

        case "open-file":
          void vscode.commands.executeCommand("vscode.open", vscode.Uri.file(rawMessage.path));
          break;
      }
    },
    undefined,
    context.subscriptions
  );
}
