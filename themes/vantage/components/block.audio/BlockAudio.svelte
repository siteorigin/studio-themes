<script>
	/**
	 * Vantage's audio: a figure under a 2 px rule with the recording's title (semibold) and artist (quiet) as its
	 * caption, the browser's own audio player across the column, then an optional transcript in a disclosure and an
	 * optional download link. Plain takes the colours around it; Card sets it on a padded panel of mist, Dark on
	 * charcoal.
	 *
	 * The player fetches only the recording's length until a visitor presses Play (preload="metadata"). A recording from
	 * the library is a file of the site, found under its base path, and only it can be downloaded under its own file
	 * name; an https:// address plays from where it is. With nothing to play, no player shows.
	 */
	import { resolve } from '$app/paths';
	import { has } from '../runtime/util.js';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		title = '',
		artist = '',
		audio = null,
		transcript = [],
		transcriptLabel = 'Transcript',
		showDownload = false,
		downloadLabel = 'Download',
		variant_tone = 'default',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const raw = $derived(typeof audio?.src === 'string' ? audio.src : '');
	const src = $derived(/^\/(?!\/)/.test(raw) ? resolve(raw) : /^https:\/\//i.test(raw) ? raw : '');
	/** A link that saves a library recording under its own file name, when the placement offers one. */
	const download = $derived(showDownload && src && /^\/(?!\/)/.test(raw) && has(audio?.download) ? { href: raw, download: audio.download } : null);
</script>

<figure class={['audio-block', `audio-block--tone-${variant_tone}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	{#if has(title) || has(artist)}
		<figcaption class="audio-block__caption">
			{#if has(title)}<p data-so-text={so_text?.('title')} class={['audio-block__title', so_o?.title]}>{title}</p>{/if}
			{#if has(artist)}<p data-so-text={so_text?.('artist')} class={['audio-block__artist', so_o?.artist]}>{artist}</p>{/if}
		</figcaption>
	{/if}
	{#if src}
		<audio class={['audio-block__player', so_o?.player]} controls preload="metadata" {src} aria-label={has(title) ? title : undefined}></audio>
	{/if}
	{#if has(transcript) || download}
		<div class={['audio-block__extras', so_o?.extras]}>
			{#if has(transcript)}
				<details class="audio-block__transcript">
					<summary data-so-text={so_text?.('transcriptLabel')} class={['audio-block__summary', so_o?.transcriptLabel]}>{has(transcriptLabel) ? transcriptLabel : 'Transcript'}</summary>
					<SoRichText data-so-text={so_text?.('transcript')} value={transcript} class={['audio-block__transcript-text', so_o?.transcript]} />
				</details>
			{/if}
			{#if download}
				<SoLink data-so-text={so_text?.('downloadLabel')} link={download} class={['audio-block__download', so_o?.download]}>{has(downloadLabel) ? downloadLabel : 'Download'}</SoLink>
			{/if}
		</div>
	{/if}
</figure>

<style>
	/* Plain has no ground of its own: its words take the colour of the text around it, so it reads on a dark section as
	   on a light one. Card and Dark paint their own, square-cornered, and set their text. */
	.audio-block {
		--audio-quiet: color-mix(in srgb, currentColor 76%, transparent);
		display: flex;
		flex-direction: column;
		gap: var(--so-space-sm);
		width: 100%;
		min-width: 0;
		max-width: 100%;
		margin: 0;
		padding-block-start: var(--so-space-md);
		border-block-start: 2px solid currentColor;
	}
	.audio-block:where(.audio-block--tone-card) {
		padding: var(--so-space-lg);
		border-block-start: 0;
		background-color: var(--so-color-surface-alt);
		color: var(--so-color-text);
	}
	.audio-block:where(.audio-block--tone-inverse) {
		padding: var(--so-space-lg);
		border-block-start: 0;
		background-color: var(--so-color-inverse);
		color: var(--so-color-on-inverse);
		color-scheme: dark;
	}
	.audio-block__caption {
		display: flex;
		flex-direction: column;
		gap: var(--so-space-2xs);
		min-width: 0;
	}
	.audio-block__title {
		margin: 0;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		font-weight: var(--so-text-h3-weight);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		overflow-wrap: anywhere;
	}
	.audio-block__artist {
		margin: 0;
		color: var(--audio-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	/* The browser's own player, as wide as the column: its controls fit a phone's width. */
	.audio-block__player {
		display: block;
		width: 100%;
		min-width: 0;
		margin-block: var(--so-space-xs);
	}
	.audio-block__extras {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--so-space-xs) var(--so-space-lg);
	}
	.audio-block__transcript {
		flex: 1 1 16rem;
		min-width: 0;
	}
	.audio-block__summary {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--so-surface-ink, var(--so-color-brand));
		font-weight: var(--so-text-button-weight);
		cursor: pointer;
	}
	:where(.audio-block__transcript) :global(.audio-block__transcript-text) {
		padding-block: var(--so-space-xs) var(--so-space-sm);
		color: var(--audio-quiet);
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
	}
	:where(.audio-block__extras) :global(.audio-block__download) {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: var(--so-text-button-weight);
	}
</style>
