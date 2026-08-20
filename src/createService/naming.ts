export const DEFAULT_ENTITY = 'Health';

export function pluralize(name: string): string {
	const lower = name.toLowerCase();
	if (/(s|x|z|ch|sh)$/.test(lower)) {
		return name + 'es';
	}
	if (/([^aeiou])y$/.test(lower)) {
		return name.slice(0, -1) + 'ies';
	}
	if (lower.endsWith('fe')) {
		return name.slice(0, -2) + 'ves';
	}
	if (lower.endsWith('f')) {
		return name.slice(0, -1) + 'ves';
	}
	return name + 's';
}

export function toNamespace(name: string): string {
	return name.replace(/[^A-Za-z0-9_.]/g, '');
}

export type FolderKind = 'Entity' | 'DTO' | 'Controller' | 'Command' | 'Query' | 'Feature' | 'Extension' | 'Repository' | 'Service' | 'Contract';

export function containerFolder(kind: FolderKind, isPlural: boolean): string {
	return isPlural ? `${kind}s` : kind;
}
