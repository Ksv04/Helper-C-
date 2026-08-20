import * as vscode from 'vscode';
import { getInstalledFrameworks } from '../createService/dotnet';

export async function inputLoggingLibraryName(): Promise<string | undefined> {
	return vscode.window.showInputBox({
		prompt: 'Enter the name of the logging library/project',
		value: 'Shared.Logging',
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

export async function pickLoggingFramework(): Promise<string | undefined> {
	const frameworks = await getInstalledFrameworks();
	if (frameworks.length === 0) {
		return undefined;
	}
	return vscode.window.showQuickPick(frameworks, {
		placeHolder: 'Select the .NET target framework for logging library',
		ignoreFocusOut: true,
	});
}

export async function pickLoggingNameForm(): Promise<boolean | undefined> {
	const form = await vscode.window.showQuickPick(
		[
			{ label: 'Singular', description: 'Contract/ICustomLogger.cs, Service/CustomLogger.cs' },
			{ label: 'Plural', description: 'Contracts/ICustomLogger.cs, Services/CustomLogger.cs' },
		],
		{
			placeHolder: 'Use singular or plural naming for folders?',
			ignoreFocusOut: true,
		}
	);
	if (!form) {
		return undefined;
	}
	return form.label === 'Plural';
}
