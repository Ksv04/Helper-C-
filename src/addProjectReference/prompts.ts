import * as path from 'path';
import * as vscode from 'vscode';

export interface ProjectItem {
	label: string;
	description: string;
	fsPath: string;
}

export async function enumerateProjects(): Promise<ProjectItem[]> {
	const uris = await vscode.workspace.findFiles('**/*.csproj', '**/{bin,obj}/**');
	return uris
		.map((uri) => {
			const fsPath = uri.fsPath;
			return {
				label: path.basename(fsPath, '.csproj'),
				description: vscode.workspace.asRelativePath(fsPath),
				fsPath,
			};
		})
		.sort((a, b) => a.label.localeCompare(b.label));
}

export async function pickSourceProject(projects: ProjectItem[]): Promise<ProjectItem | undefined> {
	const pick = await vscode.window.showQuickPick(projects, {
		placeHolder: 'Select the project that should receive the reference',
		ignoreFocusOut: true,
	});
	return pick;
}

export async function pickTargetProjects(
	projects: ProjectItem[],
	sourceProject: ProjectItem
): Promise<ProjectItem[] | undefined> {
	const targets = projects.filter((p) => p.fsPath !== sourceProject.fsPath);
	const picks = await vscode.window.showQuickPick(targets, {
		placeHolder: 'Select the project(s) to reference (source project is excluded)',
		canPickMany: true,
		ignoreFocusOut: true,
	});
	return picks;
}