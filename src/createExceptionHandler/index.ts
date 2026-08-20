import * as vscode from 'vscode';
import * as path from 'path';
import { inputLibraryName } from './prompts';
import { generateExceptionHandlerLibrary } from './generators';

export async function createExceptionHandler(): Promise<void> {
	const workspaceFolders = vscode.workspace.workspaceFolders;
	if (!workspaceFolders || workspaceFolders.length === 0) {
		vscode.window.showErrorMessage('Open a folder first to create the exception handler library.');
		return;
	}

	const libName = await inputLibraryName();
	if (!libName) {
		return;
	}

	const rootDir = workspaceFolders[0].uri.fsPath;
	const libDir = path.join(rootDir, 'src', libName);

	await vscode.window.withProgress(
		{
			location: vscode.ProgressLocation.Notification,
			title: `Creating exception handler library "${libName}"...`,
			cancellable: false,
		},
		async () => {
			try {
				await generateExceptionHandlerLibrary(libDir, libName);
				vscode.window.showInformationMessage(`Exception handler library "${libName}" created at ${libDir}`);
			} catch (err) {
				const message = err instanceof Error ? err.message : String(err);
				vscode.window.showErrorMessage(`Failed to create exception handler library: ${message}`);
			}
		}
	);
}
