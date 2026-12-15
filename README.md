# QR Code Generator for Pen Plotters

![qr.d17e.dev.screenshot.png](https://github.com/dxviie/QR/blob/main/static/qr.d17e.dev.screenshot.png?raw=true)

This project attempts to solve 1 problem and 1 problem only: generating QR codes that can be efficiently plotted by pen plotters. Or
anything that takes an SVG for that matter.

Visit this project at [qr.d17e.dev](https://qr.d17e.dev) 🟢

## Main Dependencies

- Svelte+SvelteKit as the backbone
- Shadcn-ui for UI components
- qrcode-svg npm package for generating the QR codes
- And a big shout-out to [Stanko, from whom I _borrowed_ the mobile UX](https://github.com/Stanko/pulsar)

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd <repository-directory>
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Development

To start the development server:

```bash
npm run dev
```

To start the server and open the app in a new browser tab:

```bash
npm run dev -- --open
```

### Building

To create a production build:

```bash
npm run build
```

To preview the production build:

```bash
npm run preview
```

### Business card pages and media

The `/bc/[slug]` pages are prerendered from the `QrPages` collection of the Directus CMS. Directus is not
reachable from the internet: the build reads the JSON snapshot that d17e-integration exports to a private
storage zone (`src/lib/server/cms-snapshot.js`). Set `CMS_SNAPSHOT_URL` (e.g.
`https://storage.bunnycdn.com/d17e-cms-snapshot/v1`) and `CMS_SNAPSHOT_KEY` (the zone's read-only password),
or `CMS_SNAPSHOT_DIR` for a local folder with the snapshot files. Images are served from the public CDN at
`https://media.d17e.dev`, keyed by the Directus file id (see `src/lib/media.js`). A d17e-integration build
trigger also fires this project's Cloudflare deploy hook, so new pages go out with the site.
The build checks that every image URL exists on the CDN, and `npm run build` fails if the output mentions
the CMS host (`scripts/check-cms-hosts.js`).

## Deployment

To deploy your app, you may need to install an [adapter](https://kit.svelte.dev/docs/adapters) for your target environment.

## QR Code API (Cloudflare Worker)

`worker/` is a small Cloudflare Worker that returns a plottable QR code as SVG over HTTP, at
`https://hook.qr.d17e.dev`. It replaces the old Val Town webhook and gives the same output for the same
request. Its documentation for users is the site's `/api` page (`src/routes/api/+page.svelte`).

```bash
curl https://hook.qr.d17e.dev -H "Content-Type: application/json" -d '{"value":"https://qr.d17e.dev","ecl":"L","penMmSize":0.5}'
```

- `value`: the content to encode
- `ecl`: error correction level, one of `L`, `M`, `Q`, `H`
- `penMmSize`: pen width in mm; each QR module is one pen width wide

Send all three. A request without a JSON body gets a QR code for `https://qr.d17e.dev` with a 20 mm pen.
`GET` and `POST` both work, and any origin may call it (CORS `*`).

To run it locally on http://localhost:8787 and run its tests:

```bash
cd worker
npm install
npm run dev
npm test
```

Cloudflare's Workers Builds deploys it from this repository: every push to `main` that touches `worker/`
runs `npm run check` (types and tests) and then `npx wrangler deploy`. Those settings live in the
Cloudflare dashboard under the Worker's Settings > Build:

| Setting           | Value                                     |
| ----------------- | ----------------------------------------- |
| Root directory    | `worker`                                  |
| Build command     | `npm run check`                           |
| Deploy command    | `npx wrangler deploy`                     |
| Build watch paths | include `worker/*`                        |
| Worker name       | `qr-code-webhook`, as in `wrangler.jsonc` |
| Custom domain     | `hook.qr.d17e.dev` (Settings > Domains)   |

## License

This project is licensed under the MIT License.

```
