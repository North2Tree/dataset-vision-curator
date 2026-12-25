import * as path from "node:path";
import * as vscode from "vscode";
import { selectAndSaveTargetFolder } from "./datasetService";
import { loadMarkedImages } from "./markStore";
import { openCuratorPanel } from "./panel";

export function activate(context: vscode.ExtensionContext): void {
  void loadMarkedImages(context);

  const openFolder = vscode.commands.registerCommand("datasetCurator.openFolder", async () => {
    const selected = await vscode.window.showOpenDialog({
      canSelectFiles: false,
      canSelectFolders: true,
      canSelectMany: false,
      openLabel: "Open Image Folder"
    });
    if (!selected?.length) {
      return;
    }
    await openCuratorPanel(context, selected[0]);
  });

  const openFromExplorer = vscode.commands.registerCommand(
    "datasetCurator.openFromExplorer",
    async (resource?: vscode.Uri) => {
      if (!resource) {
        void vscode.window.showWarningMessage("No folder or image selected.");
        return;
      }
      let folderUri = resource;
      const stat = await vscode.workspace.fs.stat(resource);
      if (stat.type !== vscode.FileType.Directory) {
        folderUri = vscode.Uri.file(path.dirname(resource.fsPath));
      }
      await openCuratorPanel(context, folderUri, resource);
    }
  );

  const setTargetFolder = vscode.commands.registerCommand("datasetCurator.setTargetFolder", async () => {
    await selectAndSaveTargetFolder();
  });

  context.subscriptions.push(openFolder, openFromExplorer, setTargetFolder);
}

export function deactivate(): void {
  // No cleanup required beyond registered disposables.
}
