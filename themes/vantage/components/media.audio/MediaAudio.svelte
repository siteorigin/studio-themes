<script>
	/**
	 * Vantage's audio player: the heading and a sentence at the start of the row, the recording beside them on a plain
	 * square-cornered panel of mist (white on a mist section): its title, who made it in small print, the browser's own
	 * player across the panel, then under a hairline the transcript to open and the download link. With no introduction
	 * the panel keeps to the reading width.
	 *
	 * The player loads only the recording's length until a visitor presses Play (preload="metadata"). A library
	 * recording is a file of the site, under its base path; an https:// address plays from where it is; with nothing to
	 * play, no player shows. The transcript is a native disclosure, and only a library recording can be downloaded.
	 */
	import { resolve } from '$app/paths';
	import { has } from '../runtime/util.js';
	import SoIcon from '../runtime/Icon.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoRichText from '../runtime/RichText.svelte';

	let {
		eyebrow = '',
		heading = 'Listen',
		headingLevel = 'h2',
		lead = '',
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
	// Only a library recording has a file name to save it under; the link downloads it rather than opening it.
	const download = $derived(showDownload && src && /^\/(?!\/)/.test(raw) && has(audio?.download) ? { href: raw, download: audio.download } : null);
	const hasIntro = $derived(has(eyebrow) || has(heading) || has(lead));
</script>

<section
	class={['audio', 'so-section', `audio--tone-${variant_tone}`, so_o?.root, className]}
	id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}
>
	<div class={['audio__inner', so_o?.container]}>
		{#if hasIntro}
			<div class={['audio__intro', so_o?.intro]}>
				{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['audio__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
				{#if has(heading)}
					<svelte:element this={headingLevel} data-so-text={so_text?.('heading')} class={['audio__heading', so_o?.heading]}>{heading}</svelte:element>
				{/if}
				{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['audio__lead', so_o?.lead]}>{lead}</p>{/if}
			</div>
		{/if}
		{#if has(title) || has(artist) || src || has(transcript) || download}
			<figure class={['audio__recording', so_o?.card]}>
				{#if has(title) || has(artist)}
					<figcaption class="audio__caption">
						{#if has(title)}<p data-so-text={so_text?.('title')} class={['audio__title', so_o?.title]}>{title}</p>{/if}
						{#if has(artist)}<p data-so-text={so_text?.('artist')} class={['audio__artist', so_o?.artist]}>{artist}</p>{/if}
					</figcaption>
				{/if}
				{#if src}
					<audio class={['audio__player', so_o?.player]} controls preload="metadata" {src} aria-label={has(title) ? title : undefined}></audio>
				{/if}
				{#if has(transcript) || download}<div class={['audio__extras', so_o?.extras]}>
					{#if has(transcript)}
						<details class="audio__transcript">
							<summary class={['audio__summary', so_o?.transcriptLabel]}><span data-so-text={so_text?.('transcriptLabel')}>{has(transcriptLabel) ? transcriptLabel : 'Transcript'}</span><SoIcon name="plus" class="audio__toggle-icon" /></summary>
							<SoRichText data-so-text={so_text?.('transcript')} value={transcript} class={['audio__transcript-text', so_o?.transcript]} />
						</details>
					{/if}
					{#if download}
						<SoLink link={download} class={['audio__download', so_o?.download]}><span data-so-text={so_text?.('downloadLabel')}>{has(downloadLabel) ? downloadLabel : 'Download'}</span></SoLink>
					{/if}
				</div>{/if}
			</figure>
		{/if}
	</div>
</section>

<style>
	/* Each tone paints its ground; the recording's panel sits on the ground one step away from it. */
	.audio {
		--audio-ground: var(--so-color-background);
		--audio-panel: var(--so-color-surface-alt);
		--audio-quiet: var(--so-color-muted);
		--audio-mark: var(--so-color-brand);
		--audio-rule: var(--so-color-border);
		background-color: var(--audio-ground);
		color: var(--so-color-text);
		padding-block: var(--so-space-section);
	}
	.audio:where(.audio--tone-muted) { --audio-ground: var(--so-color-surface-alt); --audio-panel: var(--so-color-background); }
	.audio:where(.audio--tone-inverse) {
		--audio-ground: var(--so-color-inverse);
		--audio-panel: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--audio-quiet: color-mix(in srgb, var(--so-color-on-inverse) 78%, transparent);
		--audio-mark: var(--so-color-accent);
		--audio-rule: color-mix(in srgb, var(--so-color-on-inverse) 18%, transparent);
		color: var(--so-color-on-inverse);
	}
	.audio__inner {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-2xl);
		align-items: start;
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	@media (min-width: 1024px) {
		.audio__inner { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.audio__inner) > .audio__intro { grid-column: 1 / span 5; }
		:where(.audio__inner) > .audio__recording { grid-column: 6 / -1; }
	}
	:where(.audio__inner) > .audio__recording:where(:only-child) { grid-column: 1 / -1; width: 100%; max-width: var(--so-container-reading); }

	/* The introduction. */
	.audio__intro { min-width: 0; }
	.audio__eyebrow { margin: 0 0 var(--so-space-xs); color: var(--audio-mark); font-size: var(--so-text-eyebrow-size); font-weight: var(--so-text-eyebrow-weight); line-height: var(--so-text-eyebrow-line-height); letter-spacing: var(--so-text-eyebrow-tracking); text-transform: var(--so-text-eyebrow-transform); }
	.audio__heading { margin: 0; max-width: 18em; font-family: var(--so-text-h2-family); font-size: var(--so-text-h2-size); font-weight: var(--so-text-h2-weight); line-height: var(--so-text-h2-line-height); letter-spacing: var(--so-text-h2-tracking); text-wrap: balance; }
	.audio__lead { margin: var(--so-space-md) 0 0; max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); text-wrap: pretty; }
	.audio__lead:where(:first-child) { margin-block-start: 0; }

	/* The recording: a plain panel, its title, the player across it, then the transcript and download under a hairline. */
	.audio__recording { display: flex; flex-direction: column; gap: var(--so-space-md); min-width: 0; margin: 0; padding: var(--so-space-lg); background: var(--audio-panel); }
	@media (min-width: 768px) {
		.audio__recording { padding: var(--so-space-xl); }
	}
	.audio__caption { display: flex; flex-direction: column; gap: var(--so-space-xs); }
	.audio__title { margin: 0; max-width: 30em; font-family: var(--so-text-h3-family); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); line-height: var(--so-text-h3-line-height); letter-spacing: var(--so-text-h3-tracking); text-wrap: balance; }
	.audio__artist { margin: 0; color: var(--audio-quiet); font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	.audio__player { display: block; width: 100%; min-height: 48px; }
	.audio__extras { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 0 var(--so-space-lg); padding-block-start: var(--so-space-xs); border-block-start: 1px solid var(--audio-rule); }
	.audio__transcript { flex: 1 1 16rem; min-width: 0; }
	.audio__summary { display: inline-flex; align-items: center; gap: var(--so-space-xs); min-height: 44px; color: var(--audio-mark); font-weight: var(--so-text-eyebrow-weight); }
	:global(.audio__toggle-icon) { width: 1.1em; height: 1.1em; }
	:global(.audio__transcript-text) { max-width: var(--so-container-reading); padding-block-end: var(--so-space-sm); }
	:global(.audio__download) { display: inline-flex; align-items: center; min-height: 44px; }
</style>
