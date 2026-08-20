import { execFile } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

const execFileAsync = promisify(execFile);

export async function runDotnet(args: string[]): Promise<void> {
	await execFileAsync('dotnet', args);
}

export async function getInstalledFrameworks(): Promise<string[]> {
	try {
		const { stdout } = await execFileAsync('dotnet', ['--list-sdks']);
		const versions = stdout.split(/\r?\n/)
			.map((line) => line.trim().split(' ')[0])
			.filter((version) => /^\d+\.\d+\.\d+/.test(version))
			.map((version) => {
				const [major, minor] = version.split('.');
				return `net${major}.${minor}`;
			});
		return Array.from(new Set(versions)).sort((a, b) => {
			const parse = (v: string) => v.replace('net', '').split('.').map(Number);
			const [am, ai] = parse(a);
			const [bm, bi] = parse(b);
			return am - bm || ai - bi;
		});
	} catch (err) {
		vscode.window.showErrorMessage('Failed to detect installed .NET SDKs. Is the .NET SDK installed?');
		return [];
	}
}

export async function createClassLibrary(projectDir: string, projectName: string, framework: string): Promise<void> {
	await runDotnet(['new', 'classlib', '-n', projectName, '-o', projectDir, '--framework', framework]);
	const class1 = path.join(projectDir, 'Class1.cs');
	if (fs.existsSync(class1)) {
		await fs.promises.unlink(class1);
	}
}

export async function addProjectReference(projectFile: string, referencedProject: string): Promise<void> {
	await runDotnet(['add', projectFile, 'reference', referencedProject]);
}
