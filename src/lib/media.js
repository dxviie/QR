// URLs for media mirrored on media.d17e.dev.
// The CDN keys files by their Directus file id, so a Directus file record
// ({ id, type, width }) is enough to build any URL without contacting the CMS.

/**
 * @typedef {{ id: string, type?: string | null, width?: number | null, height?: number | null, variants?: number[] }} MediaFile
 *   A Directus file record. `variants`, when set, lists the variant widths known to exist.
 */

export const MEDIA_CDN = 'https://media.d17e.dev';
const IMAGE_WIDTHS = [400, 800, 1200, 1920];

/** @type {Record<string, string>} */
const MIME_EXT = {
	'image/jpeg': 'jpg',
	'image/jpg': 'jpg',
	'image/png': 'png',
	'image/gif': 'gif',
	'image/webp': 'webp',
	'image/svg+xml': 'svg',
	'image/bmp': 'bmp',
	'image/tiff': 'tiff',
	'video/mp4': 'mp4',
	'video/webm': 'webm',
	'video/quicktime': 'mov',
	'video/x-msvideo': 'avi',
	'video/x-matroska': 'mkv'
};

/**
 * The mirror names originals after the MIME type, never the uploaded filename.
 * @param {string | null | undefined} mime
 */
export const extFromMime = (mime) =>
	MIME_EXT[(mime ?? '').toLowerCase()] ?? ((mime ?? '').split('/')[1] ?? '').toLowerCase();

/**
 * A variant exists only when the original is strictly wider than it.
 * @param {number | null | undefined} width
 */
export const imageVariants = (width) =>
	width && width > 0 ? IMAGE_WIDTHS.filter((w) => w < width) : [];

/** @param {MediaFile} file */
export const originalUrl = (file) => {
	const kind = (file.type ?? '').startsWith('video/') ? 'videos' : 'images';
	return `${MEDIA_CDN}/${kind}/${file.id}/original.${extFromMime(file.type)}`;
};

/**
 * @param {string} id
 * @param {number} width
 */
export const variantUrl = (id, width) => `${MEDIA_CDN}/images/${id}/${width}w.webp`;

/**
 * Everything an <img> needs for a Directus image file record ({ id, type, width, height }):
 * src (the smallest variant at least targetWidth wide, else the original), srcset over
 * every variant plus the original, and the intrinsic width and height.
 * @param {MediaFile} file
 * @param {number} [targetWidth]
 */
export function imageSources(file, targetWidth = 1200) {
	if (!(file.type ?? '').startsWith('image/')) {
		throw new Error(`Directus file ${file.id} is ${file.type || 'of unknown type'}, not an image`);
	}
	const variants = file.variants ?? imageVariants(file.width);
	const original = originalUrl(file);
	const width = variants.find((w) => w >= targetWidth);
	return {
		src: width ? variantUrl(file.id, width) : original,
		srcset: [
			...variants.map((w) => `${variantUrl(file.id, w)} ${w}w`),
			...(file.width ? [`${original} ${file.width}w`] : [])
		].join(', '),
		width: file.width ?? null,
		height: file.height ?? null
	};
}
