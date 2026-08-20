import * as vscode from 'vscode';

export async function inputLibraryName(): Promise<string | undefined> {
	return vscode.window.showInputBox({
		prompt: 'Enter the name of the exception library/project',
		value: 'Shared.Exception',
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
