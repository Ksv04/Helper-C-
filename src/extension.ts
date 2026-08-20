import * as vscode from 'vscode';
import { createService } from './createService/index';
import { createExceptionHandler } from './createExceptionHandler/index';
import { createLoggingHandler } from './createLoggingHandler/index';
import { addProjectReference } from './addProjectReference/index';

export function activate(context: vscode.ExtensionContext) {

	console.log('Congratulations, your extension "Microservice-Csharp" is now active!');

	const helloWorld = vscode.commands.registerCommand('Microservice-Csharp.helloWorld', () => {
		vscode.window.showInformationMessage('Hello World from Microservice!');
	});

	const createServiceCommand = vscode.commands.registerCommand('Microservice-Csharp.createService', createService);
	const createExceptionHandlerCommand = vscode.commands.registerCommand('Microservice-Csharp.createExceptionHandler', createExceptionHandler);
	const createLoggingHandlerCommand = vscode.commands.registerCommand('Microservice-Csharp.createLoggingHandler', createLoggingHandler);
	const addProjectReferenceCommand = vscode.commands.registerCommand('Microservice-Csharp.addProjectReference', addProjectReference);

	context.subscriptions.push(helloWorld, createServiceCommand, createExceptionHandlerCommand, createLoggingHandlerCommand, addProjectReferenceCommand);
}

// This method is called when your extension is deactivated
export function deactivate() {}
