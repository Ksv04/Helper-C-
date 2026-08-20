export interface ProjectTemplate {
	label: string;
	template: string;
	projectSuffix: string;
	hasControllers: boolean;
}

export const TEMPLATES: ProjectTemplate[] = [
	{ label: 'Web API (ASP.NET Core)', template: 'webapi', projectSuffix: 'API', hasControllers: true },
	{ label: 'Console Application', template: 'console', projectSuffix: 'Console', hasControllers: false },
	{ label: 'Worker Service', template: 'worker', projectSuffix: 'Worker', hasControllers: false },
];

export type DatabaseKind = 'postgres' | 'sqlserver' | 'inmemory';

export type ArchitecturePattern = 'mediatr' | 'service';
