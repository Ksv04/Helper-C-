import * as vscode from 'vscode';
import * as path from 'path';
import { pickTemplate, pickFramework, pickDatabase, inputAppName, pickNameForm, pickArchitecturePattern } from './prompts';
import { scaffold } from './scaffolder';
import {
	writeDomainFiles,
	writeCqrsFeatures,
	writeDomainServiceExtensions,
	writeApplicationServiceExtensions,
	writeDbContext,
	writeInfrastructureServiceExtensions,
	writeCqrsController,
	wireProgramCs,
	writeAppSettings,
	writeGitIgnore,
	writeServiceRepoDomain,
	writeServiceRepoApplication,
	writeServiceRepoInfrastructure,
	writeServiceRepoController,
} from './generators';

export async function createService(): Promise<void> {
	const workspaceFolders = vscode.workspace.workspaceFolders;
	if (!workspaceFolders || workspaceFolders.length === 0) {
		vscode.window.showErrorMessage('Open a folder first to create the service.');
		return;
	}

	const template = await pickTemplate();
	if (!template) {
		return;
	}

	const framework = await pickFramework();
	if (!framework) {
		return;
	}

	const database = await pickDatabase();
	if (!database) {
		return;
	}

	const pattern = await pickArchitecturePattern();
	if (!pattern) {
		return;
	}

	const appName = await inputAppName();
	if (!appName) {
		return;
	}

	const form = await pickNameForm();
	if (!form) {
		return;
	}
	const { entityName, isPlural } = form;

	const rootDir = path.join(workspaceFolders[0].uri.fsPath, 'src', appName);

	await vscode.window.withProgress(
		{
			location: vscode.ProgressLocation.Notification,
			title: `Creating service "${appName}"...`,
			cancellable: false,
		},
		async () => {
			try {
				const { mainProjectDir, layerDirs } = await scaffold(rootDir, appName, template, framework, database, pattern);
				await writeDomainFiles(layerDirs.Domain, appName, entityName, isPlural);
				if (pattern === 'mediatr') {
					await writeCqrsFeatures(layerDirs.Application, appName, entityName, isPlural);
					await writeDomainServiceExtensions(layerDirs.Domain, appName, isPlural);
					await writeApplicationServiceExtensions(layerDirs.Application, appName, isPlural);
					await writeDbContext(layerDirs.Infrastructure, appName, entityName, isPlural);
					await writeInfrastructureServiceExtensions(layerDirs.Infrastructure, appName, entityName, isPlural, database);
				} else {
					await writeServiceRepoDomain(layerDirs.Domain, appName, entityName, isPlural);
					await writeServiceRepoApplication(layerDirs.Application, appName, entityName, isPlural);
					await writeDomainServiceExtensions(layerDirs.Domain, appName, isPlural);
					await writeDbContext(layerDirs.Infrastructure, appName, entityName, isPlural);
					await writeServiceRepoInfrastructure(layerDirs.Infrastructure, appName, entityName, isPlural, database);
				}
				await writeGitIgnore(rootDir);
				if (template.hasControllers) {
					if (pattern === 'mediatr') {
						await writeCqrsController(mainProjectDir, appName, entityName, isPlural);
					} else {
						await writeServiceRepoController(mainProjectDir, appName, entityName, isPlural);
					}
					await wireProgramCs(mainProjectDir, appName, isPlural);
					await writeAppSettings(mainProjectDir, appName, database);
				}
				vscode.window.showInformationMessage(`Service "${appName}" with entity "${entityName}" created at ${rootDir}`);
			} catch (err) {
				const message = err instanceof Error ? err.message : String(err);
				vscode.window.showErrorMessage(`Failed to create service: ${message}`);
			}
		}
	);
}