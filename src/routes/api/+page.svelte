<script lang="ts">
	import { Button } from '$lib/components/ui/button';

	const API_URL = 'https://hook.qr.d17e.dev';
	const exampleJson = JSON.stringify({ value: 'https://qr.d17e.dev', ecl: 'L', penMmSize: 0.5 });

	const curlExample = `curl ${API_URL} \\
  -H "Content-Type: application/json" \\
  -d '${exampleJson}'`;

	const fetchExample = `const response = await fetch('${API_URL}', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    value: 'https://qr.d17e.dev',
    ecl: 'L',
    penMmSize: 0.5
  })
});
const svg = await response.text();`;

	let exampleSvgUrl = '';
	let exampleInfo = '';
	let exampleError = '';
	let running = false;

	async function runExample() {
		running = true;
		exampleError = '';
		try {
			const response = await fetch(API_URL, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: exampleJson
			});
			const body = await response.text();
			if (!response.ok) throw new Error(`${response.status} ${body}`);

			if (exampleSvgUrl) URL.revokeObjectURL(exampleSvgUrl);
			exampleSvgUrl = URL.createObjectURL(new Blob([body], { type: 'image/svg+xml' }));
			const size = body.match(/width="([\d.]+)"/)?.[1];
			exampleInfo = `${size} × ${size} mm, ${(body.length / 1024).toFixed(1)} KB of SVG`;
		} catch (error) {
			exampleError = `The request failed: ${error instanceof Error ? error.message : error}`;
		} finally {
			running = false;
		}
	}
</script>

<svelte:head>
	<title>QR Code API | qr.d17e.dev</title>
</svelte:head>

<div class="content">
	<div class="doc">
		<h1>QR Code API</h1>
		<p>
			Need plottable QR codes from your own code? Send a request with the same settings as the
			generator and you get the SVG back.
		</p>

		<h2>Example</h2>
		<p>With curl:</p>
		<pre><code>{curlExample}</code></pre>
		<p>Or from JavaScript, in the browser or on a server:</p>
		<pre><code>{fetchExample}</code></pre>

		<div class="try">
			<Button on:click={runExample} disabled={running}>
				{running ? 'Running…' : 'Run this example'}
			</Button>
			{#if exampleError}
				<p class="note">{exampleError}</p>
			{:else if exampleSvgUrl}
				<img src={exampleSvgUrl} alt="QR code for https://qr.d17e.dev returned by the API" />
				<p class="note">{exampleInfo}</p>
			{/if}
		</div>

		<h2>Request</h2>
		<p><code>POST {API_URL}</code> with a JSON body. Send all three fields.</p>
		<dl>
			<dt><code>value</code> <span class="type">string</span></dt>
			<dd>The text or URL to encode.</dd>

			<dt><code>ecl</code> <span class="type">"L", "M", "Q" or "H"</span></dt>
			<dd>
				Error correction level: how much of the code can be damaged and still scan (about 7%, 15%,
				25% or 30%). Higher levels make a bigger code.
			</dd>

			<dt><code>penMmSize</code> <span class="type">number</span></dt>
			<dd>
				Your pen's tip width in mm. Every square of the code is one pen width, so a code that is 25
				squares wide, drawn with a 0.5 mm pen, comes out 12.5 mm wide.
			</dd>
		</dl>
		<p>
			Lines may overlap, like the generator's default <i>Overlap Allowed</i> setting.
		</p>

		<h2>Response</h2>
		<dl>
			<dt><code>200</code></dt>
			<dd>
				The SVG, as <code>image/svg+xml</code>. Its numbers are millimetres written without a unit,
				the same as <i>Download SVG</i> on the generator.
			</dd>

			<dt><code>400 Bad Request</code></dt>
			<dd>
				<code>value</code> is empty, or <code>ecl</code> is missing or not one of the four levels.
			</dd>

			<dt><code>405 Method Not Allowed</code></dt>
			<dd>Anything other than <code>GET</code> or <code>POST</code>.</dd>
		</dl>
		<p>
			A request without a JSON body, like a plain <code>GET</code>, returns the code for
			<code>https://qr.d17e.dev</code> drawn with a 20 mm pen. Any website may call the API from the browser.
		</p>
	</div>

	<Button on:click={() => (window.location.href = '/')} class="mb-16 mt-12">Generate QR</Button>
</div>

<style>
	.content {
		padding-top: 6rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100vw;
	}

	.doc {
		width: 90vw;
		max-width: 40rem;
		line-height: 1.7;
	}

	h1 {
		font-size: 1.75rem;
		margin-bottom: 1rem;
	}

	h2 {
		font-size: 1.25rem;
		margin: 2.5rem 0 0.75rem;
	}

	p {
		margin: 0.75rem 0;
	}

	pre {
		background-color: hsl(var(--muted));
		border-radius: 0.25rem;
		padding: 1rem;
		overflow-x: auto;
		font-size: 0.875rem;
		line-height: 1.5;
	}

	code {
		font-family: 'nudica_monolight', monospace;
	}

	p code,
	dt code,
	dd code {
		background-color: hsl(var(--muted));
		border-radius: 0.25rem;
		padding: 0 0.3rem;
		overflow-wrap: anywhere;
	}

	dt {
		margin-top: 1rem;
	}

	dd {
		margin-left: 1.5rem;
	}

	.type {
		color: hsl(var(--muted-foreground));
		font-size: 0.875rem;
		margin-left: 0.5rem;
	}

	.try {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1rem;
		margin-top: 1.5rem;
	}

	.try img {
		width: 12rem;
		background-color: white;
		border: 1rem solid white;
		border-radius: 0.25rem;
	}

	.note {
		color: hsl(var(--muted-foreground));
		font-size: 0.875rem;
		margin: 0;
	}
</style>
