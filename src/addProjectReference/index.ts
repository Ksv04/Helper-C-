import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { runDotnet } from '../createService/dotnet';
import { enumerateProjects, pickSourceProject, pickTargetProjects } from './prompts';
import type { ProjectItem } from './prompts';

async function hasReference(sourceProject: ProjectItem, targetProject: ProjectItem): Promise<boolean> {
	const content = await fs.promises.readFile(sourceProject.fsPath, 'utf8');
	const sourceDir = path.dirname(sourceProject.fsPath);
	const refMatches = content.matchAll(/<ProjectReference\s+Include="([^"]+)"\s*\/>/g);
	for (const match of refMatches) {
		const refPath = match[1];
		const resolved = path.resolve(sourceDir, refPath);
		if (path.normalize(resolved) === path.normalize(targetProject.fsPath)) {
			return true;
		}
	}
	return false;
}

export async function addProjectReference(): Promise<void> {
	const workspaceFolders = vscode.workspace.workspaceFolders;
	if (!workspaceFolders || workspaceFolders.length === 0) {
		vscode.window.showErrorMessage('Open a folder first to add project references.');
		return;
	}

	const projects = await enumerateProjects();
	if (projects.length === 0) {
		vscode.window.showErrorMessage('No .NET projects (.csproj) found in the workspace.');
		return;
	}

	const sourceProject = await pickSourceProject(projects);
	if (!sourceProject) {
		return;
	}

	const targetProjects = await pickTargetProjects(projects, sourceProject);
	if (!targetProjects || targetProjects.length === 0) {
		return;
	}

	await vscode.window.withProgress(
		{
			location: vscode.ProgressLocation.Notification,
			title: `Adding project references to "${sourceProject.label}"...`,
			cancellable: false,
		},
		async () => {
			try {
				let added = 0;
				for (const target of targetProjects) {
					if (await hasReference(sourceProject, target)) {
						continue;
					}
					await runDotnet(['add', sourceProject.fsPath, 'reference', target.fsPath]);
					added++;
				}
				vscode.window.showInformationMessage(
					`Added ${added} project reference(s) to "${sourceProject.label}".`
				);
			} catch (err) {
				const message = err instanceof Error ? err.message : String(err);
				vscode.window.showErrorMessage(`Failed to add project references: ${message}`);
			}
		}
	);
}