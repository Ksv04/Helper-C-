import * as vscode from 'vscode';
import * as path from 'path';
import { inputLoggingLibraryName, pickLoggingFramework, pickLoggingNameForm } from './prompts';
import { generateLoggingHandlerLibrary } from './generators';

export async function createLoggingHandler(): Promise<void> {
	const workspaceFolders = vscode.workspace.workspaceFolders;
	if (!workspaceFolders || workspaceFolders.length === 0) {
		vscode.window.showErrorMessage('Open a folder first to create the logging handler library.');
		return;
	}

	const libName = await inputLoggingLibraryName();
	if (!libName) {
		return;
	}

	const framework = await pickLoggingFramework();
	if (!framework) {
		return;
	}

	const isPlural = await pickLoggingNameForm();
	if (isPlural === undefined) {
		return;
	}

	const rootDir = workspaceFolders[0].uri.fsPath;
	const libDir = path.join(rootDir, 'src', libName);

	await vscode.window.withProgress(
		{
			location: vscode.ProgressLocation.Notification,
			title: `Creating logging handler library "${libName}" (${framework})...`,
			cancellable: false,
		},
		async () => {
			try {
				await generateLoggingHandlerLibrary(libDir, libName, framework, isPlural);
				vscode.window.showInformationMessage(`Logging handler library "${libName}" created at ${libDir}`);
			} catch (err) {
				const message = err instanceof Error ? err.message : String(err);
				vscode.window.showErrorMessage(`Failed to create logging handler library: ${message}`);
			}
		}
	);
}
