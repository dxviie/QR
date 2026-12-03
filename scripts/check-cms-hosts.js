// Fails the build when anything the site ships mentions the Directus CMS host.
// The CMS is not public: images and videos must come from media.d17e.dev (see src/lib/media.js).
// Reading from the CMS during the build is fine, so the server bundle that only
// runs while prerendering (.svelte-kit/output/server) is not checked.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const hosts = new Set(['directus.d17e.dev']);
const cmsUrl = process.env.DIRECTUS_URL ?? readDotEnv('DIRECTUS_URL');
if (cmsUrl) {
	try {
		hosts.add(new URL(cmsUrl).host);
	} catch {
		// not a URL; the build itself will complain about it
	}
}

// Everything a deploy can pick up: the client, prerendered pages and each adapter's output
const roots = [
	'.svelte-kit/output/client',
	'.svelte-kit/output/prerendered',
	'.svelte-kit/cloudflare',
	'.svelte-kit/vercel-tmp',
	'.vercel/output',
	'.netlify',
	'build'
].filter((dir) => existsSync(dir));

const TEXT =
	/\.(html?|js|mjs|cjs|css|json|xml|txt|svg|map|webmanifest|rss|atom)$|^_(headers|redirects)$/i;

function* files(dir) {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) yield* files(path);
		else if (TEXT.test(name)) yield path;
	}
}

function readDotEnv(key) {
	if (!existsSync('.env')) return undefined;
	const line = readFileSync('.env', 'utf8')
		.split('\n')
		.find((l) => l.trim().startsWith(`${key}=`));
	return line
		?.split('=')
		.slice(1)
		.join('=')
		.trim()
		.replace(/^['"]|['"]$/g, '');
}

if (roots.length === 0) {
	console.error('check-cms-hosts: no build output found; run vite build first');
	process.exit(1);
}

const hits = [];
for (const root of roots) {
	for (const path of files(root)) {
		const text = readFileSync(path, 'utf8');
		for (const host of hosts) {
			if (text.includes(host)) hits.push(`${path}: ${host}`);
		}
	}
}

if (hits.length > 0) {
	console.error(
		'check-cms-hosts: the build output mentions the CMS host. Serve media from https://media.d17e.dev instead:'
	);
	for (const hit of hits) console.error(`  ${hit}`);
	process.exit(1);
}
console.log(`check-cms-hosts: no mention of ${[...hosts].join(', ')} in ${roots.join(', ')}`);
