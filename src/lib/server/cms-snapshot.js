// @ts-nocheck
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '$env/dynamic/private';

/**
 * The build's view of the CMS: a JSON snapshot of the Directus content that
 * d17e-integration exports to a private Bunny storage zone (its docs/CMS.md).
 * Directus itself is not reachable from the build.
 *
 * Each file is `<name>.json`: `{ generatedAt, data: [...] }`, `data` being what
 * Directus answers for that collection (CmsSnapshotService.QUERIES there).
 *
 * Sources, first one set wins:
 * - CMS_SNAPSHOT_DIR: a local folder with the files (offline development)
 * - CMS_SNAPSHOT_URL + CMS_SNAPSHOT_KEY: the storage zone folder, e.g.
 *   https://storage.bunnycdn.com/d17e-cms-snapshot/v1, and its read-only password
 */
export async function readSnapshot(name) {
	let file;
	if (env.CMS_SNAPSHOT_DIR) {
		file = JSON.parse(await readFile(path.join(env.CMS_SNAPSHOT_DIR, `${name}.json`), 'utf8'));
	} else {
		const base = env.CMS_SNAPSHOT_URL;
		const key = env.CMS_SNAPSHOT_KEY;
		if (!base || !key) {
			throw new Error(
				'CMS snapshot not configured: set CMS_SNAPSHOT_URL and CMS_SNAPSHOT_KEY (or CMS_SNAPSHOT_DIR)'
			);
		}
		const res = await fetch(`${base.replace(/\/+$/, '')}/${name}.json`, {
			headers: { AccessKey: key, Accept: 'application/json' }
		});
		if (!res.ok) throw new Error(`CMS snapshot ${name}.json: HTTP ${res.status}`);
		file = await res.json();
	}
	if (!Array.isArray(file?.data)) throw new Error(`CMS snapshot ${name}.json has no data array`);
	console.debug(`CMS snapshot ${name}: ${file.data.length} items (exported ${file.generatedAt})`);
	return file.data;
}
