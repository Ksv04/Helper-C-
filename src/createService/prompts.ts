import * as vscode from 'vscode';
import { DEFAULT_ENTITY, pluralize } from './naming';
import { getInstalledFrameworks } from './dotnet';
import { TEMPLATES } from './types';
import type { DatabaseKind, ProjectTemplate, ArchitecturePattern } from './types';

export async function pickArchitecturePattern(): Promise<ArchitecturePattern | undefined> {
	interface PatternItem extends vscode.QuickPickItem {
		pattern: ArchitecturePattern;
	}
	const items: PatternItem[] = [
		{ label: 'MediatR (CQRS Pattern)', description: 'Feature-based handlers and requests', pattern: 'mediatr' },
		{ label: 'Service-Repository Pattern', description: 'Controller → Service → Repository → DbContext', pattern: 'service' },
	];
	const pick = await vscode.window.showQuickPick(items, {
		placeHolder: 'Select the architectural pattern',
		ignoreFocusOut: true,
	});
	return pick?.pattern;
}

export async function pickTemplate(): Promise<ProjectTemplate | undefined> {
	return vscode.window.showQuickPick(TEMPLATES, {
		placeHolder: 'Select the type of .NET project',
		ignoreFocusOut: true,
	});
}

export async function pickFramework(): Promise<string | undefined> {
	const frameworks = await getInstalledFrameworks();
	if (frameworks.length === 0) {
		return undefined;
	}
	return vscode.window.showQuickPick(frameworks, {
		placeHolder: 'Select the .NET target framework',
		ignoreFocusOut: true,
	});
}

export async function pickDatabase(): Promise<DatabaseKind | undefined> {
	interface DatabaseItem extends vscode.QuickPickItem {
		dbKind: DatabaseKind;
	}
	const items: DatabaseItem[] = [
		{ label: 'PostgreSQL', description: 'Npgsql.EntityFrameworkCore.PostgreSQL', dbKind: 'postgres' },
		{ label: 'SQL Server', description: 'Microsoft.EntityFrameworkCore.SqlServer', dbKind: 'sqlserver' },
		{ label: 'In-Memory', description: 'Microsoft.EntityFrameworkCore.InMemory', dbKind: 'inmemory' },
	];
	const pick = await vscode.window.showQuickPick(items, {
		placeHolder: 'Select the database provider',
		ignoreFocusOut: true,
	});
	return pick?.dbKind;
}

export async function inputAppName(): Promise<string | undefined> {	return vscode.window.showInputBox({
		prompt: 'Enter the name of the application/service',
		validateInput: (value) => {
			if (!value || value.trim().length === 0) {
				return 'The name cannot be empty.';
			}
			if (!/^[A-Za-z][A-Za-z0-9_.-]*$/.test(value)) {
				return 'The name may only contain letters, digits, dots, dashes and underscores.';
			}
			return undefined;
		},
		ignoreFocusOut: true,
	});
}

export async function pickNameForm(): Promise<{ entityName: string; isPlural: boolean } | undefined> {
	const pluralName = pluralize(DEFAULT_ENTITY);
	const form = await vscode.window.showQuickPick(
		[
			{ label: 'Singular', description: `Entity/${DEFAULT_ENTITY}/${DEFAULT_ENTITY}.cs` },
			{ label: 'Plural', description: `Entities/${pluralName}/${pluralName}.cs` },
		],
		{
			placeHolder: 'Use singular or plural naming?',
			ignoreFocusOut: true,
		}
	);
	if (!form) {
		return undefined;
	}
	const isPlural = form.label === 'Plural';
	return { entityName: isPlural ? pluralName : DEFAULT_ENTITY, isPlural };
}