// @ts-nocheck
import { createDirectus, rest, authentication, readItems, readFiles } from '@directus/sdk';
import { error } from '@sveltejs/kit';
import { building } from '$app/environment';
import { DIRECTUS_URL, DIRECTUS_LOGIN, DIRECTUS_PASS } from '$env/static/private';
import { MEDIA_CDN, imageSources } from '$lib/media.js';

export const prerender = true;

const directus = createDirectus(DIRECTUS_URL).with(authentication('json')).with(rest());

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const PROBE_EXTS = ['jpg', 'png', 'webp', 'gif', 'svg', 'avif', 'bmp', 'tiff'];
const PROBE_MIME = { jpg: 'image/jpeg', svg: 'image/svg+xml' };
const PROBE_WIDTHS = [400, 800, 1200, 1920];

let pagesPromise = null;

// A file field holds an id, an expanded { id } object, or (for older items) text around an asset URL
function fileId(value) {
	const match = String(value?.id ?? value ?? '').match(UUID);
	return match ? match[0].toLowerCase() : null;
}

async function exists(url) {
	const res = await fetch(url, { method: 'HEAD' });
	return res.ok;
}

// For a file Directus has no record of, find what the CDN holds for it
async function probeImage(id) {
	for (const ext of PROBE_EXTS) {
		if (await exists(`${MEDIA_CDN}/images/${id}/original.${ext}`)) {
			const found = await Promise.all(
				PROBE_WIDTHS.map((w) => exists(`${MEDIA_CDN}/images/${id}/${w}w.webp`))
			);
			return {
				id,
				type: PROBE_MIME[ext] ?? `image/${ext}`,
				variants: PROBE_WIDTHS.filter((_, i) => found[i])
			};
		}
	}
	throw new Error(`Image ${id} is not on ${MEDIA_CDN}`);
}

// Resolve file ids to CDN image sources, and check every URL exists so a page never ships a broken image
async function resolveImages(ids) {
	let records = [];
	try {
		records = await directus.request(
			readFiles({
				filter: { id: { _in: ids } },
				fields: ['id', 'type', 'width', 'height'],
				limit: -1
			})
		);
	} catch (e) {
		console.warn(
			'Could not read file metadata from Directus, probing the CDN instead:',
			e?.errors?.[0]?.message ?? e
		);
	}
	const byId = new Map(records.map((f) => [f.id.toLowerCase(), f]));
	const images = new Map();
	await Promise.all(
		ids.map(async (id) => {
			const sources = imageSources(byId.get(id) ?? (await probeImage(id)));
			const urls = [sources.src, ...sources.srcset.split(', ').map((s) => s.split(' ')[0])];
			for (const url of new Set(urls.filter(Boolean))) {
				if (!(await exists(url))) throw new Error(`${url} is not on the CDN`);
			}
			images.set(id, sources);
		})
	);
	return images;
}

async function fetchAllPages() {
	await directus.login({ email: DIRECTUS_LOGIN, password: DIRECTUS_PASS });
	const pages = await directus.request(
		readItems('QrPages', {
			limit: -1,
			fields: ['slug', 'title', 'image', 'message']
		})
	);
	console.debug('Read items:', pages.length);
	const ids = [...new Set(pages.flatMap((p) => [fileId(p.image), fileId(p.message)]))].filter(
		Boolean
	);
	const images = await resolveImages(ids);
	return pages.map((p) => ({
		...p,
		image: images.get(fileId(p.image)) ?? null,
		message: images.get(fileId(p.message)) ?? null
	}));
}

// During prerendering every load() runs in the same process, so one login and
// one fetch serve entries() and all pages. In dev, fetch fresh per request.
function getAllPages() {
	if (building) {
		pagesPromise ??= fetchAllPages().catch((e) => {
			console.error('Loading business card pages failed:', e);
			throw e;
		});
		return pagesPromise;
	}
	return fetchAllPages();
}

/** @type {import('./$types').EntryGenerator} */
export async function entries() {
	let pages;
	try {
		pages = await getAllPages();
	} catch (e) {
		throw error(404, 'Not found');
	}
	if (pages.length === 0) {
		throw error(404, 'Not found');
	}
	return pages.map((p) => ({
		slug: p.slug
	}));
}

/** @type {import('./$types').PageServerLoad} */
export async function load({ params }) {
	const { slug } = params;
	let pages;
	try {
		pages = await getAllPages();
	} catch (e) {
		throw error(404, 'Not found');
	}
	const page = pages.find((p) => p.slug === slug);
	if (!page) {
		throw error(404, 'Not found');
	}
	const { title, image, message } = page;

	return {
		slug,
		title: title,
		blankOutImage: image,
		outlineImage: message
	};
}
