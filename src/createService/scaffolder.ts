import * as fs from 'fs';
import * as path from 'path';
import { runDotnet, createClassLibrary, addProjectReference } from './dotnet';
import type { DatabaseKind, ProjectTemplate, ArchitecturePattern } from './types';

export interface ScaffoldResult {
	mainProjectDir: string;
	layerDirs: Record<string, string>;
}

async function generateMainProject(rootDir: string, appName: string, template: ProjectTemplate, framework: string): Promise<string> {
	const projectName = `${appName}.${template.projectSuffix}`;
	const projectDir = path.join(rootDir, projectName);
	const args = ['new', template.template, '-n', projectName, '-o', projectDir, '--framework', framework];
	if (template.template === 'webapi') {
		args.push('--use-controllers');
	}
	await runDotnet(args);
	return projectDir;
}

async function removeTemplateArtifacts(mainProjectDir: string, template: ProjectTemplate): Promise<void> {
	if (template.template !== 'webapi') {
		return;
	}
	const files = [
		path.join(mainProjectDir, 'WeatherForecast.cs'),
		path.join(mainProjectDir, 'Controllers', 'WeatherForecastController.cs'),
	];
	for (const file of files) {
		if (fs.existsSync(file)) {
			await fs.promises.unlink(file);
		}
	}
	const controllersDir = path.join(mainProjectDir, 'Controllers');
	if (fs.existsSync(controllersDir) && (await fs.promises.readdir(controllersDir)).length === 0) {
		await fs.promises.rmdir(controllersDir);
	}
}

async function createClassLayers(rootDir: string, appName: string, framework: string): Promise<Record<string, string>> {
	const dirs: Record<string, string> = {};
	for (const layer of ['Domain', 'Application', 'Infrastructure']) {
		const projectName = `${appName}.${layer}`;
		const projectDir = path.join(rootDir, projectName);
		await createClassLibrary(projectDir, projectName, framework);
		dirs[layer] = projectDir;
	}
	return dirs;
}

async function addLayerReferences(mainProjectFile: string, layerDirs: Record<string, string>): Promise<void> {
	await addProjectReference(
		path.join(layerDirs.Application, `${path.basename(layerDirs.Application)}.csproj`),
		path.join(layerDirs.Domain, `${path.basename(layerDirs.Domain)}.csproj`)
	);
	await addProjectReference(
		path.join(layerDirs.Infrastructure, `${path.basename(layerDirs.Infrastructure)}.csproj`),
		path.join(layerDirs.Application, `${path.basename(layerDirs.Application)}.csproj`)
	);
	await addProjectReference(mainProjectFile, path.join(layerDirs.Application, `${path.basename(layerDirs.Application)}.csproj`));
	await addProjectReference(mainProjectFile, path.join(layerDirs.Infrastructure, `${path.basename(layerDirs.Infrastructure)}.csproj`));
}

async function addApplicationPackages(layerDirs: Record<string, string>, mainProjectFile: string, template: ProjectTemplate, pattern: ArchitecturePattern): Promise<void> {
	const applicationFile = path.join(layerDirs.Application, `${path.basename(layerDirs.Application)}.csproj`);
	await runDotnet(['add', applicationFile, 'package', 'Microsoft.Extensions.DependencyInjection.Abstractions']);
	if (pattern === 'mediatr') {
		await runDotnet(['add', applicationFile, 'package', 'MediatR']);
		await runDotnet(['add', applicationFile, 'package', 'FluentValidation']);
		await runDotnet(['add', applicationFile, 'package', 'FluentValidation.DependencyInjectionExtensions']);
		if (template.template === 'webapi') {
			await runDotnet(['add', mainProjectFile, 'package', 'MediatR']);
		}
	}
}

const EF_PROVIDER_PACKAGES: Record<DatabaseKind, string> = {
	postgres: 'Npgsql.EntityFrameworkCore.PostgreSQL',
	sqlserver: 'Microsoft.EntityFrameworkCore.SqlServer',
	inmemory: 'Microsoft.EntityFrameworkCore.InMemory',
};

async function addDataPackages(layerDirs: Record<string, string>, framework: string, database: DatabaseKind): Promise<void> {
	const domainFile = path.join(layerDirs.Domain, `${path.basename(layerDirs.Domain)}.csproj`);
	const applicationFile = path.join(layerDirs.Application, `${path.basename(layerDirs.Application)}.csproj`);
	const infrastructureFile = path.join(layerDirs.Infrastructure, `${path.basename(layerDirs.Infrastructure)}.csproj`);
	const major = framework.replace('net', '').split('.')[0];

	await runDotnet(['add', domainFile, 'package', 'Microsoft.Extensions.DependencyInjection.Abstractions']);
	await runDotnet(['add', applicationFile, 'package', 'Microsoft.Extensions.DependencyInjection.Abstractions']);
	await runDotnet(['add', infrastructureFile, 'package', 'Microsoft.EntityFrameworkCore', '--version', `${major}.*`]);
	await runDotnet(['add', infrastructureFile, 'package', EF_PROVIDER_PACKAGES[database], '--version', `${major}.*`]);
	await runDotnet(['add', infrastructureFile, 'package', 'Microsoft.Extensions.DependencyInjection.Abstractions']);
	await runDotnet(['add', infrastructureFile, 'package', 'Microsoft.Extensions.Configuration.Abstractions']);
}

export async function scaffold(rootDir: string, appName: string, template: ProjectTemplate, framework: string, database: DatabaseKind, pattern: ArchitecturePattern): Promise<ScaffoldResult> {
	const mainProjectDir = await generateMainProject(rootDir, appName, template, framework);
	await removeTemplateArtifacts(mainProjectDir, template);
	const layerDirs = await createClassLayers(rootDir, appName, framework);
	const mainProjectFile = path.join(mainProjectDir, `${appName}.${template.projectSuffix}.csproj`);
	await addLayerReferences(mainProjectFile, layerDirs);
	await addApplicationPackages(layerDirs, mainProjectFile, template, pattern);
	await addDataPackages(layerDirs, framework, database);
	return { mainProjectDir, layerDirs };
}
